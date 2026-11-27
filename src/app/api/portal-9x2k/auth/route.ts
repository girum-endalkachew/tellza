import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  generateAdminSessionToken,
  isAuthorizedAdmin,
  verifyAdminKey,
} from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit";
import { redis } from "@/lib/services/redis";

export async function GET(req: NextRequest) {
  const authorized = isAuthorizedAdmin(req);
  return NextResponse.json({
    authenticated: authorized,
    role: authorized ? "superadmin" : null,
  });
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rateLimitKey = `admin_login_rate:${ip}`;
    const rate = await redis.checkRateLimit(rateLimitKey, 5, 300); // 5 attempts per 5 min

    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many failed attempts. Access locked for ${rate.resetInSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { key } = body;

    if (!key || typeof key !== "string") {
      return NextResponse.json({ error: "Access key is required" }, { status: 400 });
    }

    if (!verifyAdminKey(key)) {
      return NextResponse.json({ error: "Invalid admin credentials" }, { status: 401 });
    }

    const token = generateAdminSessionToken();
    const res = NextResponse.json({
      success: true,
      message: "Admin session authenticated",
    });

    res.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/",
    });

    await logAdminAction({
      action: "ADMIN_LOGIN",
      targetType: "system",
      targetId: "admin-session",
      reason: "Successful admin login",
    });

    return res;
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true, message: "Logged out" });
  res.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });

  await logAdminAction({
    action: "ADMIN_LOGOUT",
    targetType: "system",
    targetId: "admin-session",
    reason: "Admin logged out",
  });

  return res;
}
