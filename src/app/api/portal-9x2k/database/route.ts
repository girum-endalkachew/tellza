import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/db";
import {
  spaces,
  publicProfiles,
  messages,
  publishedAnswers,
  drops,
  pulseVotes,
  conversations,
  abuseReports,
  adminAuditLogs,
  adminBlockedEntities,
  authChallenges,
} from "@/db/schema";
import { sql, lt, and, ne } from "drizzle-orm";
import { logAdminAction } from "@/lib/admin/audit";

export async function GET(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const now = Date.now();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const [
      [spacesCount],
      [messagesCount],
      [answersCount],
      [dropsCount],
      [pulseVotesCount],
      [conversationsCount],
      [reportsCount],
      [auditsCount],
      [blockedCount],
      [challengesCount],
      [expiredChallengesCount],
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(spaces),
      db.select({ count: sql<number>`count(*)::int` }).from(messages),
      db.select({ count: sql<number>`count(*)::int` }).from(publishedAnswers),
      db.select({ count: sql<number>`count(*)::int` }).from(drops),
      db.select({ count: sql<number>`count(*)::int` }).from(pulseVotes),
      db.select({ count: sql<number>`count(*)::int` }).from(conversations),
      db.select({ count: sql<number>`count(*)::int` }).from(abuseReports),
      db.select({ count: sql<number>`count(*)::int` }).from(adminAuditLogs),
      db.select({ count: sql<number>`count(*)::int` }).from(adminBlockedEntities),
      db.select({ count: sql<number>`count(*)::int` }).from(authChallenges),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(authChallenges)
        .where(lt(authChallenges.expiresAt, now)),
    ]);

    const sCount = spacesCount?.count || 0;
    const mCount = messagesCount?.count || 0;
    const aCount = answersCount?.count || 0;
    const dCount = dropsCount?.count || 0;
    const cCount = conversationsCount?.count || 0;
    const rCount = reportsCount?.count || 0;
    const chCount = challengesCount?.count || 0;
    const expChCount = expiredChallengesCount?.count || 0;

    // Approximate storage estimates based on schema byte sizes
    const estBytes =
      sCount * 256 +
      mCount * 1024 + // Encrypted payloads (~1KB each)
      aCount * 512 +
      dCount * 512 +
      cCount * 256 +
      rCount * 512 +
      chCount * 128;

    return NextResponse.json({
      tables: [
        {
          name: "messages",
          label: "Encrypted Messages (Zero-Knowledge)",
          rows: mCount,
          estSizeKb: Math.max(1, Math.round((mCount * 1024) / 1024)),
          type: "Encrypted Envelopes",
        },
        {
          name: "spaces",
          label: "Identity Spaces (Ed25519 Keys)",
          rows: sCount,
          estSizeKb: Math.max(1, Math.round((sCount * 256) / 1024)),
          type: "Cryptographic Keys",
        },
        {
          name: "published_answers",
          label: "Published Social Q&A",
          rows: aCount,
          estSizeKb: Math.max(1, Math.round((aCount * 512) / 1024)),
          type: "Public Plaintext",
        },
        {
          name: "drops",
          label: "Interactive Drops & AMA Sessions",
          rows: dCount,
          estSizeKb: Math.max(1, Math.round((dCount * 512) / 1024)),
          type: "Social Drops",
        },
        {
          name: "conversations",
          label: "Anonymous Sender Reply Sessions",
          rows: cCount,
          estSizeKb: Math.max(1, Math.round((cCount * 256) / 1024)),
          type: "Sender Cryptography",
        },
        {
          name: "auth_challenges",
          label: "Challenge Nonces (Replay Defense)",
          rows: chCount,
          expired: expChCount,
          estSizeKb: Math.max(1, Math.round((chCount * 128) / 1024)),
          type: "Transient Nonces",
        },
        {
          name: "abuse_reports",
          label: "Moderation Queue & Evidence",
          rows: rCount,
          estSizeKb: Math.max(1, Math.round((rCount * 512) / 1024)),
          type: "Safety Audit",
        },
      ],
      summary: {
        totalRows: sCount + mCount + aCount + dCount + cCount + rCount + chCount,
        estTotalStorageKb: Math.round(estBytes / 1024),
        expiredNonces: expChCount,
        poolConnection: "Connected (AWS-EU-West Pooler)",
        vacuumRecommended: expChCount > 50,
      },
    });
  } catch (error) {
    console.error("Failed to query database telemetry:", error);
    return NextResponse.json(
      { error: "Internal server error fetching database telemetry" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const { action } = body;

    const now = Date.now();
    let rowsAffected = 0;

    if (action === "prune_expired_challenges") {
      const res = await db
        .delete(authChallenges)
        .where(lt(authChallenges.expiresAt, now));
      rowsAffected = res.rowCount || 0;

      await logAdminAction({
        action: "PRUNE_EXPIRED_CHALLENGES",
        targetType: "system",
        targetId: "auth_challenges",
        reason: `Pruned ${rowsAffected} expired replay challenges`,
      });

      return NextResponse.json({
        success: true,
        action,
        rowsAffected,
        message: `Successfully pruned ${rowsAffected} expired challenge nonces.`,
      });
    }

    if (action === "prune_old_reports") {
      const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
      const res = await db
        .delete(abuseReports)
        .where(
          and(
            ne(abuseReports.status, "pending"),
            lt(abuseReports.createdAt, thirtyDaysAgo)
          )
        );
      rowsAffected = res.rowCount || 0;

      await logAdminAction({
        action: "PRUNE_RESOLVED_REPORTS",
        targetType: "system",
        targetId: "abuse_reports",
        reason: `Pruned ${rowsAffected} resolved reports older than 30 days`,
      });

      return NextResponse.json({
        success: true,
        action,
        rowsAffected,
        message: `Successfully pruned ${rowsAffected} resolved reports older than 30 days.`,
      });
    }

    if (action === "prune_expired_conversations") {
      const res = await db
        .delete(conversations)
        .where(lt(conversations.expiresAt, new Date()));
      rowsAffected = res.rowCount || 0;

      await logAdminAction({
        action: "PRUNE_EXPIRED_CONVERSATIONS",
        targetType: "system",
        targetId: "conversations",
        reason: `Pruned ${rowsAffected} expired sender reply sessions`,
      });

      return NextResponse.json({
        success: true,
        action,
        rowsAffected,
        message: `Successfully pruned ${rowsAffected} expired sender conversations.`,
      });
    }

    return NextResponse.json(
      { error: "Unknown prune action specified" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Failed to execute database prune:", error);
    return NextResponse.json(
      { error: "Failed to execute database maintenance" },
      { status: 500 }
    );
  }
}
