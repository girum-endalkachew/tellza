import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { spaces, publicProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const createSpaceSchema = z.object({
  spaceId: z.string().min(8).max(64),
  handle: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-z0-9_-]+$/, "Handle must contain only lowercase letters, numbers, hyphens and underscores"),
  displayName: z.string().min(1).max(50),
  publicSigningKey: z.string().length(64), // 32-byte hex
  publicEncryptionKey: z.string().length(64), // 32-byte hex
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createSpaceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid space payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { spaceId, handle, displayName, publicSigningKey, publicEncryptionKey } = parsed.data;

    // Check if handle is already taken
    const existingHandle = await db
      .select({ handle: publicProfiles.handle })
      .from(publicProfiles)
      .where(eq(publicProfiles.handle, handle))
      .limit(1);

    if (existingHandle.length > 0) {
      return NextResponse.json(
        { error: "Public handle is already taken. Please choose another." },
        { status: 409 }
      );
    }

    // Insert space record
    await db.insert(spaces).values({
      id: spaceId,
      publicSigningKey,
      publicEncryptionKey,
    });

    // Insert public profile
    await db.insert(publicProfiles).values({
      spaceId,
      handle,
      displayName,
    });

    return NextResponse.json(
      {
        success: true,
        space: {
          spaceId,
          handle,
          displayName,
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("Failed to register space:", err);
    const anyErr = err as { message?: string; cause?: { message?: string; code?: string } };
    const causeStr = anyErr.cause?.message || anyErr.cause?.code || "";
    const msg = anyErr.message || String(err);
    return NextResponse.json(
      { error: `Registration error: ${msg}${causeStr ? ` [${causeStr}]` : ""}` },
      { status: 500 }
    );
  }
}
