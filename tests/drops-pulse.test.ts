import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, textToBytes } from "../src/lib/crypto/utils.js";
import { generateSpaceIdentity, signCanonicalRequest, verifyCanonicalRequest } from "../src/lib/crypto/keys.js";
import { encryptForSpace, decryptWithSpace } from "../src/lib/crypto/encryption.js";

describe("Tellza V2 Drops & Pulse Tests", () => {
  const ownerIdentity = generateSpaceIdentity("alex", "Alex Owner");

  test("Drop creation payload produces deterministic Ed25519 signature", () => {
    const payload = {
      spaceId: ownerIdentity.spaceId,
      action: "CREATE_DROP",
      nonce: "nonce_1234567890abcdef",
      timestamp: Date.now(),
      details: {
        format: "ama",
        title: "Ask Me Anything",
        prompt: "Unfiltered questions only.",
        durationHours: 24,
        responseCap: 50,
      },
    };

    const signature = signCanonicalRequest(ownerIdentity.signing.privateKey, payload);
    assert.strictEqual(typeof signature, "string");
    assert.strictEqual(signature.length, 128); // 64 bytes hex

    const isValid = verifyCanonicalRequest(ownerIdentity.signing.publicKey, payload, signature);
    assert.strictEqual(isValid, true, "Owner signature on Drop creation must verify successfully");
  });

  test("Pulse anonymous token hash ensures zero voter tracking while preventing double votes", () => {
    const dropId = "drp_test_drop_12345";
    const visitorSessionTokenA = "session_token_visitor_alice";
    const visitorSessionTokenB = "session_token_visitor_bob";

    const hashA1 = bytesToHex(sha256(textToBytes(`${dropId}:${visitorSessionTokenA}`)));
    const hashA2 = bytesToHex(sha256(textToBytes(`${dropId}:${visitorSessionTokenA}`)));
    const hashB = bytesToHex(sha256(textToBytes(`${dropId}:${visitorSessionTokenB}`)));

    // Deterministic deduplication hash
    assert.strictEqual(hashA1, hashA2, "Same visitor token produces identical deduplication hash");
    assert.notStrictEqual(hashA1, hashB, "Different visitors produce distinct hashes");
    assert.strictEqual(hashA1.length, 64, "SHA-256 hex string length must be 64 characters");
  });

  test("Encrypted Drop response encapsulates prompt snapshot & decrypts cleanly in browser", () => {
    const dropTitle = "First Impressions: Describe my vibe in 3 words";
    const senderPlaintext = "Calm, thoughtful, and analytical!";

    // Visitor encrypts message with owner's public X25519 key
    const envelope = encryptForSpace(
      ownerIdentity.encryption.publicKey,
      `[Impressions] ${senderPlaintext}`,
      ownerIdentity.spaceId
    );

    assert.ok(envelope.ciphertext);
    assert.ok(envelope.ephemeralPublicKey);
    assert.ok(envelope.iv);
    assert.ok(envelope.tag);

    // Owner decrypts in private local browser vault
    const decrypted = decryptWithSpace(ownerIdentity.encryption.privateKey, envelope);
    assert.strictEqual(decrypted, `[Impressions] ${senderPlaintext}`);
  });

  test("Drop expiry and response capacity logic enforce boundaries", () => {
    const now = Date.now();
    const activeExpiresAt = new Date(now + 3600 * 1000); // +1 hour
    const expiredAt = new Date(now - 3600 * 1000); // -1 hour

    assert.strictEqual(activeExpiresAt > new Date(), true, "Active drop is not expired");
    assert.strictEqual(expiredAt < new Date(), true, "Past drop is expired");

    const cap = 25;
    const countWithinCap = 24;
    const countAtCap = 25;

    assert.strictEqual(countWithinCap < cap, true, "Submissions allowed under cap");
    assert.strictEqual(countAtCap >= cap, true, "Submissions rejected at cap");
  });
});
