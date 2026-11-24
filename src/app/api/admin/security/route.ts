import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/db";
import { adminBlockedEntities } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { logAdminAction } from "@/lib/admin/audit";
import crypto from "crypto";

export async function GET(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const blocked = await db
      .select()
      .from(adminBlockedEntities)
      .orderBy(desc(adminBlockedEntities.createdAt))
      .limit(100);

    return NextResponse.json({
      blockedEntities: blocked,
      rules: {
        rateLimitPerMinute: 30,
        powDifficultyLevel: "Standard (Adaptive)",
        challengeTtlSeconds: 120,
        encryptionStandard: "X25519 (Ed25519) + AES-256-GCM",
        ephemeralEnvelopeZeroKnowledge: true,
      },
    });
  } catch (error) {
    console.error("Failed to fetch security rules:", error);
    return NextResponse.json(
      { error: "Internal server error fetching security data" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const { entityType, value, reason } = body;

    if (!entityType || !value) {
      return NextResponse.json(
        { error: "entityType and value are required" },
        { status: 400 }
      );
    }

    const id = `blk_${crypto.randomBytes(8).toString("hex")}`;
    await db.insert(adminBlockedEntities).values({
      id,
      entityType,
      value: value.trim(),
      reason: reason || "Manual admin block",
      createdBy: "admin",
    });

    await logAdminAction({
      action: "BLOCK_ENTITY",
      targetType: "ip",
      targetId: id,
      reason: `Blocked ${entityType}: ${value}`,
      metadata: { entityType, value, reason },
    });

    return NextResponse.json({ success: true, id, message: "Filter rule added" });
  } catch (error) {
    console.error("Failed to add security block:", error);
    return NextResponse.json(
      { error: "Internal server error adding block" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Block ID is required" }, { status: 400 });
    }

    await db.delete(adminBlockedEntities).where(eq(adminBlockedEntities.id, id));

    await logAdminAction({
      action: "UNBLOCK_ENTITY",
      targetType: "ip",
      targetId: id,
      reason: "Admin unblocked entity",
    });

    return NextResponse.json({ success: true, message: "Rule removed" });
  } catch (error) {
    console.error("Failed to delete security block:", error);
    return NextResponse.json(
      { error: "Internal server error removing block" },
      { status: 500 }
    );
  }
}
