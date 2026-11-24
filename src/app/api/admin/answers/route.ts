import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/db";
import { publishedAnswers, publicProfiles } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { logAdminAction } from "@/lib/admin/audit";

export async function GET(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get("filter"); // "all" | "published" | "delisted"

    let query = db
      .select({
        id: publishedAnswers.id,
        spaceId: publishedAnswers.spaceId,
        questionExcerpt: publishedAnswers.questionExcerpt,
        answerText: publishedAnswers.answerText,
        isPublished: publishedAnswers.isPublished,
        publishedAt: publishedAnswers.publishedAt,
        handle: publicProfiles.handle,
        displayName: publicProfiles.displayName,
      })
      .from(publishedAnswers)
      .leftJoin(publicProfiles, eq(publishedAnswers.spaceId, publicProfiles.spaceId));

    const rows = await query.orderBy(desc(publishedAnswers.publishedAt)).limit(100);

    let filtered = rows;
    if (filter === "published") {
      filtered = rows.filter((r) => r.isPublished);
    } else if (filter === "delisted") {
      filtered = rows.filter((r) => !r.isPublished);
    }

    return NextResponse.json({ answers: filtered });
  } catch (error) {
    console.error("Failed to fetch answers:", error);
    return NextResponse.json(
      { error: "Internal server error fetching answers" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const { answerId, isPublished, reason } = body;

    if (!answerId || typeof isPublished !== "boolean") {
      return NextResponse.json(
        { error: "answerId and isPublished are required" },
        { status: 400 }
      );
    }

    await db
      .update(publishedAnswers)
      .set({ isPublished, updatedAt: new Date() })
      .where(eq(publishedAnswers.id, answerId));

    await logAdminAction({
      action: isPublished ? "RESTORE_ANSWER" : "DELIST_ANSWER",
      targetType: "answer",
      targetId: answerId,
      reason: reason || (isPublished ? "Admin restored answer" : "Admin delisted answer"),
    });

    return NextResponse.json({ success: true, message: "Answer visibility updated" });
  } catch (error) {
    console.error("Failed to update answer:", error);
    return NextResponse.json(
      { error: "Internal server error updating answer" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(req.url);
    const answerId = searchParams.get("id");

    if (!answerId) {
      return NextResponse.json({ error: "Answer ID is required" }, { status: 400 });
    }

    await db.delete(publishedAnswers).where(eq(publishedAnswers.id, answerId));

    await logAdminAction({
      action: "DELETE_ANSWER",
      targetType: "answer",
      targetId: answerId,
      reason: "Permanent admin deletion",
    });

    return NextResponse.json({ success: true, message: "Answer permanently deleted" });
  } catch (error) {
    console.error("Failed to delete answer:", error);
    return NextResponse.json(
      { error: "Internal server error deleting answer" },
      { status: 500 }
    );
  }
}
