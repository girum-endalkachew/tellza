import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { studioCards, spaces } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { redis } from "@/lib/services/redis";
import { verifyCanonicalRequest } from "@/lib/crypto/keys";
import { getRandomBytes, bytesToHex } from "@/lib/crypto/utils";
import { z } from "zod";

const createCardSchema = z.object({
  spaceId: z.string().min(8),
  signature: z.string().length(128),
  payload: z.object({
    action: z.literal("CREATE_STUDIO_CARD"),
    nonce: z.string().min(16),
    timestamp: z.number(),
    details: z.object({
      cardType: z.enum(["answer", "drop", "pulse"]),
      sourceId: z.string().min(4),
      preset: z.enum(["clean", "bold", "midnight", "aurora"]).default("clean"),
      aspectRatio: z.enum(["story", "square"]).default("story"),
      headline: z.string().min(1).max(280),
      bodyText: z.string().min(1).max(2000),
      subText: z.string().max(200).default(""),
      badge: z.string().max(50).default(""),
    }),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = createCardSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload", details: parsed.error.issues }, { status: 400 });
    }

    const { spaceId, signature, payload } = parsed.data;

    // Freshness check
    if (Math.abs(Date.now() - payload.timestamp) > 120000) {
      return NextResponse.json({ error: "Request expired" }, { status: 401 });
    }

    // Single use nonce
    const challengeValid = await redis.consumeChallenge(payload.nonce, spaceId);
    if (!challengeValid) {
      return NextResponse.json({ error: "Invalid challenge nonce" }, { status: 401 });
    }

    // Verify ownership
    const spaceRecord = await db
      .select({ publicSigningKey: spaces.publicSigningKey })
      .from(spaces)
      .where(eq(spaces.id, spaceId))
      .limit(1);

    if (spaceRecord.length === 0) {
      return NextResponse.json({ error: "Space not found" }, { status: 404 });
    }

    const canonicalPayload = {
      action: payload.action,
      details: payload.details || {},
      nonce: payload.nonce,
      spaceId,
      timestamp: payload.timestamp,
    };

    const isSigValid =
      verifyCanonicalRequest(spaceRecord[0].publicSigningKey, canonicalPayload, signature) ||
      verifyCanonicalRequest(spaceRecord[0].publicSigningKey, rawBody.payload, signature);

    if (!isSigValid) {
      return NextResponse.json({ error: "Signature verification failed" }, { status: 401 });
    }

    const cardId = `scd_${bytesToHex(getRandomBytes(10))}`;
    const { cardType, sourceId, preset, aspectRatio, headline, bodyText, subText, badge } = payload.details;

    await db.insert(studioCards).values({
      id: cardId,
      spaceId,
      cardType,
      sourceId,
      preset,
      aspectRatio,
      headline,
      bodyText,
      subText: subText || "",
      badge: badge || "",
      isPublished: true,
    });

    return NextResponse.json({
      success: true,
      card: {
        id: cardId,
        cardType,
        sourceId,
        preset,
        aspectRatio,
        headline,
        bodyText,
        subText,
        badge,
      },
    });
  } catch (err: unknown) {
    console.error("Studio card save error:", err);
    return NextResponse.json({ error: "Failed to save Studio card" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const spaceId = searchParams.get("spaceId");

    if (!spaceId) {
      return NextResponse.json({ error: "spaceId is required" }, { status: 400 });
    }

    const cards = await db
      .select()
      .from(studioCards)
      .where(eq(studioCards.spaceId, spaceId))
      .orderBy(desc(studioCards.createdAt))
      .limit(50);

    return NextResponse.json({ cards });
  } catch (err: unknown) {
    console.error("List studio cards error:", err);
    return NextResponse.json({ error: "Failed to list cards" }, { status: 500 });
  }
}
