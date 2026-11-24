import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { spaces, messages, messageStates, conversations, replies, drops } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { redis } from "@/lib/services/redis";
import { verifyCanonicalRequest } from "@/lib/crypto/keys";
import { z } from "zod";

const inboxRequestSchema = z.object({
  spaceId: z.string().min(8),
  signature: z.string().length(128), // 64-byte Ed25519 hex signature
  payload: z.object({
    spaceId: z.string().min(8),
    action: z.literal("READ_INBOX"),
    nonce: z.string().length(32), // 16-byte hex nonce
    timestamp: z.number(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = inboxRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid inbox authorization payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { spaceId, signature, payload } = parsed.data;

    // Verify spaceIds match
    if (spaceId !== payload.spaceId) {
      return NextResponse.json({ error: "Space ID mismatch" }, { status: 400 });
    }

    // Verify timestamp freshness (within 2 minutes)
    const now = Date.now();
    if (Math.abs(now - payload.timestamp) > 120000) {
      return NextResponse.json(
        { error: "Authorization request expired. Please request a fresh challenge." },
        { status: 401 }
      );
    }

    // Atomically consume single-use challenge from Redis (Replay Attack Prevention)
    const challengeValid = await redis.consumeChallenge(payload.nonce, spaceId);
    if (!challengeValid) {
      return NextResponse.json(
        { error: "Invalid or replayed challenge nonce. Access denied." },
        { status: 401 }
      );
    }

    // Fetch space's registered public signing key
    const spaceRecord = await db
      .select({ publicSigningKey: spaces.publicSigningKey })
      .from(spaces)
      .where(eq(spaces.id, spaceId))
      .limit(1);

    if (spaceRecord.length === 0) {
      return NextResponse.json({ error: "Space not found" }, { status: 404 });
    }

    // Cryptographically verify Ed25519 signature
    const isSignatureValid = verifyCanonicalRequest(
      spaceRecord[0].publicSigningKey,
      payload,
      signature
    );

    if (!isSignatureValid) {
      return NextResponse.json(
        { error: "Cryptographic signature verification failed. Unauthorized." },
        { status: 401 }
      );
    }

    // Authorization verified! Fetch encrypted messages with state metadata and Drop context
    const rawMessages = await db
      .select({
        id: messages.id,
        dropId: messages.dropId,
        dropPromptSnapshot: messages.dropPromptSnapshot,
        dropTitle: drops.title,
        dropFormat: drops.format,
        ephemeralPublicKey: messages.ephemeralPublicKey,
        iv: messages.iv,
        ciphertext: messages.ciphertext,
        tag: messages.tag,
        context: messages.context,
        createdAt: messages.createdAt,
        isRead: messageStates.isRead,
        isStarred: messageStates.isStarred,
        isArchived: messageStates.isArchived,
        readAt: messageStates.readAt,
      })
      .from(messages)
      .leftJoin(messageStates, eq(messages.id, messageStates.messageId))
      .leftJoin(drops, eq(messages.dropId, drops.id))
      .where(eq(messages.spaceId, spaceId))
      .orderBy(desc(messages.createdAt))
      .limit(100);

    // Also fetch associated reply/conversation references if any
    const messageIds = rawMessages.map((m) => m.id);
    let convList: Array<{
      id: string;
      messageId: string;
      senderPublicEncryptionKey: string;
      hasReply: boolean;
    }> = [];

    if (messageIds.length > 0) {
      const convs = await db
        .select({
          id: conversations.id,
          messageId: conversations.messageId,
          senderPublicEncryptionKey: conversations.senderPublicEncryptionKey,
          replyId: replies.id,
        })
        .from(conversations)
        .leftJoin(replies, eq(conversations.id, replies.conversationId))
        .where(eq(conversations.spaceId, spaceId));

      convList = convs.map((c) => ({
        id: c.id,
        messageId: c.messageId,
        senderPublicEncryptionKey: c.senderPublicEncryptionKey,
        hasReply: !!c.replyId,
      }));
    }

    const messagesWithMetadata = rawMessages.map((msg) => {
      const conv = convList.find((c) => c.messageId === msg.id);
      return {
        id: msg.id,
        envelope: {
          version: 1,
          ephemeralPublicKey: msg.ephemeralPublicKey,
          iv: msg.iv,
          ciphertext: msg.ciphertext,
          tag: msg.tag,
          context: msg.context,
        },
        state: {
          isRead: !!msg.isRead,
          isStarred: !!msg.isStarred,
          isArchived: !!msg.isArchived,
          readAt: msg.readAt,
        },
        createdAt: msg.createdAt,
        drop: msg.dropId
          ? {
              dropId: msg.dropId,
              title: msg.dropTitle || "Drop",
              format: msg.dropFormat || "ama",
              promptSnapshot: msg.dropPromptSnapshot || null,
            }
          : null,
        conversation: conv
          ? {
              conversationId: conv.id,
              senderPublicEncryptionKey: conv.senderPublicEncryptionKey,
              hasReply: conv.hasReply,
            }
          : null,
      };
    });

    return NextResponse.json({
      success: true,
      messages: messagesWithMetadata,
    });
  } catch (err: unknown) {
    console.error("Inbox query error:", err);
    return NextResponse.json({ error: "Failed to query inbox messages" }, { status: 500 });
  }
}
