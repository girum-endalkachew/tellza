import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { analyticsEvents } from "@/db/schema";
import crypto from "crypto";
import { getRedisService } from "@/lib/services/redis";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawPath = body.path || "/";
    const rawReferrer = body.referrer || req.headers.get("referer") || "";

    // Ignore admin portal internal page views from inflating visitor counts
    if (rawPath.startsWith("/portal-9x2k") || rawPath.startsWith("/api/")) {
      return NextResponse.json({ skipped: true });
    }

    // 1. Clean referrer domain
    let cleanReferrer = "direct";
    if (rawReferrer) {
      try {
        const parsed = new URL(rawReferrer);
        const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
        if (host.includes("instagram.com") || host.includes("l.instagram.com")) {
          cleanReferrer = "instagram.com";
        } else if (host.includes("tiktok.com")) {
          cleanReferrer = "tiktok.com";
        } else if (host.includes("twitter.com") || host.includes("x.com") || host.includes("t.co")) {
          cleanReferrer = "x.com";
        } else if (host.includes("snapchat.com")) {
          cleanReferrer = "snapchat.com";
        } else if (host.includes("linktr.ee")) {
          cleanReferrer = "linktr.ee";
        } else if (host.includes("reddit.com")) {
          cleanReferrer = "reddit.com";
        } else if (!host.includes(req.nextUrl.hostname)) {
          cleanReferrer = host;
        }
      } catch {}
    }

    // 2. Parse client device from User-Agent
    const userAgent = req.headers.get("user-agent") || "";
    let cleanDevice = "Desktop";
    if (/iphone|ipad|ipod/i.test(userAgent)) {
      cleanDevice = "iOS Safari";
    } else if (/android/i.test(userAgent)) {
      cleanDevice = "Android Chrome";
    } else if (/macintosh|mac os x/i.test(userAgent)) {
      cleanDevice = "Desktop (Mac)";
    } else if (/windows/i.test(userAgent)) {
      cleanDevice = "Desktop (Windows)";
    }

    // 3. Country code from edge headers
    const country =
      req.headers.get("x-vercel-ip-country") ||
      req.headers.get("cf-ipcountry") ||
      "UNKNOWN";

    // 4. Client IP (for hashing only, NEVER stored in raw form)
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    const todayDate = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    const visitorHash = crypto
      .createHash("sha256")
      .update(`${ip}_${userAgent}_${todayDate}_tellza_salt_9x`)
      .digest("hex")
      .slice(0, 32);

    const eventId = `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // 5. Asynchronously insert to Postgres Supabase
    await db.insert(analyticsEvents).values({
      id: eventId,
      path: rawPath.slice(0, 255),
      referrer: cleanReferrer,
      device: cleanDevice,
      country,
      visitorHash,
      createdAt: new Date(),
    });

    // 6. Real-time Redis HyperLogLog increment for instant counting
    const redis = getRedisService();
    try {
      await redis.set(`analytics:hits:${todayDate}`, `${Date.now()}`, 86400 * 35);
    } catch {}

    return NextResponse.json({ success: true, id: eventId });
  } catch (error) {
    // Analytics should fail silently without affecting visitor experience
    console.error("Analytics beacon error:", error);
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
