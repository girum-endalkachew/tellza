import { openDB, type IDBPDatabase } from "idb";
import type { SpaceIdentity } from "../crypto/types";
import { gcm } from "@noble/ciphers/aes.js";
import { pbkdf2 } from "@noble/hashes/pbkdf2.js";
import { sha256 } from "@noble/hashes/sha2.js";
import {
  bytesToHex,
  hexToBytes,
  getRandomBytes,
  textToBytes,
  bytesToText,
} from "../crypto/utils";

const DB_NAME = "tellza_vault_v1";
const DB_VERSION = 1;

interface StoredSpace {
  spaceId: string;
  handle: string;
  displayName: string;
  publicSigningKey: string;
  publicEncryptionKey: string;
  createdAt: number;
  theme?: string;
}

interface StoredCredential {
  spaceId: string;
  // If vault is encrypted:
  isEncrypted: boolean;
  signingPrivateKey: string; // Plaintext hex or encrypted payload
  encryptionPrivateKey: string; // Plaintext hex or encrypted payload
  iv?: string;
  tag?: string;
}

interface VaultMeta {
  id: "meta";
  hasPassphrase: boolean;
  passphraseSalt?: string;
  activeSpaceId?: string;
  createdAt: number;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB is only accessible in browser environment"));
  }

  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("spaces")) {
          db.createObjectStore("spaces", { keyPath: "spaceId" });
        }
        if (!db.objectStoreNames.contains("credentials")) {
          db.createObjectStore("credentials", { keyPath: "spaceId" });
        }
        if (!db.objectStoreNames.contains("vault_meta")) {
          db.createObjectStore("vault_meta", { keyPath: "id" });
        }
      },
    });
  }

  return dbPromise;
}

export async function getVaultMeta(): Promise<VaultMeta | null> {
  const db = await getDb();
  const meta = await db.get("vault_meta", "meta");
  return meta || null;
}

export async function getAllStoredSpaces(): Promise<StoredSpace[]> {
  const db = await getDb();
  return db.getAll("spaces");
}

export async function saveSpaceIdentity(
  identity: SpaceIdentity,
  passphrase?: string
): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(["spaces", "credentials", "vault_meta"], "readwrite");

  // Store public space info
  const spaceRecord: StoredSpace = {
    spaceId: identity.spaceId,
    handle: identity.handle,
    displayName: identity.displayName,
    publicSigningKey: identity.signing.publicKey,
    publicEncryptionKey: identity.encryption.publicKey,
    createdAt: identity.createdAt,
    theme: identity.theme,
  };
  await tx.objectStore("spaces").put(spaceRecord);

  // Store credentials
  let credRecord: StoredCredential;
  let meta = await tx.objectStore("vault_meta").get("meta");

  if (passphrase) {
    // Encrypt with passphrase
    const salt = meta?.passphraseSalt ? hexToBytes(meta.passphraseSalt) : getRandomBytes(16);
    const key = pbkdf2(sha256, textToBytes(passphrase), salt, { c: 50000, dkLen: 32 });
    const iv = getRandomBytes(12);
    const cipher = gcm(key, iv);

    const plaintextCreds = JSON.stringify({
      signing: identity.signing.privateKey,
      encryption: identity.encryption.privateKey,
    });
    const encrypted = cipher.encrypt(textToBytes(plaintextCreds));
    const tag = encrypted.subarray(encrypted.length - 16);
    const ct = encrypted.subarray(0, encrypted.length - 16);

    credRecord = {
      spaceId: identity.spaceId,
      isEncrypted: true,
      signingPrivateKey: bytesToHex(ct),
      encryptionPrivateKey: "",
      iv: bytesToHex(iv),
      tag: bytesToHex(tag),
    };

    if (!meta) {
      meta = {
        id: "meta",
        hasPassphrase: true,
        passphraseSalt: bytesToHex(salt),
        activeSpaceId: identity.spaceId,
        createdAt: Date.now(),
      };
      await tx.objectStore("vault_meta").put(meta);
    }
  } else {
    // Unencrypted local vault (device-protected)
    credRecord = {
      spaceId: identity.spaceId,
      isEncrypted: false,
      signingPrivateKey: identity.signing.privateKey,
      encryptionPrivateKey: identity.encryption.privateKey,
    };

    if (!meta) {
      meta = {
        id: "meta",
        hasPassphrase: false,
        activeSpaceId: identity.spaceId,
        createdAt: Date.now(),
      };
      await tx.objectStore("vault_meta").put(meta);
    }
  }

  // Always update active space if not set
  meta.activeSpaceId = identity.spaceId;
  await tx.objectStore("vault_meta").put(meta);
  await tx.objectStore("credentials").put(credRecord);
  await tx.done;
}

export async function loadSpaceCredentials(
  spaceId: string,
  passphrase?: string
): Promise<{ signingPrivateKey: string; encryptionPrivateKey: string }> {
  const db = await getDb();
  const cred = await db.get("credentials", spaceId);
  if (!cred) {
    throw new Error("No credentials found for this space");
  }

  if (!cred.isEncrypted) {
    return {
      signingPrivateKey: cred.signingPrivateKey,
      encryptionPrivateKey: cred.encryptionPrivateKey,
    };
  }

  if (!passphrase) {
    throw new Error("Vault is locked: passphrase required");
  }

  const meta = await db.get("vault_meta", "meta");
  if (!meta || !meta.passphraseSalt || !cred.iv || !cred.tag) {
    throw new Error("Corrupted vault metadata");
  }

  const salt = hexToBytes(meta.passphraseSalt);
  const key = pbkdf2(sha256, textToBytes(passphrase), salt, { c: 50000, dkLen: 32 });
  const iv = hexToBytes(cred.iv);
  const ct = hexToBytes(cred.signingPrivateKey);
  const tag = hexToBytes(cred.tag);

  const combined = new Uint8Array(ct.length + tag.length);
  combined.set(ct, 0);
  combined.set(tag, ct.length);

  try {
    const cipher = gcm(key, iv);
    const decrypted = cipher.decrypt(combined);
    const parsed = JSON.parse(bytesToText(decrypted));
    return {
      signingPrivateKey: parsed.signing,
      encryptionPrivateKey: parsed.encryption,
    };
  } catch {
    throw new Error("Incorrect vault passphrase");
  }
}

export async function deleteStoredSpace(spaceId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(["spaces", "credentials", "vault_meta"], "readwrite");
  await tx.objectStore("spaces").delete(spaceId);
  await tx.objectStore("credentials").delete(spaceId);

  const remaining = await tx.objectStore("spaces").getAll();
  const meta = await tx.objectStore("vault_meta").get("meta");
  if (meta) {
    if (remaining.length === 0) {
      await tx.objectStore("vault_meta").delete("meta");
    } else if (meta.activeSpaceId === spaceId) {
      meta.activeSpaceId = remaining[0].spaceId;
      await tx.objectStore("vault_meta").put(meta);
    }
  }
  await tx.done;
}

export async function setActiveSpaceId(spaceId: string): Promise<void> {
  const db = await getDb();
  const meta = await db.get("vault_meta", "meta");
  if (meta) {
    meta.activeSpaceId = spaceId;
    await db.put("vault_meta", meta);
  }
}

export async function isSpacePassphraseProtected(spaceId: string): Promise<boolean> {
  const db = await getDb();
  const cred = await db.get("credentials", spaceId);
  return !!cred?.isEncrypted;
}

export async function verifyPassphrase(spaceId: string, passphrase: string): Promise<boolean> {
  try {
    const creds = await loadSpaceCredentials(spaceId, passphrase);
    return !!creds && !!creds.signingPrivateKey;
  } catch {
    return false;
  }
}

export async function setSpacePassphrase(spaceId: string, passphrase: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(["spaces", "credentials", "vault_meta"], "readwrite");
  const cred = await tx.objectStore("credentials").get(spaceId);
  if (!cred) throw new Error("No space credentials found in storage");

  const signingKey = cred.signingPrivateKey;
  const encryptionKey = cred.encryptionPrivateKey;

  if (cred.isEncrypted) {
    throw new Error("Space is already password protected");
  }

  let meta = await tx.objectStore("vault_meta").get("meta");
  const salt = getRandomBytes(16);
  const key = pbkdf2(sha256, textToBytes(passphrase), salt, { c: 50000, dkLen: 32 });
  const iv = getRandomBytes(12);
  const cipher = gcm(key, iv);

  const plaintextCreds = JSON.stringify({
    signing: signingKey,
    encryption: encryptionKey,
  });
  const encrypted = cipher.encrypt(textToBytes(plaintextCreds));
  const tag = encrypted.subarray(encrypted.length - 16);
  const ct = encrypted.subarray(0, encrypted.length - 16);

  const updatedCred: StoredCredential = {
    spaceId,
    isEncrypted: true,
    signingPrivateKey: bytesToHex(ct),
    encryptionPrivateKey: "",
    iv: bytesToHex(iv),
    tag: bytesToHex(tag),
  };

  meta = {
    id: "meta",
    hasPassphrase: true,
    passphraseSalt: bytesToHex(salt),
    activeSpaceId: spaceId,
    createdAt: meta?.createdAt || Date.now(),
  };

  await tx.objectStore("vault_meta").put(meta);
  await tx.objectStore("credentials").put(updatedCred);
  await tx.done;
}
