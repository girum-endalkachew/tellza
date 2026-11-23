import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { spaces, messages, messageStates } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { redis } from "@/lib/services/redis";
import { verifyCanonicalRequest } from "@/lib/crypto/keys";
import { z } from "zod";

const stateUpdateSchema = z.object({
  spaceId: z.string().min(8),
  signature: z.string().length(128),
  payload: z.object({
    spaceId: z.string().min(8),
    action: z.enum(["MARK_READ", "MARK_UNREAD", "STAR", "UNSTAR", "ARCHIVE", "RESTORE", "DELETE"]),
    nonce: z.string().length(32),
    timestamp: z.number(),
    details: z.object({
      messageId: z.string(),
    }),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = stateUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid state update payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { spaceId, signature, payload } = parsed.data;
    const { action, details } = payload;
    const { messageId } = details;

    // Verify timestamp freshness
    if (Math.abs(Date.now() - payload.timestamp) > 120000) {
      return NextResponse.json({ error: "Request expired" }, { status: 401 });
    }

    // Atomically consume challenge
    const challengeValid = await redis.consumeChallenge(payload.nonce, spaceId);
    if (!challengeValid) {
      return NextResponse.json({ error: "Invalid or replayed challenge nonce" }, { status: 401 });
    }

    // Verify signature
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

    // Perform state update
    if (action === "DELETE") {
      // Cascades to messageStates and conversations
      await db.delete(messages).where(and(eq(messages.id, messageId), eq(messages.spaceId, spaceId)));
      return NextResponse.json({ success: true, messageId, action: "DELETED" });
    }

    const updates: Partial<{
      isRead: boolean;
      readAt: Date | null;
      isStarred: boolean;
      isArchived: boolean;
      updatedAt: Date;
    }> = { updatedAt: new Date() };

    switch (action) {
      case "MARK_READ":
        updates.isRead = true;
        updates.readAt = new Date();
        break;
      case "MARK_UNREAD":
        updates.isRead = false;
        updates.readAt = null;
        break;
      case "STAR":
        updates.isStarred = true;
        break;
      case "UNSTAR":
        updates.isStarred = false;
        break;
      case "ARCHIVE":
        updates.isArchived = true;
        break;
      case "RESTORE":
        updates.isArchived = false;
        break;
    }

    await db
      .update(messageStates)
      .set(updates)
      .where(and(eq(messageStates.messageId, messageId), eq(messageStates.spaceId, spaceId)));

    return NextResponse.json({ success: true, messageId, action, updates });
  } catch (err: unknown) {
    console.error("State update error:", err);
    return NextResponse.json({ error: "Failed to update message state" }, { status: 500 });
  }
}
