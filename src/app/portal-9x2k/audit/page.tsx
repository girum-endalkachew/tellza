"use client";

import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  History,
  ShieldCheck,
  User,
  Clock,
  RefreshCw,
  Loader2,
  FileText,
  Copy,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";

interface AuditLog {
  id: string;
  action: string;
  actor: string;
  targetType: string;
  targetId: string;
  reason: string | null;
  metadata: string | null;
  createdAt: string;
}

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/audit`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error("Failed to fetch audit logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getActionBadgeColor = (action: string) => {
    if (action.includes("SUSPEND") || action.includes("DELIST") || action.includes("BLOCK") || action.includes("DELETE")) {
      return "bg-rose-500/15 text-rose-500 border-rose-500/30";
    }
    if (action.includes("UNSUSPEND") || action.includes("RESTORE") || action.includes("RESOLVE") || action.includes("UNBLOCK")) {
      return "bg-emerald-500/15 text-emerald-500 border-emerald-500/30";
    }
    if (action.includes("LOGIN") || action.includes("LOGOUT")) {
      return "bg-sky-500/15 text-sky-500 border-sky-500/30";
    }
    return "bg-secondary text-muted-foreground border-border";
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-primary font-bold uppercase">
              Accountability Log
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            Moderator Audit Trail
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Cryptographic and operational record of all administrative actions, suspensions, and rule modifications.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchLogs}
          disabled={loading}
          className="rounded-xl text-xs gap-1.5 self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-primary" : ""}`} />
          <span>Refresh Logs</span>
        </Button>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-card/75 backdrop-blur-xl border border-border/75 rounded-3xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-xs text-muted-foreground font-mono">Fetching audit trail...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-20 text-center space-y-2">
            <History className="w-8 h-8 mx-auto text-muted-foreground/50" />
            <p className="text-sm font-semibold text-foreground">No audit entries logged yet</p>
            <p className="text-xs text-muted-foreground">
              Administrative actions taken in this portal will appear here with full timestamps.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-secondary/40 text-muted-foreground border-b border-border/50 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">Timestamp</th>
                  <th className="py-3.5 px-4 font-semibold">Action</th>
                  <th className="py-3.5 px-4 font-semibold">Actor</th>
                  <th className="py-3.5 px-4 font-semibold">Target</th>
                  <th className="py-3.5 px-4 font-semibold">Reason / Context</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-mono">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-secondary/30 transition-colors">
                    {/* Timestamp */}
                    <td className="py-3.5 px-4 text-muted-foreground whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>

                    {/* Action Badge */}
                    <td className="py-3.5 px-4 font-sans">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase border font-mono ${getActionBadgeColor(
                          log.action
                        )}`}
                      >
                        {log.action}
                      </span>
                    </td>

                    {/* Actor */}
                    <td className="py-3.5 px-4">
                      <span className="text-primary font-semibold font-sans">{log.actor}</span>
                    </td>

                    {/* Target */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="text-muted-foreground font-sans uppercase text-[10px]">
                          [{log.targetType}]
                        </span>
                        <span className="truncate max-w-[140px] text-foreground select-all">
                          {log.targetId}
                        </span>
                        <button
                          onClick={() => copyText(log.targetId, log.id)}
                          className="p-1 hover:text-foreground text-muted-foreground/60 transition-colors"
                          title="Copy Target ID"
                        >
                          {copiedId === log.id ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Reason */}
                    <td className="py-3.5 px-4 font-sans text-muted-foreground max-w-xs truncate">
                      {log.reason || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
