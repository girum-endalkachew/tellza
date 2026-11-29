import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/db";
import { drops, spaces, publicProfiles } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { logAdminAction } from "@/lib/admin/audit";

export async function GET(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim().toLowerCase() || "";
    const statusFilter = searchParams.get("status"); // "all" | "live" | "paused" | "closed"
    const formatFilter = searchParams.get("format"); // "ama" | "pulse" | etc.

    const rows = await db
      .select({
        id: drops.id,
        spaceId: drops.spaceId,
        slug: drops.slug,
        format: drops.format,
        title: drops.title,
        prompt: drops.prompt,
        status: drops.status,
        durationHours: drops.durationHours,
        expiresAt: drops.expiresAt,
        responseCap: drops.responseCap,
        responseCount: drops.responseCount,
        closedAt: drops.closedAt,
        createdAt: drops.createdAt,
        creatorHandle: publicProfiles.handle,
        creatorDisplayName: publicProfiles.displayName,
      })
      .from(drops)
      .leftJoin(spaces, eq(drops.spaceId, spaces.id))
      .leftJoin(publicProfiles, eq(spaces.id, publicProfiles.spaceId))
      .orderBy(desc(drops.createdAt))
      .limit(100);

    let filtered = rows;

    if (query) {
      filtered = filtered.filter(
        (d) =>
          d.title.toLowerCase().includes(query) ||
          d.slug.toLowerCase().includes(query) ||
          d.creatorHandle?.toLowerCase().includes(query) ||
          d.creatorDisplayName?.toLowerCase().includes(query)
      );
    }

    if (statusFilter && statusFilter !== "all") {
      filtered = filtered.filter((d) => d.status === statusFilter);
    }

    if (formatFilter && formatFilter !== "all") {
      filtered = filtered.filter((d) => d.format === formatFilter);
    }

    const totalDrops = rows.length;
    const liveDrops = rows.filter((d) => d.status === "live").length;
    const pausedDrops = rows.filter((d) => d.status === "paused").length;
    const closedDrops = rows.filter((d) => d.status === "closed").length;
    const totalResponses = rows.reduce((acc, d) => acc + (d.responseCount || 0), 0);

    return NextResponse.json({
      summary: {
        totalDrops,
        liveDrops,
        pausedDrops,
        closedDrops,
        totalResponses,
      },
      drops: filtered,
    });
  } catch (error) {
    console.error("Failed to fetch drops:", error);
    return NextResponse.json(
      { error: "Internal server error fetching drops" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const { dropId, status, reason } = body;

    if (!dropId || !status) {
      return NextResponse.json({ error: "dropId and status are required" }, { status: 400 });
    }

    const updates: { status: string; closedAt?: Date | null; updatedAt: Date } = {
      status,
      updatedAt: new Date(),
    };

    if (status === "closed") {
      updates.closedAt = new Date();
    } else if (status === "live") {
      updates.closedAt = null;
    }

    await db.update(drops).set(updates).where(eq(drops.id, dropId));

    await logAdminAction({
      action: `DROP_${status.toUpperCase()}`,
      targetType: "drop",
      targetId: dropId,
      reason: reason || `Admin updated drop status to ${status}`,
    });

    return NextResponse.json({ success: true, dropId, status });
  } catch (error) {
    console.error("Failed to update drop:", error);
    return NextResponse.json(
      { error: "Internal server error updating drop" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(req.url);
    const dropId = searchParams.get("id");
    const reason = searchParams.get("reason") || "Admin removed drop";

    if (!dropId) {
      return NextResponse.json({ error: "dropId is required" }, { status: 400 });
    }

    await db.delete(drops).where(eq(drops.id, dropId));

    await logAdminAction({
      action: "DELETE_DROP",
      targetType: "drop",
      targetId: dropId,
      reason,
    });

    return NextResponse.json({ success: true, dropId });
  } catch (error) {
    console.error("Failed to delete drop:", error);
    return NextResponse.json(
      { error: "Internal server error deleting drop" },
      { status: 500 }
    );
  }
}
