import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import {
  getBroadcastAnnouncement,
  updateBroadcastAnnouncement,
  type BroadcastAnnouncement,
} from "@/lib/admin/system-controls";
import { db } from "@/db";
import { adminAuditLogs } from "@/db/schema";
import { desc, eq, or } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const active = await getBroadcastAnnouncement();

    // Fetch past broadcast audit history
    const historyLogs = await db
      .select()
      .from(adminAuditLogs)
      .where(
        or(
          eq(adminAuditLogs.targetId, "broadcast_announcement"),
          eq(adminAuditLogs.action, "ACTIVATE_BROADCAST"),
          eq(adminAuditLogs.action, "DEACTIVATE_BROADCAST")
        )
      )
      .orderBy(desc(adminAuditLogs.createdAt))
      .limit(30);

    const history = historyLogs.map((log) => {
      let parsed = null;
      if (log.metadata) {
        try {
          parsed = JSON.parse(log.metadata);
        } catch {}
      }
      return {
        id: log.id,
        action: log.action,
        reason: log.reason,
        createdAt: log.createdAt,
        announcement: parsed,
      };
    });

    return NextResponse.json({
      active,
      history,
    });
  } catch (error) {
    console.error("Failed to fetch broadcasts:", error);
    return NextResponse.json(
      { error: "Internal server error fetching broadcasts" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const { title, message, type, isActive, actionLabel, actionUrl } = body;

    if (!title && isActive) {
      return NextResponse.json({ error: "Title is required for active broadcasts" }, { status: 400 });
    }

    const updated = await updateBroadcastAnnouncement({
      title: title || "Platform Notice",
      message: message || "",
      type: type || "info",
      isActive: Boolean(isActive),
      actionLabel: actionLabel || undefined,
      actionUrl: actionUrl || undefined,
    });

    return NextResponse.json({ success: true, broadcast: updated });
  } catch (error) {
    console.error("Failed to update broadcast:", error);
    return NextResponse.json(
      { error: "Internal server error updating broadcast" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const updated = await updateBroadcastAnnouncement({
      isActive: false,
    });
    return NextResponse.json({ success: true, broadcast: updated });
  } catch (error) {
    console.error("Failed to deactivate broadcast:", error);
    return NextResponse.json(
      { error: "Internal server error deactivating broadcast" },
      { status: 500 }
    );
  }
}
