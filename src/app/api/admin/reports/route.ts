import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/db";
import { abuseReports, spaces, publishedAnswers } from "@/db/schema";
import { desc, eq, and, sql } from "drizzle-orm";
import { logAdminAction } from "@/lib/admin/audit";

export async function GET(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status"); // "pending" | "resolved" | "dismissed" | null
    const category = searchParams.get("category"); // "harassment" | ...

    const conditions = [];
    if (status && status !== "all") {
      conditions.push(eq(abuseReports.status, status));
    }
    if (category && category !== "all") {
      conditions.push(eq(abuseReports.category, category));
    }

    const reports = await db
      .select()
      .from(abuseReports)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(abuseReports.createdAt))
      .limit(100);

    return NextResponse.json({ reports });
  } catch (error) {
    console.error("Failed to fetch reports:", error);
    return NextResponse.json(
      { error: "Internal server error fetching reports" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const { reportId, status, moderationAction, reason } = body;

    if (!reportId || !status) {
      return NextResponse.json(
        { error: "reportId and status are required" },
        { status: 400 }
      );
    }

    const [report] = await db
      .select()
      .from(abuseReports)
      .where(eq(abuseReports.id, reportId))
      .limit(1);

    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    // Execute linked moderation action if requested
    if (moderationAction === "suspend_space") {
      let spaceToSuspend = report.targetId;
      if (report.targetType === "answer") {
        const [ans] = await db
          .select({ spaceId: publishedAnswers.spaceId })
          .from(publishedAnswers)
          .where(eq(publishedAnswers.id, report.targetId))
          .limit(1);
        if (ans) spaceToSuspend = ans.spaceId;
      }

      await db
        .update(spaces)
        .set({ isSuspended: true, updatedAt: new Date() })
        .where(eq(spaces.id, spaceToSuspend));

      await logAdminAction({
        action: "SUSPEND_SPACE",
        targetType: "space",
        targetId: spaceToSuspend,
        reason: reason || `Suspended via abuse report ${reportId}`,
      });
    } else if (moderationAction === "delist_answer" && report.targetType === "answer") {
      await db
        .update(publishedAnswers)
        .set({ isPublished: false, updatedAt: new Date() })
        .where(eq(publishedAnswers.id, report.targetId));

      await logAdminAction({
        action: "DELIST_ANSWER",
        targetType: "answer",
        targetId: report.targetId,
        reason: reason || `Delisted via abuse report ${reportId}`,
      });
    }

    // Update report status
    await db
      .update(abuseReports)
      .set({ status })
      .where(eq(abuseReports.id, reportId));

    await logAdminAction({
      action: status === "resolved" ? "RESOLVE_REPORT" : "DISMISS_REPORT",
      targetType: "report",
      targetId: reportId,
      reason: reason || `Report status updated to ${status}`,
      metadata: { moderationAction },
    });

    return NextResponse.json({ success: true, message: `Report marked as ${status}` });
  } catch (error) {
    console.error("Failed to update report:", error);
    return NextResponse.json(
      { error: "Internal server error updating report" },
      { status: 500 }
    );
  }
}
