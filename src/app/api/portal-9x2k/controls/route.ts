import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import {
  getSystemControls,
  updateSystemControls,
  getBroadcastAnnouncement,
  updateBroadcastAnnouncement,
} from "@/lib/admin/system-controls";

export async function GET(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const [controls, broadcast] = await Promise.all([
      getSystemControls(),
      getBroadcastAnnouncement(),
    ]);

    return NextResponse.json({
      controls,
      broadcast,
    });
  } catch (error) {
    console.error("Failed to fetch system controls:", error);
    return NextResponse.json(
      { error: "Internal server error fetching controls" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const { action, controls, broadcast, reason } = body;

    if (action === "update_controls" && controls) {
      const updated = await updateSystemControls(controls, reason);
      return NextResponse.json({ success: true, controls: updated });
    }

    if (action === "update_broadcast" && broadcast) {
      const updated = await updateBroadcastAnnouncement(broadcast);
      return NextResponse.json({ success: true, broadcast: updated });
    }

    return NextResponse.json(
      { error: "Invalid action or payload" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Failed to update system controls:", error);
    return NextResponse.json(
      { error: "Internal server error updating controls" },
      { status: 500 }
    );
  }
}
