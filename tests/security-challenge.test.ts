import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { InMemoryRedisService } from "../src/lib/services/redis/memory-adapter";
import {
  generateSpaceIdentity,
  signCanonicalRequest,
  verifyCanonicalRequest,
} from "../src/lib/crypto/keys";
import { encryptForSpace, decryptWithSpace } from "../src/lib/crypto/encryption";

describe("Redis Challenge & Replay Protection Tests", () => {
  test("Challenge is atomic and single-use (Replay Prevention)", async () => {
    const redis = new InMemoryRedisService();
    const nonce = "test-nonce-123";
    const spaceId = "spc_abc123";

    // Set challenge with 60s TTL
    await redis.set(`challenge:${nonce}`, spaceId, 60);

    // First consumption: MUST succeed
    const firstAttempt = await redis.consumeChallenge(nonce, spaceId);
    assert.equal(firstAttempt, true, "First consumption should succeed");

    // Second consumption (replay attack): MUST fail
    const replayAttempt = await redis.consumeChallenge(nonce, spaceId);
    assert.equal(replayAttempt, false, "Replayed challenge must fail");
  });

  test("Challenge with mismatched spaceId is rejected", async () => {
    const redis = new InMemoryRedisService();
    const nonce = "test-nonce-456";
    const realSpaceId = "spc_legit";
    const attackerSpaceId = "spc_attacker";

    await redis.set(`challenge:${nonce}`, realSpaceId, 60);

    // Attacker tries to use another user's challenge
    const attackerAttempt = await redis.consumeChallenge(nonce, attackerSpaceId);
    assert.equal(attackerAttempt, false, "Mismatched spaceId should fail");

    // Challenge should still be preserved or invalidated safely
    const legitAttempt = await redis.consumeChallenge(nonce, realSpaceId);
    assert.equal(legitAttempt, true, "Original legit spaceId should consume remaining challenge");
  });

  test("Challenge expires after TTL", async () => {
    const redis = new InMemoryRedisService();
    const nonce = "test-nonce-expired";
    const spaceId = "spc_timelimited";

    // Set challenge with 1s TTL
    await redis.set(`challenge:${nonce}`, spaceId, 1);

    // Wait 1.1s for expiration
    await new Promise((resolve) => setTimeout(resolve, 1100));

    const expiredAttempt = await redis.consumeChallenge(nonce, spaceId);
    assert.equal(expiredAttempt, false, "Expired challenge must fail");
  });

  test("Rate limiting correctly blocks excess requests", async () => {
    const redis = new InMemoryRedisService();
    const clientIp = "192.168.1.100";
    const maxRequests = 3;
    const windowSeconds = 5;

    // Requests 1, 2, 3 should succeed
    const r1 = await redis.checkRateLimit(clientIp, maxRequests, windowSeconds);
    assert.equal(r1.allowed, true);
    assert.equal(r1.current, 1);
    assert.equal(r1.remaining, 2);

    const r2 = await redis.checkRateLimit(clientIp, maxRequests, windowSeconds);
    assert.equal(r2.allowed, true);
    assert.equal(r2.current, 2);

    const r3 = await redis.checkRateLimit(clientIp, maxRequests, windowSeconds);
    assert.equal(r3.allowed, true);
    assert.equal(r3.current, 3);
    assert.equal(r3.remaining, 0);

    // Request 4 should be throttled
    const r4 = await redis.checkRateLimit(clientIp, maxRequests, windowSeconds);
    assert.equal(r4.allowed, false, "Excess request must be blocked");
    assert.equal(r4.current, 4);
    assert.equal(r4.remaining, 0);
  });

  test("Fail-closed behavior in production when Redis config is missing", async () => {
    // Simulate production environment with strict fail closed
    const prevEnv = process.env.NODE_ENV;
    const prevStrict = process.env.STRICT_FAIL_CLOSED;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    (process.env as Record<string, string | undefined>).STRICT_FAIL_CLOSED = "true";
    delete process.env.REDIS_URL;
    delete process.env.UPSTASH_REDIS_REST_URL;

    // Dynamically re-import getRedisService
    const { getRedisService } = await import("../src/lib/services/redis/index");
    const prodService = getRedisService();

    // Verify it throws security error on operations
    await assert.rejects(
      async () => {
        await prodService.consumeChallenge("nonce", "space");
      },
      /SECURITY_ERROR/,
      "Must fail closed in production without Redis"
    );

    // Restore env
    (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
    (process.env as Record<string, string | undefined>).STRICT_FAIL_CLOSED = prevStrict;
  });
});

describe("Cryptographic Authorization & Encryption Tests", () => {
  test("Canonical request signature verification works with Ed25519", () => {
    const identity = generateSpaceIdentity("alice", "Alice");

    const payload = {
      spaceId: identity.spaceId,
      action: "READ_INBOX",
      nonce: "challenge-999",
      timestamp: Date.now(),
    };

    const signature = signCanonicalRequest(identity.signing.privateKey, payload);
    assert.ok(signature.length > 0, "Signature should be generated");

    const isValid = verifyCanonicalRequest(identity.signing.publicKey, payload, signature);
    assert.equal(isValid, true, "Signature verification should pass for legitimate payload");

    // Tampered payload (e.g. modified action or timestamp)
    const tamperedPayload = { ...payload, action: "DELETE_SPACE" };
    const isTamperedValid = verifyCanonicalRequest(
      identity.signing.publicKey,
      tamperedPayload,
      signature
    );
    assert.equal(isTamperedValid, false, "Tampered payload verification must fail");
  });

  test("Message encryption (X25519 + AES-256-GCM) ensures secrecy & integrity", () => {
    const alice = generateSpaceIdentity("alice", "Alice");
    const bob = generateSpaceIdentity("bob", "Bob");

    const secretMessage = "This is a truly anonymous message for Alice.";
    const envelope = encryptForSpace(alice.encryption.publicKey, secretMessage, alice.spaceId);

    // Alice decrypts successfully
    const decrypted = decryptWithSpace(alice.encryption.privateKey, envelope);
    assert.equal(decrypted, secretMessage, "Decrypted text must match original plaintext");

    // Bob cannot decrypt Alice's message
    assert.throws(() => {
      decryptWithSpace(bob.encryption.privateKey, envelope);
    }, "Unrelated identity cannot decrypt message");

    // Tampered ciphertext fails authentication
    const corruptedEnvelope = { ...envelope, ciphertext: "ff" + envelope.ciphertext.slice(2) };
    assert.throws(() => {
      decryptWithSpace(alice.encryption.privateKey, corruptedEnvelope);
    }, "Corrupted ciphertext fails authentication");
  });
});
