import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { spaces, conversations, replies } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { redis } from "@/lib/services/redis";
import { verifyCanonicalRequest } from "@/lib/crypto/keys";
import { getRandomBytes, bytesToHex } from "@/lib/crypto/utils";
import { z } from "zod";

const replySchema = z.object({
  spaceId: z.string().min(8),
  signature: z.string().length(128),
  payload: z.object({
    spaceId: z.string().min(8),
    action: z.literal("REPLY_MESSAGE"),
    nonce: z.string().length(32),
    timestamp: z.number(),
    details: z.object({
      conversationId: z.string(),
      envelope: z.object({
        version: z.number().optional(),
        ephemeralPublicKey: z.string().length(64),
        iv: z.string().length(24),
        ciphertext: z.string().min(2),
        tag: z.string().length(32),
        context: z.string().optional(),
      }),
      ownerSignature: z.string().length(128),
    }),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = replySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid reply payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { spaceId, signature, payload } = parsed.data;
    const { conversationId, envelope, ownerSignature } = payload.details;

    // Verify freshness
    if (Math.abs(Date.now() - payload.timestamp) > 120000) {
      return NextResponse.json({ error: "Request expired" }, { status: 401 });
    }

    // Atomically consume challenge
    const challengeValid = await redis.consumeChallenge(payload.nonce, spaceId);
    if (!challengeValid) {
      return NextResponse.json({ error: "Invalid or replayed challenge nonce" }, { status: 401 });
    }

    // Verify space ownership
    const spaceRecord = await db
      .select({ publicSigningKey: spaces.publicSigningKey })
      .from(spaces)
      .where(eq(spaces.id, spaceId))
      .limit(1);

    if (spaceRecord.length === 0) {
      return NextResponse.json({ error: "Space not found" }, { status: 404 });
    }

    if (!verifyCanonicalRequest(spaceRecord[0].publicSigningKey, body.payload, signature)) {
      return NextResponse.json({ error: "Signature verification failed" }, { status: 401 });
    }

    // Verify conversation belongs to this space
    const convRecord = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(and(eq(conversations.id, conversationId), eq(conversations.spaceId, spaceId)))
      .limit(1);

    if (convRecord.length === 0) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    const replyId = `rep_${bytesToHex(getRandomBytes(12))}`;

    await db.insert(replies).values({
      id: replyId,
      conversationId,
      ephemeralPublicKey: envelope.ephemeralPublicKey,
      iv: envelope.iv,
      ciphertext: envelope.ciphertext,
      tag: envelope.tag,
      ownerSignature,
    });

    return NextResponse.json({
      success: true,
      replyId,
    });
  } catch (err: unknown) {
    console.error("Reply creation error:", err);
    return NextResponse.json({ error: "Failed to store encrypted reply" }, { status: 500 });
  }
}
