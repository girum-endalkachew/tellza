export interface KeyPairHex {
  publicKey: string;
  privateKey: string;
}

export interface SpaceIdentity {
  spaceId: string;
  handle: string;
  displayName: string;
  signing: KeyPairHex;
  encryption: KeyPairHex;
  createdAt: number;
  theme?: string;
}

export interface PublicSpaceProfile {
  spaceId: string;
  handle: string;
  displayName: string;
  publicSigningKey: string;
  publicEncryptionKey: string;
  createdAt: number;
}

export interface EncryptedEnvelope {
  version: 1;
  ephemeralPublicKey: string; // Hex X25519 public key
  iv: string; // Hex 12-byte IV
  ciphertext: string; // Hex ciphertext
  tag: string; // Hex 16-byte authentication tag
  context?: string; // Optional context binding (e.g. spaceId)
}

export interface CanonicalSignPayload {
  spaceId: string;
  action: string;
  nonce: string;
  timestamp: number;
  details?: Record<string, unknown>;
}

export interface BackupContainer {
  version: 1;
  app: "tellza";
  kdf: {
    algorithm: "PBKDF2";
    hash: "SHA-256";
    iterations: 100000;
    salt: string; // Hex
  };
  cipher: {
    algorithm: "AES-256-GCM";
    iv: string; // Hex
    tag: string; // Hex
    ciphertext: string; // Hex
  };
  exportedAt: number;
}
