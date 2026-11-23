import { gcm } from "@noble/ciphers/aes.js";
import { pbkdf2 } from "@noble/hashes/pbkdf2.js";
import { sha256 } from "@noble/hashes/sha2.js";
import {
  bytesToHex,
  hexToBytes,
  getRandomBytes,
  textToBytes,
  bytesToText,
} from "./utils";
import type { SpaceIdentity, BackupContainer } from "./types";

const PBKDF2_ITERATIONS = 100000;

/**
 * Derives an AES-256 key from a user passphrase and salt using PBKDF2-SHA256.
 */
function deriveKeyFromPassphrase(passphrase: string, salt: Uint8Array): Uint8Array {
  const passBytes = textToBytes(passphrase);
  return pbkdf2(sha256, passBytes, salt, { c: PBKDF2_ITERATIONS, dkLen: 32 });
}

/**
 * Exports multiple space identities into an authenticated, password-encrypted backup container.
 */
export function exportEncryptedBackup(
  identities: SpaceIdentity[],
  passphrase: string
): string {
  if (!passphrase || passphrase.length < 4) {
    throw new Error("Backup passphrase must be at least 4 characters long");
  }

  const salt = getRandomBytes(16);
  const iv = getRandomBytes(12);
  const key = deriveKeyFromPassphrase(passphrase, salt);

  const payloadString = JSON.stringify({
    spaces: identities,
    exportedAt: Date.now(),
  });

  const cipher = gcm(key, iv);
  const encryptedCombined = cipher.encrypt(textToBytes(payloadString));

  const tagLength = 16;
  const ciphertextBytes = encryptedCombined.subarray(0, encryptedCombined.length - tagLength);
  const tagBytes = encryptedCombined.subarray(encryptedCombined.length - tagLength);

  const backup: BackupContainer = {
    version: 1,
    app: "tellza",
    kdf: {
      algorithm: "PBKDF2",
      hash: "SHA-256",
      iterations: PBKDF2_ITERATIONS,
      salt: bytesToHex(salt),
    },
    cipher: {
      algorithm: "AES-256-GCM",
      iv: bytesToHex(iv),
      tag: bytesToHex(tagBytes),
      ciphertext: bytesToHex(ciphertextBytes),
    },
    exportedAt: Date.now(),
  };

  return JSON.stringify(backup, null, 2);
}

/**
 * Restores identities from an encrypted backup container with passphrase verification.
 * Fails safely if password is wrong or file is tampered.
 */
export function restoreEncryptedBackup(
  backupJson: string,
  passphrase: string
): SpaceIdentity[] {
  let parsed: BackupContainer;
  try {
    parsed = JSON.parse(backupJson);
  } catch {
    throw new Error("Invalid backup file: not valid JSON");
  }

  if (parsed.app !== "tellza" || parsed.version !== 1) {
    throw new Error("Unsupported or unrecognized backup format");
  }

  const salt = hexToBytes(parsed.kdf.salt);
  const iv = hexToBytes(parsed.cipher.iv);
  const ciphertext = hexToBytes(parsed.cipher.ciphertext);
  const tag = hexToBytes(parsed.cipher.tag);

  const key = deriveKeyFromPassphrase(passphrase, salt);

  const combined = new Uint8Array(ciphertext.length + tag.length);
  combined.set(ciphertext, 0);
  combined.set(tag, ciphertext.length);

  try {
    const cipher = gcm(key, iv);
    const decryptedBytes = cipher.decrypt(combined);
    const decodedString = bytesToText(decryptedBytes);
    const data = JSON.parse(decodedString);

    if (!Array.isArray(data.spaces) || data.spaces.length === 0) {
      throw new Error("No space identities found in backup");
    }

    return data.spaces as SpaceIdentity[];
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("tag") || msg.includes("auth") || msg.includes("decrypt")) {
      throw new Error("Incorrect backup password or corrupted backup file");
    }
    throw err;
  }
}
