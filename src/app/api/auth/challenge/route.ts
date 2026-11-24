import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { spaces } from "@/db/schema";
import { eq } from "drizzle-orm";
import { redis } from "@/lib/services/redis";
import { getRandomBytes, bytesToHex } from "@/lib/crypto/utils";
import { z } from "zod";

const challengeSchema = z.object({
  spaceId: z.string().min(8),
});

async function generateChallenge(spaceId: string, req: NextRequest) {
  try {
    if (!spaceId || spaceId.length < 8) {
      return NextResponse.json({ error: "Invalid spaceId" }, { status: 400 });
    }

    // Verify space exists
    const existing = await db
      .select({ id: spaces.id })
      .from(spaces)
      .where(eq(spaces.id, spaceId))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Space not found" }, { status: 404 });
    }

    // Rate limit challenge requests per IP
    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const rateLimit = await redis.checkRateLimit(`challenge_req:${ip}`, 30, 60);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many challenge requests. Please wait a moment." },
        { status: 429 }
      );
    }

    // Generate random 128-bit nonce
    const nonceBytes = getRandomBytes(16);
    const nonce = bytesToHex(nonceBytes);
    const timestamp = Date.now();

    // Store in Redis (and fallback storage) with 60 seconds TTL
    await redis.set(`challenge:${nonce}`, spaceId, 60);

    return NextResponse.json({
      nonce,
      timestamp,
      expiresIn: 60,
    });
  } catch (err: unknown) {
    console.error("Challenge generation error:", err);
    return NextResponse.json({ error: "Failed to generate security challenge" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const spaceId = searchParams.get("spaceId");
  if (!spaceId) {
    return NextResponse.json({ error: "spaceId query parameter required" }, { status: 400 });
  }
  return generateChallenge(spaceId, req);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = challengeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid challenge request" }, { status: 400 });
    }

    return generateChallenge(parsed.data.spaceId, req);
  } catch {
    return NextResponse.json({ error: "Malformed request body" }, { status: 400 });
  }
}
