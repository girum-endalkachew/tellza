import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { abuseReports } from "@/db/schema";
import { z } from "zod";
import crypto from "crypto";

const reportSchema = z.object({
  targetType: z.enum(["space", "message", "answer", "drop"]),
  targetId: z.string().min(3).max(128),
  category: z.enum(["harassment", "threats", "spam", "impersonation", "other"]),
  reason: z.string().min(5).max(1000),
  decryptedEvidence: z.string().max(4000).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = reportSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid abuse report payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { targetType, targetId, category, reason, decryptedEvidence } = parsed.data;

    const reportId = `rep_${crypto.randomBytes(12).toString("hex")}`;

    await db.insert(abuseReports).values({
      id: reportId,
      targetType,
      targetId,
      category,
      reason,
      decryptedEvidence: decryptedEvidence || null,
      status: "pending",
    });

    return NextResponse.json(
      {
        success: true,
        reportId,
        message: "Abuse report received. Our trust and safety team will review it.",
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("Failed to submit abuse report:", err);
    return NextResponse.json(
      { error: "Internal server error submitting abuse report." },
      { status: 500 }
    );
  }
}
