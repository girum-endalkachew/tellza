import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const ADMIN_COOKIE_NAME = "tellza_admin_session";
const ADMIN_SECRET = process.env.ADMIN_SECRET || "";

/**
 * Constant-time comparison between provided admin key and configured secret.
 */
export function verifyAdminKey(providedKey: string): boolean {
  if (!ADMIN_SECRET || !providedKey) return false;
  const a = crypto.createHash("sha256").update(providedKey.trim()).digest();
  const b = crypto.createHash("sha256").update(ADMIN_SECRET).digest();
  return crypto.timingSafeEqual(a, b);
}

/**
 * Generate a cryptographically signed session token for admin access.
 */
export function generateAdminSessionToken(): string {
  if (!ADMIN_SECRET) {
    throw new Error("ADMIN_SECRET is not configured on the server");
  }
  const payload = JSON.stringify({
    role: "admin",
    issuedAt: Date.now(),
    nonce: crypto.randomBytes(16).toString("hex"),
  });
  const encodedPayload = Buffer.from(payload).toString("base64url");
  const signature = crypto
    .createHmac("sha256", ADMIN_SECRET)
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

/**
 * Validate an incoming admin session token.
 */
export function verifyAdminSessionToken(token: string | null | undefined): boolean {
  if (!ADMIN_SECRET || !token || !token.includes(".")) return false;

  const [encodedPayload, signature] = token.split(".");
  if (!encodedPayload || !signature) return false;

  const expectedSignature = crypto
    .createHmac("sha256", ADMIN_SECRET)
    .update(encodedPayload)
    .digest("base64url");

  try {
    const isSigValid = crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
    if (!isSigValid) return false;

    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf-8"));
    // Valid for 7 days
    const isExpired = Date.now() - payload.issuedAt > 7 * 24 * 60 * 60 * 1000;
    return !isExpired && payload.role === "admin";
  } catch {
    return false;
  }
}

/**
 * Helper to check admin request authorization from cookies or Authorization header.
 */
export function isAuthorizedAdmin(req: NextRequest): boolean {
  if (!ADMIN_SECRET) return false;

  // Check cookie
  const cookieToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (verifyAdminSessionToken(cookieToken)) return true;

  // Check Bearer header
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearerToken = authHeader.substring(7).trim();
    if (verifyAdminKey(bearerToken) || verifyAdminSessionToken(bearerToken)) {
      return true;
    }
  }

  // Check x-admin-key header
  const customHeader = req.headers.get("x-admin-key");
  if (customHeader && verifyAdminKey(customHeader)) {
    return true;
  }

  return false;
}

/**
 * Enforce admin authentication guard for route handlers.
 */
export function requireAdmin(req: NextRequest): NextResponse | null {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      { error: "Unauthorized. Admin privileges required." },
      { status: 401 }
    );
  }
  return null;
}

export { ADMIN_COOKIE_NAME, ADMIN_SECRET };
