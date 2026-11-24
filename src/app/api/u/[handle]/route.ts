import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { spaces, publicProfiles, publishedAnswers, drops } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ handle: string }> }
) {
  try {
    const { handle } = await params;
    const cleanHandle = handle.toLowerCase().trim();

    const profileData = await db
      .select({
        spaceId: publicProfiles.spaceId,
        handle: publicProfiles.handle,
        displayName: publicProfiles.displayName,
        bio: publicProfiles.bio,
        theme: publicProfiles.theme,
        acceptsMessages: publicProfiles.acceptsMessages,
        showAnswers: publicProfiles.showAnswers,
        publicEncryptionKey: spaces.publicEncryptionKey,
        isPaused: spaces.isPaused,
        isSuspended: spaces.isSuspended,
      })
      .from(publicProfiles)
      .innerJoin(spaces, eq(publicProfiles.spaceId, spaces.id))
      .where(eq(publicProfiles.handle, cleanHandle))
      .limit(1);

    if (profileData.length === 0) {
      return NextResponse.json({ error: "Space not found" }, { status: 404 });
    }

    const space = profileData[0];

    if (space.isSuspended) {
      return NextResponse.json(
        { error: "This space has been suspended due to platform policy violations." },
        { status: 403 }
      );
    }

    // Optionally fetch published answers if enabled
    let answers: Array<{ id: string; questionExcerpt: string; answerText: string; publishedAt: Date }> = [];
    if (space.showAnswers) {
      answers = await db
        .select({
          id: publishedAnswers.id,
          questionExcerpt: publishedAnswers.questionExcerpt,
          answerText: publishedAnswers.answerText,
          publishedAt: publishedAnswers.publishedAt,
        })
        .from(publishedAnswers)
        .where(
          and(
            eq(publishedAnswers.spaceId, space.spaceId),
            eq(publishedAnswers.isPublished, true)
          )
        )
        .limit(20);
    }

    // Fetch active Drops if any
    const activeDrops = await db
      .select({
        id: drops.id,
        slug: drops.slug,
        format: drops.format,
        title: drops.title,
        prompt: drops.prompt,
        responseCount: drops.responseCount,
        expiresAt: drops.expiresAt,
      })
      .from(drops)
      .where(
        and(
          eq(drops.spaceId, space.spaceId),
          eq(drops.status, "live")
        )
      )
      .limit(6);

    return NextResponse.json({
      spaceId: space.spaceId,
      handle: space.handle,
      displayName: space.displayName,
      bio: space.bio,
      theme: space.theme,
      acceptsMessages: space.acceptsMessages && !space.isPaused,
      publicEncryptionKey: space.publicEncryptionKey,
      publishedAnswers: answers,
      activeDrops,
    });
  } catch (err: unknown) {
    console.error("Failed to query public profile:", err);
    return NextResponse.json({ error: "Failed to load public profile" }, { status: 500 });
  }
}
