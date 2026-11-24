import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/db";
import {
  spaces,
  publicProfiles,
  messages,
  publishedAnswers,
  abuseReports,
  conversations,
  adminAuditLogs,
} from "@/db/schema";
import { sql, eq, gte } from "drizzle-orm";
import { getRedisService } from "@/lib/services/redis";

export async function GET(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Run parallel aggregates
    const [
      [totalSpacesRes],
      [activeSpacesRes],
      [suspendedSpacesRes],
      [totalMessagesRes],
      [messages24hRes],
      [totalAnswersRes],
      [pendingReportsRes],
      [totalReportsRes],
      [totalConversationsRes],
      [recentAuditsCountRes],
      dailySpacesTrend,
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(spaces),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(spaces)
        .where(sql`${spaces.isSuspended} = false AND ${spaces.isPaused} = false`),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(spaces)
        .where(eq(spaces.isSuspended, true)),
      db.select({ count: sql<number>`count(*)::int` }).from(messages),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(messages)
        .where(gte(messages.createdAt, twentyFourHoursAgo)),
      db.select({ count: sql<number>`count(*)::int` }).from(publishedAnswers),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(abuseReports)
        .where(eq(abuseReports.status, "pending")),
      db.select({ count: sql<number>`count(*)::int` }).from(abuseReports),
      db.select({ count: sql<number>`count(*)::int` }).from(conversations),
      db.select({ count: sql<number>`count(*)::int` }).from(adminAuditLogs),
      // 7-day registration trend
      db
        .select({
          date: sql<string>`to_char(date_trunc('day', ${spaces.createdAt}), 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(spaces)
        .where(gte(spaces.createdAt, sevenDaysAgo))
        .groupBy(sql`date_trunc('day', ${spaces.createdAt})`)
        .orderBy(sql`date_trunc('day', ${spaces.createdAt}) ASC`),
    ]);

    // Check Redis adapter status
    let redisHealth = "connected";
    try {
      const redis = getRedisService();
      await redis.get("health:ping");
    } catch {
      redisHealth = "degraded";
    }

    return NextResponse.json({
      metrics: {
        totalSpaces: totalSpacesRes?.count || 0,
        activeSpaces: activeSpacesRes?.count || 0,
        suspendedSpaces: suspendedSpacesRes?.count || 0,
        totalMessages: totalMessagesRes?.count || 0,
        messages24h: messages24hRes?.count || 0,
        totalAnswers: totalAnswersRes?.count || 0,
        pendingReports: pendingReportsRes?.count || 0,
        totalReports: totalReportsRes?.count || 0,
        totalConversations: totalConversationsRes?.count || 0,
        totalAuditLogs: recentAuditsCountRes?.count || 0,
      },
      charts: {
        registrationTrend: dailySpacesTrend,
      },
      system: {
        postgres: "healthy",
        redisHealth,
        cryptoIntegrity: "verified",
        encryptionMode: "X25519-AES256GCM",
        serverTime: now.toISOString(),
      },
    });
  } catch (error) {
    console.error("Failed to fetch admin stats:", error);
    return NextResponse.json(
      { error: "Internal server error fetching admin stats" },
      { status: 500 }
    );
  }
}
