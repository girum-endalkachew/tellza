import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { spaces, publishedAnswers } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { redis } from "@/lib/services/redis";
import { verifyCanonicalRequest } from "@/lib/crypto/keys";
import { getRandomBytes, bytesToHex } from "@/lib/crypto/utils";
import { z } from "zod";

const publishAnswerSchema = z.object({
  spaceId: z.string().min(8),
  signature: z.string().length(128),
  payload: z.object({
    spaceId: z.string().min(8),
    action: z.literal("PUBLISH_ANSWER"),
    nonce: z.string().length(32),
    timestamp: z.number(),
    details: z.object({
      questionExcerpt: z.string().min(1).max(500),
      answerText: z.string().min(1).max(2000),
    }),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = publishAnswerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid publish payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { spaceId, signature, payload } = parsed.data;
    const { questionExcerpt, answerText } = payload.details;

    // Freshness check
    if (Math.abs(Date.now() - payload.timestamp) > 120000) {
      return NextResponse.json({ error: "Request expired" }, { status: 401 });
    }

    // Single-use challenge consumption
    const challengeValid = await redis.consumeChallenge(payload.nonce, spaceId);
    if (!challengeValid) {
      return NextResponse.json({ error: "Invalid or replayed challenge nonce" }, { status: 401 });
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

    if (!verifyCanonicalRequest(spaceRecord[0].publicSigningKey, payload, signature)) {
      return NextResponse.json({ error: "Signature verification failed" }, { status: 401 });
    }

    const answerId = `ans_${bytesToHex(getRandomBytes(12))}`;

    await db.insert(publishedAnswers).values({
      id: answerId,
      spaceId,
      questionExcerpt,
      answerText,
      isPublished: true,
    });

    return NextResponse.json({
      success: true,
      answerId,
      url: `/answers/${answerId}`,
    });
  } catch (err: unknown) {
    console.error("Publish answer error:", err);
    return NextResponse.json({ error: "Failed to publish answer" }, { status: 500 });
  }
}
