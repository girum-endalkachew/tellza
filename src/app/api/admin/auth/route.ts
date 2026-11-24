import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SECRET,
  generateAdminSessionToken,
  isAuthorizedAdmin,
} from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit";

export async function GET(req: NextRequest) {
  const authorized = isAuthorizedAdmin(req);
  return NextResponse.json({
    authenticated: authorized,
    role: authorized ? "superadmin" : null,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { key } = body;

    if (!key || typeof key !== "string") {
      return NextResponse.json({ error: "Access key is required" }, { status: 400 });
    }

    if (key.trim() !== ADMIN_SECRET) {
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
