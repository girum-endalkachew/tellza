import { db } from "@/db";
import { adminAuditLogs } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getRedisService } from "@/lib/services/redis";

export interface SystemControlsState {
  lockdownRegistration: boolean;
  pauseMessageIngestion: boolean;
  maintenanceMode: boolean;
  updatedAt: string;
}

export interface BroadcastAnnouncement {
  id: string;
  isActive: boolean;
  title: string;
  message: string;
  type: "info" | "warning" | "celebration" | "maintenance";
  actionLabel?: string;
  actionUrl?: string;
  createdAt: string;
  updatedAt: string;
}

const DEFAULT_CONTROLS: SystemControlsState = {
  lockdownRegistration: false,
  pauseMessageIngestion: false,
  maintenanceMode: false,
  updatedAt: new Date().toISOString(),
};

const DEFAULT_BROADCAST: BroadcastAnnouncement = {
  id: "bc_default",
  isActive: false,
  title: "Welcome to Tellza",
  message: "End-to-end zero-knowledge anonymous messaging is live.",
  type: "info",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const CONTROLS_CACHE_KEY = "system:controls";
const BROADCAST_CACHE_KEY = "system:broadcast";

export async function getSystemControls(): Promise<SystemControlsState> {
  const redis = getRedisService();
  try {
    const cached = await redis.get(CONTROLS_CACHE_KEY);
    if (cached) {
      return JSON.parse(cached) as SystemControlsState;
    }
  } catch {
    // fallback to db
  }

  try {
    const [latest] = await db
      .select()
      .from(adminAuditLogs)
      .where(eq(adminAuditLogs.targetId, "system_controls"))
      .orderBy(desc(adminAuditLogs.createdAt))
      .limit(1);

    if (latest?.metadata) {
      const parsed = JSON.parse(latest.metadata) as SystemControlsState;
      try {
        await redis.set(CONTROLS_CACHE_KEY, JSON.stringify(parsed), 300);
      } catch {}
      return parsed;
    }
  } catch (err) {
    console.error("Failed to fetch system controls from db:", err);
  }

  return DEFAULT_CONTROLS;
}

export async function updateSystemControls(
  partial: Partial<SystemControlsState>,
  reason?: string
): Promise<SystemControlsState> {
  const current = await getSystemControls();
  const next: SystemControlsState = {
    ...current,
    ...partial,
    updatedAt: new Date().toISOString(),
  };

  const redis = getRedisService();
  try {
    await redis.set(CONTROLS_CACHE_KEY, JSON.stringify(next));
  } catch {}

  try {
    await db.insert(adminAuditLogs).values({
      id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      action: "UPDATE_SYSTEM_CONTROLS",
      actor: "admin",
      targetType: "system",
      targetId: "system_controls",
      reason: reason || "Admin updated system kill-switches",
      metadata: JSON.stringify(next),
    });
  } catch (err) {
    console.error("Failed to persist system controls audit log:", err);
  }

  return next;
}

export async function getBroadcastAnnouncement(): Promise<BroadcastAnnouncement> {
  const redis = getRedisService();
  try {
    const cached = await redis.get(BROADCAST_CACHE_KEY);
    if (cached) {
      return JSON.parse(cached) as BroadcastAnnouncement;
    }
  } catch {
    // fallback to db
  }

  try {
    const [latest] = await db
      .select()
      .from(adminAuditLogs)
      .where(eq(adminAuditLogs.targetId, "broadcast_announcement"))
      .orderBy(desc(adminAuditLogs.createdAt))
      .limit(1);

    if (latest?.metadata) {
      const parsed = JSON.parse(latest.metadata) as BroadcastAnnouncement;
      try {
        await redis.set(BROADCAST_CACHE_KEY, JSON.stringify(parsed), 300);
      } catch {}
      return parsed;
    }
  } catch (err) {
    console.error("Failed to fetch broadcast from db:", err);
  }

  return DEFAULT_BROADCAST;
}

export async function updateBroadcastAnnouncement(
  announcement: Partial<BroadcastAnnouncement>
): Promise<BroadcastAnnouncement> {
  const current = await getBroadcastAnnouncement();
  const next: BroadcastAnnouncement = {
    ...current,
    ...announcement,
    id: announcement.id || current.id || `bc_${Date.now()}`,
    updatedAt: new Date().toISOString(),
  };

  const redis = getRedisService();
  try {
    await redis.set(BROADCAST_CACHE_KEY, JSON.stringify(next));
  } catch {}

  try {
    await db.insert(adminAuditLogs).values({
      id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      action: next.isActive ? "ACTIVATE_BROADCAST" : "DEACTIVATE_BROADCAST",
      actor: "admin",
      targetType: "system",
      targetId: "broadcast_announcement",
      reason: `Broadcast: ${next.title}`,
      metadata: JSON.stringify(next),
    });
  } catch (err) {
    console.error("Failed to persist broadcast audit log:", err);
  }

  return next;
}
