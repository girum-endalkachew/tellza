import { ed25519, x25519 } from "@noble/curves/ed25519.js";
import { bytesToHex, hexToBytes, textToBytes, generateOpaqueId } from "./utils";
import type { SpaceIdentity, CanonicalSignPayload, PublicSpaceProfile } from "./types";

/**
 * Generates a completely new independent cryptographic Space identity in the client.
 */
export function generateSpaceIdentity(
  handle: string,
  displayName: string,
  spaceId?: string
): SpaceIdentity {
  // Ed25519 for request signing and identity ownership proof
  const edSecret = ed25519.utils.randomSecretKey();
  const edPublic = ed25519.getPublicKey(edSecret);

  // X25519 for receiving end-to-end encrypted messages
  const xSecret = x25519.utils.randomSecretKey();
  const xPublic = x25519.getPublicKey(xSecret);

  const cleanHandle = handle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");

  return {
    spaceId: spaceId || generateOpaqueId("spc"),
    handle: cleanHandle,
    displayName: displayName.trim(),
    signing: {
      privateKey: bytesToHex(edSecret),
      publicKey: bytesToHex(edPublic),
    },
    encryption: {
      privateKey: bytesToHex(xSecret),
      publicKey: bytesToHex(xPublic),
    },
    createdAt: Date.now(),
  };
}

/**
 * Creates canonical string representation of a request for deterministic signature generation.
 */
export function createCanonicalPayloadString(payload: CanonicalSignPayload): string {
  return JSON.stringify({
    action: payload.action,
    details: payload.details || {},
    nonce: payload.nonce,
    spaceId: payload.spaceId,
    timestamp: payload.timestamp,
  });
}

/**
 * Signs a canonical request using the space's private signing key.
 */
export function signCanonicalRequest(
  privateKeyHex: string,
  payload: CanonicalSignPayload
): string {
  const canonicalStr = createCanonicalPayloadString(payload);
  const messageBytes = textToBytes(canonicalStr);
  const secretKeyBytes = hexToBytes(privateKeyHex);
  const signatureBytes = ed25519.sign(messageBytes, secretKeyBytes);
  return bytesToHex(signatureBytes);
}

/**
 * Verifies a canonical signature against the space's public signing key.
 */
export function verifyCanonicalRequest(
  publicKeyHex: string,
  payload: CanonicalSignPayload,
  signatureHex: string
): boolean {
  try {
    const canonicalStr = createCanonicalPayloadString(payload);
    const messageBytes = textToBytes(canonicalStr);
    const publicKeyBytes = hexToBytes(publicKeyHex);
    const signatureBytes = hexToBytes(signatureHex);
    return ed25519.verify(signatureBytes, messageBytes, publicKeyBytes);
  } catch {
    return false;
  }
}

/**
 * Strips private keys to create a public profile representation safe for sharing or registering.
 */
export function getPublicProfile(identity: SpaceIdentity): PublicSpaceProfile {
  return {
    spaceId: identity.spaceId,
    handle: identity.handle,
    displayName: identity.displayName,
    publicSigningKey: identity.signing.publicKey,
    publicEncryptionKey: identity.encryption.publicKey,
    createdAt: identity.createdAt,
  };
}
