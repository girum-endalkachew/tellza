import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { spaces, messages, messageStates, conversations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { redis } from "@/lib/services/redis";
import { getRandomBytes, bytesToHex, textToBytes } from "@/lib/crypto/utils";
import { sha256 } from "@noble/hashes/sha2.js";
import { z } from "zod";

const messageSubmissionSchema = z.object({
  spaceId: z.string().min(8),
  envelope: z.object({
    version: z.literal(1),
    ephemeralPublicKey: z.string().length(64),
    iv: z.string().length(24), // 12-byte hex
    ciphertext: z.string().min(2).max(16384), // Maximum ~8KB message limit
    tag: z.string().length(32), // 16-byte hex
    context: z.string().optional(),
  }),
  // Optional conversation keys for private accountless reply
  conversation: z
    .object({
      senderPublicEncryptionKey: z.string().length(64),
      senderPublicSigningKey: z.string().length(64),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = messageSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid message payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { spaceId, envelope, conversation } = parsed.data;

    // Rate limiting: max 10 messages per minute per IP
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "127.0.0.1";
    const rateLimit = await redis.checkRateLimit(`msg_submit:${ip}`, 10, 60);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit exceeded. Please wait ${rateLimit.resetInSeconds}s before sending another message.`,
        },
        { status: 429 }
      );
    }

    // Verify target space exists and is accepting messages
    const spaceData = await db
      .select({
        id: spaces.id,
        isPaused: spaces.isPaused,
        isSuspended: spaces.isSuspended,
      })
      .from(spaces)
      .where(eq(spaces.id, spaceId))
      .limit(1);

    if (spaceData.length === 0) {
      return NextResponse.json({ error: "Destination space not found" }, { status: 404 });
    }

    const space = spaceData[0];
    if (space.isSuspended) {
      return NextResponse.json(
        { error: "This space is currently suspended and cannot receive messages." },
        { status: 403 }
      );
    }
    if (space.isPaused) {
      return NextResponse.json(
        { error: "The owner of this space has paused message reception." },
        { status: 403 }
      );
    }

    // Generate unique message ID
    const messageId = `msg_${bytesToHex(getRandomBytes(12))}`;

    // Insert encrypted message
    await db.insert(messages).values({
      id: messageId,
      spaceId,
      ephemeralPublicKey: envelope.ephemeralPublicKey,
      iv: envelope.iv,
      ciphertext: envelope.ciphertext,
      tag: envelope.tag,
      context: envelope.context || "",
    });

    // Initialize unread state
    await db.insert(messageStates).values({
      messageId,
      spaceId,
      isRead: false,
      isStarred: false,
      isArchived: false,
    });

    // If sender requested a private reply channel, record conversation
    let conversationResult: { conversationId: string; returnCredential: string } | null = null;

    if (conversation) {
      const conversationId = `conv_${bytesToHex(getRandomBytes(12))}`;
      const rawReturnCredential = bytesToHex(getRandomBytes(16));
      const credentialHash = bytesToHex(sha256(textToBytes(rawReturnCredential)));

      // 30 days expiration for ephemeral conversations
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      await db.insert(conversations).values({
        id: conversationId,
        spaceId,
        messageId,
        senderPublicEncryptionKey: conversation.senderPublicEncryptionKey,
        senderPublicSigningKey: conversation.senderPublicSigningKey,
        returnCredentialHash: credentialHash,
        expiresAt,
      });

      conversationResult = {
        conversationId,
        returnCredential: rawReturnCredential,
      };
    }

    return NextResponse.json(
      {
        success: true,
        messageId,
        conversation: conversationResult,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("Message submission error:", err);
    return NextResponse.json({ error: "Failed to submit encrypted message" }, { status: 500 });
  }
}
