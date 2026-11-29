import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/db";
import { spaces, publicProfiles, adminAuditLogs } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { getRedisService } from "@/lib/services/redis";
import { logAdminAction } from "@/lib/admin/audit";

export interface CreatorBadgeRecord {
  handle: string;
  spaceId: string;
  badgeType: "verified" | "staff" | "og" | "top_creator";
  reason: string;
  grantedAt: string;
  grantedBy: string;
}

const BADGES_CACHE_KEY = "system:creator_badges";

export async function GET(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim().toLowerCase() || "";

    // 1. Fetch all registered spaces & handles
    const allSpaces = await db
      .select({
        spaceId: spaces.id,
        handle: publicProfiles.handle,
        displayName: publicProfiles.displayName,
        createdAt: spaces.createdAt,
      })
      .from(spaces)
      .leftJoin(publicProfiles, eq(spaces.id, publicProfiles.spaceId))
      .orderBy(desc(spaces.createdAt))
      .limit(100);

    // 2. Fetch badges map from Redis
    const redis = getRedisService();
    let badgesMap: Record<string, CreatorBadgeRecord> = {};
    try {
      const cached = await redis.get(BADGES_CACHE_KEY);
      if (cached) {
        badgesMap = JSON.parse(cached);
      }
    } catch {}

    // 3. Fallback: query audit logs for badges if redis map is empty
    if (Object.keys(badgesMap).length === 0) {
      const logs = await db
        .select()
        .from(adminAuditLogs)
        .where(eq(adminAuditLogs.targetType, "creator_badge"))
        .orderBy(desc(adminAuditLogs.createdAt))
        .limit(100);

      for (const log of logs) {
        if (log.action === "GRANT_BADGE" && log.metadata) {
          try {
            const parsed = JSON.parse(log.metadata) as CreatorBadgeRecord;
            if (parsed.handle && !badgesMap[parsed.handle.toLowerCase()]) {
              badgesMap[parsed.handle.toLowerCase()] = parsed;
            }
          } catch {}
        } else if (log.action === "REVOKE_BADGE") {
          delete badgesMap[log.targetId.toLowerCase()];
        }
      }
    }

    // Merge space records with badge info
    const creators = allSpaces.map((s) => {
      const handleKey = s.handle?.toLowerCase() || "";
      const badge = handleKey ? badgesMap[handleKey] : null;
      return {
        spaceId: s.spaceId,
        handle: s.handle,
        displayName: s.displayName,
        createdAt: s.createdAt,
        badge: badge
          ? {
              badgeType: badge.badgeType,
              reason: badge.reason,
              grantedAt: badge.grantedAt,
              grantedBy: badge.grantedBy,
            }
          : null,
      };
    });

    let filtered = creators;
    if (query) {
      filtered = filtered.filter(
        (c) =>
          c.handle?.toLowerCase().includes(query) ||
          c.displayName?.toLowerCase().includes(query) ||
          c.spaceId.toLowerCase().includes(query)
      );
    }

    const verifiedList = creators.filter((c) => c.badge !== null);
    const summary = {
      totalCreators: creators.length,
      verifiedCount: verifiedList.filter((c) => c.badge?.badgeType === "verified").length,
      staffCount: verifiedList.filter((c) => c.badge?.badgeType === "staff").length,
      ogCount: verifiedList.filter((c) => c.badge?.badgeType === "og").length,
      topCreatorCount: verifiedList.filter((c) => c.badge?.badgeType === "top_creator").length,
    };

    return NextResponse.json({
      summary,
      creators: filtered,
    });
  } catch (error) {
    console.error("Failed to fetch verifications:", error);
    return NextResponse.json(
      { error: "Internal server error fetching verifications" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const { handle, spaceId, badgeType, reason } = body;

    if (!handle || !badgeType) {
      return NextResponse.json(
        { error: "handle and badgeType are required" },
        { status: 400 }
      );
    }

    const record: CreatorBadgeRecord = {
      handle,
      spaceId: spaceId || "",
      badgeType,
      reason: reason || "Admin verified creator",
      grantedAt: new Date().toISOString(),
      grantedBy: "admin",
    };

    const redis = getRedisService();
    let badgesMap: Record<string, CreatorBadgeRecord> = {};
    try {
      const cached = await redis.get(BADGES_CACHE_KEY);
      if (cached) badgesMap = JSON.parse(cached);
    } catch {}

    badgesMap[handle.toLowerCase()] = record;
    try {
      await redis.set(BADGES_CACHE_KEY, JSON.stringify(badgesMap));
    } catch {}

    await logAdminAction({
      action: "GRANT_BADGE",
      targetType: "creator_badge",
      targetId: handle,
      reason: record.reason,
      metadata: record as unknown as Record<string, unknown>,
    });

    return NextResponse.json({ success: true, badge: record });
  } catch (error) {
    console.error("Failed to grant badge:", error);
    return NextResponse.json(
      { error: "Internal server error granting badge" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(req.url);
    const handle = searchParams.get("handle");

    if (!handle) {
      return NextResponse.json({ error: "handle is required" }, { status: 400 });
    }

    const redis = getRedisService();
    let badgesMap: Record<string, CreatorBadgeRecord> = {};
    try {
      const cached = await redis.get(BADGES_CACHE_KEY);
      if (cached) badgesMap = JSON.parse(cached);
    } catch {}

    delete badgesMap[handle.toLowerCase()];
    try {
      await redis.set(BADGES_CACHE_KEY, JSON.stringify(badgesMap));
    } catch {}

    await logAdminAction({
      action: "REVOKE_BADGE",
      targetType: "creator_badge",
      targetId: handle,
      reason: "Admin revoked badge",
    });

    return NextResponse.json({ success: true, handle });
  } catch (error) {
    console.error("Failed to revoke badge:", error);
    return NextResponse.json(
      { error: "Internal server error revoking badge" },
      { status: 500 }
    );
  }
}
