import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { spaces, publicProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { redis } from "@/lib/services/redis";
import { verifyCanonicalRequest } from "@/lib/crypto/keys";
import { z } from "zod";

const settingsRequestSchema = z.object({
  spaceId: z.string().min(8),
  signature: z.string().length(128),
  payload: z.object({
    spaceId: z.string().min(8),
    action: z.literal("UPDATE_SETTINGS"),
    nonce: z.string().length(32),
    timestamp: z.number(),
    details: z.object({
      displayName: z.string().min(1).max(50).optional(),
      bio: z.string().max(280).optional(),
      theme: z.string().max(32).optional(),
      showAnswers: z.boolean().optional(),
      acceptsMessages: z.boolean().optional(),
    }),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = settingsRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid settings request payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { spaceId, signature, payload } = parsed.data;

    if (spaceId !== payload.spaceId) {
      return NextResponse.json({ error: "Space ID mismatch" }, { status: 400 });
    }

    const now = Date.now();
    if (Math.abs(now - payload.timestamp) > 120000) {
      return NextResponse.json(
        { error: "Request expired. Please retry." },
        { status: 401 }
      );
    }

    const challengeValid = await redis.consumeChallenge(payload.nonce, spaceId);
    if (!challengeValid) {
      return NextResponse.json(
        { error: "Invalid or already-consumed challenge nonce." },
        { status: 401 }
      );
    }

    const spaceList = await db
      .select({ publicSigningKey: spaces.publicSigningKey })
      .from(spaces)
      .where(eq(spaces.id, spaceId))
      .limit(1);

    if (spaceList.length === 0) {
      return NextResponse.json({ error: "Space not found" }, { status: 404 });
    }

    const isValidSignature = verifyCanonicalRequest(
      spaceList[0].publicSigningKey,
      payload,
      signature
    );

    if (!isValidSignature) {
      return NextResponse.json(
        { error: "Cryptographic signature verification failed." },
        { status: 403 }
      );
    }

    const { displayName, bio, theme, showAnswers, acceptsMessages } = payload.details;

    const updateFields: Record<string, unknown> = {
      updatedAt: new Date(),
    };
    if (displayName !== undefined) updateFields.displayName = displayName;
    if (bio !== undefined) updateFields.bio = bio;
    if (theme !== undefined) updateFields.theme = theme;
    if (showAnswers !== undefined) updateFields.showAnswers = showAnswers;
    if (acceptsMessages !== undefined) updateFields.acceptsMessages = acceptsMessages;

    await db
      .update(publicProfiles)
      .set(updateFields)
      .where(eq(publicProfiles.spaceId, spaceId));

    if (acceptsMessages !== undefined) {
      await db
        .update(spaces)
        .set({ isPaused: !acceptsMessages, updatedAt: new Date() })
        .where(eq(spaces.id, spaceId));
    }

    return NextResponse.json({
      success: true,
      updated: updateFields,
    });
  } catch (err: unknown) {
    console.error("Failed to update space settings:", err);
    return NextResponse.json(
      { error: "Internal server error updating settings." },
      { status: 500 }
    );
  }
}
