import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { drops, pulseOptions, spaces, publicProfiles } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { redis } from "@/lib/services/redis";
import { verifyCanonicalRequest } from "@/lib/crypto/keys";
import { z } from "zod";

const updateDropSchema = z.object({
  spaceId: z.string().min(8),
  signature: z.string().length(128),
  payload: z.object({
    action: z.literal("UPDATE_DROP"),
    nonce: z.string().min(16),
    timestamp: z.number(),
    details: z.object({
      status: z.enum(["live", "paused", "closed", "archived"]).optional(),
      title: z.string().min(2).max(180).optional(),
      prompt: z.string().max(2000).optional(),
      responseCap: z.number().int().min(1).max(10000).nullable().optional(),
    }),
  }),
});

const deleteDropSchema = z.object({
  spaceId: z.string().min(8),
  signature: z.string().length(128),
  payload: z.object({
    action: z.literal("DELETE_DROP"),
    nonce: z.string().min(16),
    timestamp: z.number(),
    details: z.object({}).optional(),
  }),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ dropId: string }> }
) {
  try {
    const { dropId } = await params;

    const dropRecords = await db
      .select()
      .from(drops)
      .where(eq(drops.id, dropId))
      .limit(1);

    if (dropRecords.length === 0) {
      return NextResponse.json({ error: "Drop not found" }, { status: 404 });
    }

    const drop = dropRecords[0];

    // Compute effective status
    let effectiveStatus = drop.status;
    if (drop.status === "live" && drop.expiresAt && new Date(drop.expiresAt) < new Date()) {
      effectiveStatus = "closed";
    }
    if (drop.status === "live" && drop.responseCap && drop.responseCount >= drop.responseCap) {
      effectiveStatus = "closed";
    }

    let pulseOpts = undefined;
    if (drop.format === "pulse") {
      pulseOpts = await db
        .select()
        .from(pulseOptions)
        .where(eq(pulseOptions.dropId, drop.id))
        .orderBy(pulseOptions.order);
    }

    // Space handle for share URLs
    const profile = await db
      .select({ handle: publicProfiles.handle, displayName: publicProfiles.displayName })
      .from(publicProfiles)
      .where(eq(publicProfiles.spaceId, drop.spaceId))
      .limit(1);

    return NextResponse.json({
      drop: {
        ...drop,
        status: effectiveStatus,
        pulseOptions: pulseOpts,
        owner: profile[0] || null,
        shareUrl: `/u/${profile[0]?.handle || "u"}/drops/${drop.slug}`,
      },
    });
  } catch (err: unknown) {
    console.error("Failed to get drop:", err);
    return NextResponse.json({ error: "Failed to load drop" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ dropId: string }> }
) {
  try {
    const { dropId } = await params;
    const rawBody = await req.json();
    const parsed = updateDropSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { spaceId, signature, payload } = parsed.data;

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

    // Verify drop exists and belongs to this space
    const dropRecord = await db
      .select()
      .from(drops)
      .where(and(eq(drops.id, dropId), eq(drops.spaceId, spaceId)))
      .limit(1);

    if (dropRecord.length === 0) {
      return NextResponse.json({ error: "Drop not found or unauthorized" }, { status: 404 });
    }

    const updates: Record<string, any> = {
      updatedAt: new Date(),
    };

    if (payload.details.status) {
      updates.status = payload.details.status;
      if (payload.details.status === "closed") {
        updates.closedAt = new Date();
      }
    }

    if (payload.details.title) {
      updates.title = payload.details.title;
    }

    if (payload.details.prompt !== undefined) {
      updates.prompt = payload.details.prompt;
    }

    if (payload.details.responseCap !== undefined) {
      updates.responseCap = payload.details.responseCap;
    }

    await db
      .update(drops)
      .set(updates)
      .where(eq(drops.id, dropId));

    return NextResponse.json({ success: true, updated: updates });
  } catch (err: unknown) {
    console.error("Drop update error:", err);
    return NextResponse.json({ error: "Failed to update Drop" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ dropId: string }> }
) {
  try {
    const { dropId } = await params;
    const rawBody = await req.json();
    const parsed = deleteDropSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid delete payload" }, { status: 400 });
    }

    const { spaceId, signature, payload } = parsed.data;

    // Freshness
    if (Math.abs(Date.now() - payload.timestamp) > 120000) {
      return NextResponse.json({ error: "Request expired" }, { status: 401 });
    }

    // Nonce
    const challengeValid = await redis.consumeChallenge(payload.nonce, spaceId);
    if (!challengeValid) {
      return NextResponse.json({ error: "Invalid challenge nonce" }, { status: 401 });
    }

    // Verify space key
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

    // Delete drop (cascades pulseOptions, pulseVotes; nulls messages.dropId)
    await db
      .delete(drops)
      .where(and(eq(drops.id, dropId), eq(drops.spaceId, spaceId)));

    return NextResponse.json({ success: true, deleted: dropId });
  } catch (err: unknown) {
    console.error("Drop delete error:", err);
    return NextResponse.json({ error: "Failed to delete Drop" }, { status: 500 });
  }
}
