import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/db";
import { spaces, publicProfiles, messages, abuseReports } from "@/db/schema";
import { desc, eq, sql, or, ilike } from "drizzle-orm";
import { logAdminAction } from "@/lib/admin/audit";

export async function GET(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim() || "";
    const filter = searchParams.get("filter"); // "all" | "active" | "suspended" | "paused"

    const baseQuery = db
      .select({
        id: spaces.id,
        publicSigningKey: spaces.publicSigningKey,
        isPaused: spaces.isPaused,
        isSuspended: spaces.isSuspended,
        createdAt: spaces.createdAt,
        handle: publicProfiles.handle,
        displayName: publicProfiles.displayName,
        theme: publicProfiles.theme,
        messageCount: sql<number>`(SELECT count(*)::int FROM messages WHERE messages.space_id = ${spaces.id})`,
        reportCount: sql<number>`(SELECT count(*)::int FROM abuse_reports WHERE abuse_reports.target_id = ${spaces.id} OR abuse_reports.target_id = ${publicProfiles.handle})`,
      })
      .from(spaces)
      .leftJoin(publicProfiles, eq(spaces.id, publicProfiles.spaceId));

    let rows = await baseQuery.orderBy(desc(spaces.createdAt)).limit(100);

    // Apply search and filter in memory if necessary
    if (query) {
      const qLower = query.toLowerCase();
      rows = rows.filter(
        (r) =>
          r.id.toLowerCase().includes(qLower) ||
          r.handle?.toLowerCase().includes(qLower) ||
          r.displayName?.toLowerCase().includes(qLower)
      );
    }

    if (filter === "suspended") {
      rows = rows.filter((r) => r.isSuspended);
    } else if (filter === "paused") {
      rows = rows.filter((r) => r.isPaused && !r.isSuspended);
    } else if (filter === "active") {
      rows = rows.filter((r) => !r.isSuspended && !r.isPaused);
    }

    return NextResponse.json({ spaces: rows });
  } catch (error) {
    console.error("Failed to fetch spaces:", error);
    return NextResponse.json(
      { error: "Internal server error fetching spaces" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const { spaceId, isSuspended, isPaused, reason } = body;

    if (!spaceId) {
      return NextResponse.json({ error: "spaceId is required" }, { status: 400 });
    }

    const updates: Partial<{ isSuspended: boolean; isPaused: boolean; updatedAt: Date }> = {
      updatedAt: new Date(),
    };

    if (typeof isSuspended === "boolean") {
      updates.isSuspended = isSuspended;
    }
    if (typeof isPaused === "boolean") {
      updates.isPaused = isPaused;
    }

    await db.update(spaces).set(updates).where(eq(spaces.id, spaceId));

    if (typeof isSuspended === "boolean") {
      await logAdminAction({
        action: isSuspended ? "SUSPEND_SPACE" : "UNSUSPEND_SPACE",
        targetType: "space",
        targetId: spaceId,
        reason: reason || (isSuspended ? "Admin suspended space" : "Admin restored space"),
      });
    }

    if (typeof isPaused === "boolean") {
      await logAdminAction({
        action: isPaused ? "PAUSE_SPACE" : "UNPAUSE_SPACE",
        targetType: "space",
        targetId: spaceId,
        reason: reason || (isPaused ? "Admin paused space" : "Admin unpaused space"),
      });
    }

    return NextResponse.json({ success: true, message: "Space status updated" });
  } catch (error) {
    console.error("Failed to update space:", error);
    return NextResponse.json(
      { error: "Internal server error updating space" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(req.url);
    const all = searchParams.get("all") === "true";
    const spaceId = searchParams.get("spaceId");

    if (all) {
      // Wipe all user spaces and related records
      await db.delete(messages);
      await db.delete(publicProfiles);
      await db.delete(spaces);

      await logAdminAction({
        action: "SUSPEND_SPACE",
        targetType: "system",
        targetId: "all_spaces",
        reason: "Admin wiped all user spaces and messages",
      });

      return NextResponse.json({
        success: true,
        message: "All spaces and user accounts deleted successfully from Supabase",
      });
    }

    if (!spaceId) {
      return NextResponse.json(
        { error: "spaceId is required or pass ?all=true" },
        { status: 400 }
      );
    }

    await db.delete(spaces).where(eq(spaces.id, spaceId));

    await logAdminAction({
      action: "SUSPEND_SPACE",
      targetType: "space",
      targetId: spaceId,
      reason: "Admin deleted space permanently",
    });

    return NextResponse.json({
      success: true,
      message: `Space ${spaceId} deleted permanently`,
    });
  } catch (error) {
    console.error("Failed to delete spaces:", error);
    return NextResponse.json(
      { error: "Internal server error deleting spaces" },
      { status: 500 }
    );
  }
}
