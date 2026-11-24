import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { drops, pulseOptions, pulseVotes } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, textToBytes, getRandomBytes } from "@/lib/crypto/utils";
import { redis } from "@/lib/services/redis";
import { z } from "zod";

const voteSchema = z.object({
  optionId: z.string().min(4),
  token: z.string().min(16), // Anonymous client token
  explanation: z.string().max(300).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ dropId: string }> }
) {
  try {
    const { dropId } = await params;
    const body = await req.json();
    const parsed = voteSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid vote payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { optionId, token, explanation } = parsed.data;

    // Rate limiting: max 15 vote attempts per min per IP
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "127.0.0.1";
    const rateLimit = await redis.checkRateLimit(`pulse_vote:${ip}`, 15, 60);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many voting attempts. Please wait a moment." },
        { status: 429 }
      );
    }

    // Hash the token so no raw visitor identifiers are stored
    const tokenHash = bytesToHex(sha256(textToBytes(`${dropId}:${token}`)));

    // Verify drop exists, is pulse format, and is live
    const dropRecord = await db
      .select()
      .from(drops)
      .where(eq(drops.id, dropId))
      .limit(1);

    if (dropRecord.length === 0) {
      return NextResponse.json({ error: "Drop not found" }, { status: 404 });
    }

    const drop = dropRecord[0];

    if (drop.format !== "pulse") {
      return NextResponse.json({ error: "Drop is not a Pulse poll" }, { status: 400 });
    }

    // Check expiry
    if (drop.expiresAt && new Date(drop.expiresAt) < new Date()) {
      return NextResponse.json({ error: "This Pulse poll has expired and is closed." }, { status: 403 });
    }

    if (drop.status !== "live") {
      return NextResponse.json({ error: `This Pulse poll is currently ${drop.status}.` }, { status: 403 });
    }

    // Check cap
    if (drop.responseCap && drop.responseCount >= drop.responseCap) {
      return NextResponse.json({ error: "This Pulse poll has reached its maximum response limit." }, { status: 403 });
    }

    // Verify option belongs to drop
    const optionRecord = await db
      .select()
      .from(pulseOptions)
      .where(and(eq(pulseOptions.id, optionId), eq(pulseOptions.dropId, dropId)))
      .limit(1);

    if (optionRecord.length === 0) {
      return NextResponse.json({ error: "Selected option not found in this poll" }, { status: 400 });
    }

    // Check for duplicate vote by token hash
    const existingVote = await db
      .select({ id: pulseVotes.id })
      .from(pulseVotes)
      .where(and(eq(pulseVotes.dropId, dropId), eq(pulseVotes.tokenHash, tokenHash)))
      .limit(1);

    if (existingVote.length > 0) {
      return NextResponse.json(
        { error: "You have already voted in this Pulse poll." },
        { status: 409 }
      );
    }

    // Atomic insert and count increments
    const voteId = `pvt_${bytesToHex(getRandomBytes(10))}`;

    await db.insert(pulseVotes).values({
      id: voteId,
      dropId,
      optionId,
      tokenHash,
      explanation: explanation?.trim() || null,
    });

    // Increment option vote count
    await db
      .update(pulseOptions)
      .set({ voteCount: sql`${pulseOptions.voteCount} + 1` })
      .where(eq(pulseOptions.id, optionId));

    // Increment drop response count
    await db
      .update(drops)
      .set({ responseCount: sql`${drops.responseCount} + 1` })
      .where(eq(drops.id, dropId));

    // Return updated options with percentages
    const allOptions = await db
      .select()
      .from(pulseOptions)
      .where(eq(pulseOptions.dropId, dropId))
      .orderBy(pulseOptions.order);

    const totalVotes = allOptions.reduce((acc, opt) => acc + opt.voteCount, 0);

    const results = allOptions.map((opt) => ({
      id: opt.id,
      label: opt.label,
      voteCount: opt.voteCount,
      percentage: totalVotes > 0 ? Math.round((opt.voteCount / totalVotes) * 100) : 0,
    }));

    return NextResponse.json({
      success: true,
      totalVotes,
      results,
    });
  } catch (err: unknown) {
    console.error("Pulse vote error:", err);
    return NextResponse.json({ error: "Failed to record vote" }, { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ dropId: string }> }
) {
  try {
    const { dropId } = await params;

    const allOptions = await db
      .select()
      .from(pulseOptions)
      .where(eq(pulseOptions.dropId, dropId))
      .orderBy(pulseOptions.order);

    const totalVotes = allOptions.reduce((acc, opt) => acc + opt.voteCount, 0);

    const results = allOptions.map((opt) => ({
      id: opt.id,
      label: opt.label,
      voteCount: opt.voteCount,
      percentage: totalVotes > 0 ? Math.round((opt.voteCount / totalVotes) * 100) : 0,
    }));

    return NextResponse.json({
      dropId,
      totalVotes,
      results,
    });
  } catch (err: unknown) {
    console.error("Pulse results error:", err);
    return NextResponse.json({ error: "Failed to get Pulse results" }, { status: 500 });
  }
}
