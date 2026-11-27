import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { conversations, replies, spaces } from "@/db/schema";
import { eq } from "drizzle-orm";
import { bytesToHex, textToBytes } from "@/lib/crypto/utils";
import { sha256 } from "@noble/hashes/sha2.js";
import { z } from "zod";

const retrieveReplySchema = z.object({
  returnCredential: z.string().min(16),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> }
) {
  try {
    const { conversationId } = await params;
    const body = await req.json();
    const parsed = retrieveReplySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid return credential" }, { status: 400 });
    }

    const { returnCredential } = parsed.data;
    const credentialHash = bytesToHex(sha256(textToBytes(returnCredential)));

    // Fetch conversation
    const convRecord = await db
      .select({
        id: conversations.id,
        spaceId: conversations.spaceId,
        returnCredentialHash: conversations.returnCredentialHash,
        expiresAt: conversations.expiresAt,
        publicSigningKey: spaces.publicSigningKey,
      })
      .from(conversations)
      .innerJoin(spaces, eq(conversations.spaceId, spaces.id))
      .where(eq(conversations.id, conversationId))
      .limit(1);

    if (convRecord.length === 0) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    const conv = convRecord[0];

    // Check expiration
    if (conv.expiresAt && conv.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { error: "This temporary conversation has expired." },
        { status: 410 }
      );
    }

    // Verify credential hash (constant time comparison)
    if (conv.returnCredentialHash !== credentialHash) {
      return NextResponse.json({ error: "Invalid return credential" }, { status: 401 });
    }

    // Fetch reply
    const replyRecord = await db
      .select({
        id: replies.id,
        ephemeralPublicKey: replies.ephemeralPublicKey,
        iv: replies.iv,
        ciphertext: replies.ciphertext,
        tag: replies.tag,
        ownerSignature: replies.ownerSignature,
        createdAt: replies.createdAt,
      })
      .from(replies)
      .where(eq(replies.conversationId, conversationId))
      .limit(1);

    if (replyRecord.length === 0) {
      return NextResponse.json({
        status: "pending",
        message: "No reply has been submitted yet by the inbox owner.",
      });
    }

    const reply = replyRecord[0];

    return NextResponse.json({
      status: "replied",
      envelope: {
        version: 1,
        ephemeralPublicKey: reply.ephemeralPublicKey,
        iv: reply.iv,
        ciphertext: reply.ciphertext,
        tag: reply.tag,
        context: conversationId,
      },
      ownerSignature: reply.ownerSignature,
      ownerPublicSigningKey: conv.publicSigningKey,
      repliedAt: reply.createdAt,
    });
  } catch (err: unknown) {
    console.error("Retrieve reply error:", err);
    return NextResponse.json({ error: "Failed to retrieve reply" }, { status: 500 });
  }
}
