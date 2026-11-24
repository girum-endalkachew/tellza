import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { drops, pulseOptions, spaces, publicProfiles } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { redis } from "@/lib/services/redis";
import { verifyCanonicalRequest } from "@/lib/crypto/keys";
import { getRandomBytes, bytesToHex } from "@/lib/crypto/utils";
import { z } from "zod";

const createDropSchema = z.object({
  spaceId: z.string().min(8),
  signature: z.string().length(128), // Ed25519 signature
  payload: z.object({
    spaceId: z.string().min(8).optional(),
    action: z.literal("CREATE_DROP"),
    nonce: z.string().min(16),
    timestamp: z.number(),
    details: z.object({
      format: z.enum(["ama", "feedback", "impressions", "suggestions", "pulse"]),
      title: z.string().min(2).max(180),
      prompt: z.string().max(2000).default("").optional().nullable(),
      slug: z.string().max(64).optional().nullable(),
      durationHours: z.number().int().min(1).max(720).nullable().optional(), // 1 hr to 30 days
      responseCap: z.number().int().min(1).max(10000).nullable().optional(),
      categories: z.array(z.string().max(50)).max(10).optional(),
      pulseOptions: z.array(z.string().min(1).max(120)).min(2).max(8).optional(),
      settings: z.record(z.string(), z.any()).optional(),
    }),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = createDropSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid drop creation payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { spaceId, signature, payload } = parsed.data;
    const { format, title, prompt, slug: customSlug, durationHours, responseCap, categories, pulseOptions: optionsList, settings } = payload.details;

    // 1. Freshness check: within 2 minutes
    if (Math.abs(Date.now() - payload.timestamp) > 120000) {
      return NextResponse.json({ error: "Request expired" }, { status: 401 });
    }

    // 2. Single-use challenge consumption
    const challengeValid = await redis.consumeChallenge(payload.nonce, spaceId);
    if (!challengeValid) {
      return NextResponse.json({ error: "Invalid or replayed challenge nonce" }, { status: 401 });
    }

    // 3. Verify space ownership
    const spaceRecord = await db
      .select({
        publicSigningKey: spaces.publicSigningKey,
        isSuspended: spaces.isSuspended,
      })
      .from(spaces)
      .where(eq(spaces.id, spaceId))
      .limit(1);

    if (spaceRecord.length === 0) {
      return NextResponse.json({ error: "Space not found" }, { status: 404 });
    }

    if (spaceRecord[0].isSuspended) {
      return NextResponse.json({ error: "Space suspended" }, { status: 403 });
    }

    const canonicalPayload = {
      action: payload.action,
      details: payload.details || {},
      nonce: payload.nonce,
      spaceId,
      timestamp: payload.timestamp,
    };

    const isSignatureValid =
      verifyCanonicalRequest(spaceRecord[0].publicSigningKey, canonicalPayload, signature) ||
      verifyCanonicalRequest(spaceRecord[0].publicSigningKey, rawBody.payload, signature);

    if (!isSignatureValid) {
      return NextResponse.json({ error: "Signature verification failed" }, { status: 401 });
    }

    // 4. Fetch space handle to generate unique drop slug
    const profileRecord = await db
      .select({ handle: publicProfiles.handle })
      .from(publicProfiles)
      .where(eq(publicProfiles.spaceId, spaceId))
      .limit(1);

    const handle = profileRecord[0]?.handle || "drop";

    // Generate clean unique slug
    let finalSlug: string;
    if (customSlug) {
      const cleanCustom = customSlug.toLowerCase().replace(/[^a-z0-9_-]/g, "");
      finalSlug = `${cleanCustom}-${bytesToHex(getRandomBytes(3))}`;
    } else {
      const titleSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 30)
        .replace(/^-+|-+$/g, "");
      finalSlug = `${titleSlug || format}-${bytesToHex(getRandomBytes(4))}`;
    }

    // Calculate expiry timestamp
    let expiresAt: Date | null = null;
    if (durationHours && durationHours > 0) {
      expiresAt = new Date(Date.now() + durationHours * 3600 * 1000);
    }

    const dropId = `drp_${bytesToHex(getRandomBytes(12))}`;

    // 5. Insert Drop record
    await db.insert(drops).values({
      id: dropId,
      spaceId,
      slug: finalSlug,
      format,
      title,
      prompt: prompt || "",
      status: "live",
      durationHours: durationHours || null,
      expiresAt,
      responseCap: responseCap || null,
      responseCount: 0,
      categories: JSON.stringify(categories || []),
      settings: JSON.stringify(settings || {}),
    });

    // 6. If Pulse format, insert pulse options
    if (format === "pulse" && optionsList && optionsList.length >= 2) {
      const optionRows = optionsList.map((label, idx) => ({
        id: `opt_${bytesToHex(getRandomBytes(10))}`,
        dropId,
        label,
        order: idx,
        voteCount: 0,
      }));
      await db.insert(pulseOptions).values(optionRows);
    }

    return NextResponse.json({
      success: true,
      drop: {
        id: dropId,
        slug: finalSlug,
        format,
        title,
        prompt,
        status: "live",
        expiresAt: expiresAt ? expiresAt.toISOString() : null,
        responseCap: responseCap || null,
        responseCount: 0,
        shareUrl: `/u/${handle}/drops/${finalSlug}`,
      },
    });
  } catch (err: unknown) {
    console.error("Drop creation error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create Drop" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const spaceId = searchParams.get("spaceId");

    if (!spaceId) {
      return NextResponse.json({ error: "spaceId is required" }, { status: 400 });
    }

    const spaceDrops = await db
      .select()
      .from(drops)
      .where(eq(drops.spaceId, spaceId))
      .orderBy(desc(drops.createdAt));

    // For pulse drops, attach option summaries
    const enriched = await Promise.all(
      spaceDrops.map(async (drop) => {
        // Auto-check expiry
        let effectiveStatus = drop.status;
        if (drop.status === "live" && drop.expiresAt && new Date(drop.expiresAt) < new Date()) {
          effectiveStatus = "closed";
        }
        if (drop.status === "live" && drop.responseCap && drop.responseCount >= drop.responseCap) {
          effectiveStatus = "closed";
        }

        let pulseOpts = undefined;
        if (drop.format === "pulse") {
          pulseOpts = await db
            .select()
            .from(pulseOptions)
            .where(eq(pulseOptions.dropId, drop.id))
            .orderBy(pulseOptions.order);
        }

        return {
          ...drop,
          status: effectiveStatus,
          pulseOptions: pulseOpts,
        };
      })
    );

    return NextResponse.json({ drops: enriched });
  } catch (err: unknown) {
    console.error("Failed to list drops:", err);
    return NextResponse.json({ error: "Failed to list drops" }, { status: 500 });
  }
}
