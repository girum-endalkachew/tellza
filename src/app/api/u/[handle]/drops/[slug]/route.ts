import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { drops, pulseOptions, publicProfiles, spaces } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ handle: string; slug: string }> }
) {
  try {
    const { handle, slug } = await params;
    const cleanHandle = handle.toLowerCase().trim();

    // 1. Fetch space by handle
    const profileRecords = await db
      .select({
        spaceId: publicProfiles.spaceId,
        handle: publicProfiles.handle,
        displayName: publicProfiles.displayName,
        bio: publicProfiles.bio,
        theme: publicProfiles.theme,
      })
      .from(publicProfiles)
      .where(eq(publicProfiles.handle, cleanHandle))
      .limit(1);

    if (profileRecords.length === 0) {
      return NextResponse.json({ error: "Owner profile not found" }, { status: 404 });
    }

    const profile = profileRecords[0];

    // 2. Fetch space encryption key
    const spaceRecord = await db
      .select({
        publicEncryptionKey: spaces.publicEncryptionKey,
        isPaused: spaces.isPaused,
        isSuspended: spaces.isSuspended,
      })
      .from(spaces)
      .where(eq(spaces.id, profile.spaceId))
      .limit(1);

    if (spaceRecord.length === 0) {
      return NextResponse.json({ error: "Space not found" }, { status: 404 });
    }

    if (spaceRecord[0].isSuspended) {
      return NextResponse.json(
        { error: "This space is currently suspended by moderation." },
        { status: 403 }
      );
    }

    // 3. Fetch drop by spaceId and slug
    const dropRecords = await db
      .select()
      .from(drops)
      .where(and(eq(drops.spaceId, profile.spaceId), eq(drops.slug, slug)))
      .limit(1);

    if (dropRecords.length === 0) {
      return NextResponse.json({ error: "Drop not found or expired" }, { status: 404 });
    }

    const drop = dropRecords[0];

    // 4. Compute effective status
    let effectiveStatus: "live" | "paused" | "closed" | "expired" | "cap_reached" = drop.status as any;

    if (spaceRecord[0].isPaused || drop.status === "paused") {
      effectiveStatus = "paused";
    } else if (drop.status === "closed" || drop.status === "archived") {
      effectiveStatus = "closed";
    } else if (drop.expiresAt && new Date(drop.expiresAt) < new Date()) {
      effectiveStatus = "expired";
    } else if (drop.responseCap && drop.responseCount >= drop.responseCap) {
      effectiveStatus = "cap_reached";
    }

    // 5. If Pulse, fetch options
    let pulseOpts = undefined;
    if (drop.format === "pulse") {
      pulseOpts = await db
        .select({
          id: pulseOptions.id,
          label: pulseOptions.label,
          order: pulseOptions.order,
          voteCount: pulseOptions.voteCount,
        })
        .from(pulseOptions)
        .where(eq(pulseOptions.dropId, drop.id))
        .orderBy(pulseOptions.order);
    }

    let categories: string[] = [];
    try {
      categories = JSON.parse(drop.categories || "[]");
    } catch {
      categories = [];
    }

    return NextResponse.json({
      drop: {
        id: drop.id,
        slug: drop.slug,
        format: drop.format,
        title: drop.title,
        prompt: drop.prompt,
        status: effectiveStatus,
        expiresAt: drop.expiresAt ? drop.expiresAt.toISOString() : null,
        responseCap: drop.responseCap,
        responseCount: drop.responseCount,
        categories,
        pulseOptions: pulseOpts,
      },
      space: {
        spaceId: profile.spaceId,
        handle: profile.handle,
        displayName: profile.displayName,
        bio: profile.bio,
        theme: profile.theme,
        publicEncryptionKey: spaceRecord[0].publicEncryptionKey,
      },
    });
  } catch (err: unknown) {
    console.error("Public drop query error:", err);
    return NextResponse.json({ error: "Failed to load Drop" }, { status: 500 });
  }
}
