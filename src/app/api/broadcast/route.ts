import { NextResponse } from "next/server";
import { getBroadcastAnnouncement } from "@/lib/admin/system-controls";

export async function GET() {
  try {
    const broadcast = await getBroadcastAnnouncement();
    if (!broadcast.isActive) {
      return NextResponse.json({ active: false });
    }

    return NextResponse.json({
      active: true,
      broadcast: {
        id: broadcast.id,
        title: broadcast.title,
        message: broadcast.message,
        type: broadcast.type,
        actionLabel: broadcast.actionLabel,
        actionUrl: broadcast.actionUrl,
      },
    });
  } catch (error) {
    return NextResponse.json({ active: false }, { status: 200 });
  }
}
