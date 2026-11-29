import { db } from "@/db";
import { adminAuditLogs } from "@/db/schema";
import crypto from "crypto";

export interface LogAuditParams {
  action:
    | "SUSPEND_SPACE"
    | "UNSUSPEND_SPACE"
    | "PAUSE_SPACE"
    | "UNPAUSE_SPACE"
    | "DELIST_ANSWER"
    | "RESTORE_ANSWER"
    | "DELETE_ANSWER"
    | "RESOLVE_REPORT"
    | "DISMISS_REPORT"
    | "BLOCK_ENTITY"
    | "UNBLOCK_ENTITY"
    | "ADMIN_LOGIN"
    | "ADMIN_LOGOUT"
    | "PRUNE_EXPIRED_CHALLENGES"
    | "PRUNE_RESOLVED_REPORTS"
    | "PRUNE_EXPIRED_CONVERSATIONS"
    | "UPDATE_SYSTEM_CONTROLS"
    | "ACTIVATE_BROADCAST"
    | "DEACTIVATE_BROADCAST"
    | "DELETE_DROP"
    | "GRANT_BADGE"
    | "REVOKE_BADGE"
    | `DROP_${string}`
    | (string & {});
  targetType: "space" | "answer" | "report" | "ip" | "system" | "drop" | "creator_badge" | (string & {});
  targetId: string;
  actor?: string;
  reason?: string;
  metadata?: Record<string, unknown>;
}

export async function logAdminAction({
  action,
  targetType,
  targetId,
  actor = "admin",
  reason,
  metadata,
}: LogAuditParams) {
  try {
    const id = `aud_${crypto.randomBytes(12).toString("hex")}`;
    await db.insert(adminAuditLogs).values({
      id,
      action,
      actor,
      targetType,
      targetId,
      reason: reason || null,
      metadata: metadata ? JSON.stringify(metadata) : null,
    });
    return id;
  } catch (error) {
    console.error("Failed to log admin action:", error);
    return null;
  }
}
