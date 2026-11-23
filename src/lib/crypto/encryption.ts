import { x25519 } from "@noble/curves/ed25519.js";
import { gcm } from "@noble/ciphers/aes.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import {
  bytesToHex,
  hexToBytes,
  getRandomBytes,
  textToBytes,
  bytesToText,
} from "./utils";
import type { EncryptedEnvelope } from "./types";

const HKDF_INFO_PREFIX = "tellza-v1-msg";

/**
 * Encrypts a message client-side for an intended recipient space.
 * 1. Generates ephemeral X25519 keypair.
 * 2. Computes shared secret with recipient's public encryption key.
 * 3. Derives 256-bit symmetric key via HKDF-SHA256 bound to optional context (e.g. spaceId).
 * 4. Encrypts plaintext with AES-256-GCM using a fresh 12-byte IV.
 */
export function encryptForSpace(
  recipientPublicKeyHex: string,
  plaintext: string,
  context = ""
): EncryptedEnvelope {
  const ephemeralSecret = x25519.utils.randomSecretKey();
  const ephemeralPublic = x25519.getPublicKey(ephemeralSecret);

  const recipientPublic = hexToBytes(recipientPublicKeyHex);
  const sharedSecret = x25519.getSharedSecret(ephemeralSecret, recipientPublic);

  const salt = new Uint8Array(32); // All-zero or explicit salt
  const infoBytes = textToBytes(`${HKDF_INFO_PREFIX}:${context}`);
  const aesKey = hkdf(sha256, sharedSecret, salt, infoBytes, 32);

  const iv = getRandomBytes(12);
  const cipher = gcm(aesKey, iv);
  const plaintextBytes = textToBytes(plaintext);
  const encryptedCombined = cipher.encrypt(plaintextBytes);

  // Split ciphertext and 16-byte authentication tag
  const tagLength = 16;
  const ciphertextBytes = encryptedCombined.subarray(0, encryptedCombined.length - tagLength);
  const tagBytes = encryptedCombined.subarray(encryptedCombined.length - tagLength);

  return {
    version: 1,
    ephemeralPublicKey: bytesToHex(ephemeralPublic),
    iv: bytesToHex(iv),
    ciphertext: bytesToHex(ciphertextBytes),
    tag: bytesToHex(tagBytes),
    context,
  };
}

/**
 * Decrypts an encrypted envelope using the recipient's private encryption key.
 * Verifies authenticity before returning decrypted text.
 */
export function decryptWithSpace(
  recipientPrivateKeyHex: string,
  envelope: EncryptedEnvelope
): string {
  if (envelope.version !== 1) {
    throw new Error(`Unsupported encryption envelope version: ${envelope.version}`);
  }

  const recipientSecret = hexToBytes(recipientPrivateKeyHex);
  const ephemeralPublic = hexToBytes(envelope.ephemeralPublicKey);
  const sharedSecret = x25519.getSharedSecret(recipientSecret, ephemeralPublic);

  const salt = new Uint8Array(32);
  const infoBytes = textToBytes(`${HKDF_INFO_PREFIX}:${envelope.context || ""}`);
  const aesKey = hkdf(sha256, sharedSecret, salt, infoBytes, 32);

  const iv = hexToBytes(envelope.iv);
  const ciphertext = hexToBytes(envelope.ciphertext);
  const tag = hexToBytes(envelope.tag);

  // Combine ciphertext and tag for noble aes-gcm
  const combined = new Uint8Array(ciphertext.length + tag.length);
  combined.set(ciphertext, 0);
  combined.set(tag, ciphertext.length);

  const cipher = gcm(aesKey, iv);
  const decryptedBytes = cipher.decrypt(combined);

  return bytesToText(decryptedBytes);
}
