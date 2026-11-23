import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { publishedAnswers, publicProfiles } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ answerId: string }> }
) {
  try {
    const { answerId } = await params;

    const data = await db
      .select({
        id: publishedAnswers.id,
        questionExcerpt: publishedAnswers.questionExcerpt,
        answerText: publishedAnswers.answerText,
        publishedAt: publishedAnswers.publishedAt,
        spaceId: publishedAnswers.spaceId,
        handle: publicProfiles.handle,
        displayName: publicProfiles.displayName,
      })
      .from(publishedAnswers)
      .innerJoin(publicProfiles, eq(publishedAnswers.spaceId, publicProfiles.spaceId))
      .where(and(eq(publishedAnswers.id, answerId), eq(publishedAnswers.isPublished, true)))
      .limit(1);

    if (data.length === 0) {
      return NextResponse.json({ error: "Published answer not found" }, { status: 404 });
    }

    return NextResponse.json(data[0]);
  } catch (err: unknown) {
    console.error("Fetch published answer error:", err);
    return NextResponse.json({ error: "Failed to load answer" }, { status: 500 });
  }
}
