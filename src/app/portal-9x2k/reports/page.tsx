"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  Unlock,
  RefreshCw,
  Loader2,
  Ban,
  EyeOff,
  Copy,
  Check,
  FileText,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";
import { useAdmin } from "@/components/admin/admin-context";

interface AbuseReport {
  id: string;
  targetType: "space" | "message" | "answer";
  targetId: string;
  category: "harassment" | "threats" | "spam" | "impersonation" | "other";
  reason: string;
  decryptedEvidence: string | null;
  status: "pending" | "resolved" | "dismissed";
  createdAt: string;
}

export default function AdminReportsPage() {
  const { refreshStats } = useAdmin();
  const [reports, setReports] = useState<AbuseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"pending" | "resolved" | "dismissed" | "all">("pending");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (categoryFilter !== "all") params.set("category", categoryFilter);

      const res = await fetch(`${ADMIN_API_PATH}/reports?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch (err) {
      console.error("Failed to fetch abuse reports:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [statusFilter, categoryFilter]);

  const handleUpdateStatus = async (
    reportId: string,
    nextStatus: "resolved" | "dismissed",
    moderationAction?: "suspend_space" | "delist_answer"
  ) => {
    setActionInProgress(reportId);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/reports`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          status: nextStatus,
          moderationAction,
        }),
      });

      if (res.ok) {
        setReports((prev) =>
          prev.map((r) => (r.id === reportId ? { ...r, status: nextStatus } : r))
        );
        refreshStats();
      }
    } catch (err) {
      console.error("Failed to update report status:", err);
    } finally {
      setActionInProgress(null);
    }
  };

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const statusTabs = [
    { key: "pending", label: "Pending Review" },
    { key: "resolved", label: "Resolved" },
    { key: "dismissed", label: "Dismissed" },
    { key: "all", label: "All Reports" },
  ] as const;

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case "threats":
        return "bg-rose-500/15 text-rose-500 border-rose-500/30";
      case "harassment":
        return "bg-orange-500/15 text-orange-500 border-orange-500/30";
      case "impersonation":
        return "bg-purple-500/15 text-purple-500 border-purple-500/30";
      case "spam":
        return "bg-amber-500/15 text-amber-500 border-amber-500/30";
      default:
        return "bg-secondary text-muted-foreground border-border";
    }
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-rose-500 font-bold uppercase">
              Trust & Safety Operations
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            Abuse Reports Triage
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Review user-flagged content, inspect decrypted volunteer evidence & take decisive moderation actions.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchReports}
          disabled={loading}
          className="rounded-xl text-xs gap-1.5 self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-primary" : ""}`} />
          <span>Refresh Queue</span>
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-card/60 backdrop-blur-xl border border-border/70 p-3 rounded-2xl">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {statusTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`relative px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.key
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {statusFilter === tab.key && (
                <motion.div
                  layoutId="reportsStatusActive"
                  className="absolute inset-0 bg-primary/10 border border-primary/25 rounded-xl z-0"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Category Filter */}
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-secondary/50 border border-border/70 rounded-xl px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
        >
          <option value="all">All Categories</option>
          <option value="threats">Threats / Violence</option>
          <option value="harassment">Harassment</option>
          <option value="impersonation">Impersonation</option>
          <option value="spam">Spam / Bots</option>
          <option value="other">Other</option>
        </select>
      </div>

      {/* Reports List */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 bg-card/40 rounded-3xl border border-border/60">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-xs text-muted-foreground font-mono">Fetching report queue...</p>
          </div>
        ) : reports.length === 0 ? (
          <div className="py-20 text-center space-y-2 bg-card/40 rounded-3xl border border-border/60">
            <ShieldCheck className="w-10 h-10 mx-auto text-emerald-500" />
            <p className="text-sm font-semibold text-foreground">No reports matching filter</p>
            <p className="text-xs text-muted-foreground">The queue is clean. Good job!</p>
          </div>
        ) : (
          reports.map((report) => {
            const isProcessing = actionInProgress === report.id;

            return (
              <motion.div
                key={report.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-5 rounded-3xl bg-card/75 backdrop-blur-xl border border-border/75 shadow-sm space-y-4"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/40">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${getCategoryColor(
                        report.category
                      )}`}
                    >
                      {report.category}
                    </span>
                    <span className="text-xs font-mono text-muted-foreground">{report.id}</span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono">
                    <span>Target: <strong className="text-foreground">{report.targetType}</strong></span>
                    <span>•</span>
                    <span>{new Date(report.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                {/* Target info & reason */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground font-sans">
                      Target Identifier
                    </label>
                    <div className="flex items-center gap-1.5 mt-1">
                      <p className="text-xs font-mono p-2 rounded-xl bg-secondary/50 border border-border/50 text-foreground break-all flex-1 select-all">
                        {report.targetId}
                      </p>
                      <button
                        onClick={() => copyText(report.targetId, report.id + "_target")}
                        className="p-2 hover:bg-secondary rounded-xl text-muted-foreground hover:text-foreground"
                        title="Copy target ID"
                      >
                        {copiedId === report.id + "_target" ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground font-sans">
                      Report Statement & Context
                    </label>
                    <p className="text-xs text-foreground mt-1 p-2 rounded-xl bg-secondary/30 border border-border/40">
                      {report.reason}
                    </p>
                  </div>
                </div>

                {/* Decrypted Volunteer Evidence Banner */}
                {report.decryptedEvidence && (
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-1.5">
                    <div className="flex items-center gap-2 text-amber-500 font-bold text-xs">
                      <Unlock className="w-3.5 h-3.5 shrink-0" />
                      <span>Decrypted Evidence Provided by Reporter (Opt-in Plaintext)</span>
                    </div>
                    <div className="relative">
                      <p className="text-xs font-mono text-foreground p-2.5 rounded-xl bg-card/80 border border-amber-500/20 break-words select-all">
                        "{report.decryptedEvidence}"
                      </p>
                      <button
                        onClick={() => copyText(report.decryptedEvidence!, report.id + "_evidence")}
                        className="absolute right-2 top-2 p-1 rounded bg-secondary text-muted-foreground hover:text-foreground"
                        title="Copy Evidence"
                      >
                        {copiedId === report.id + "_evidence" ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Action buttons row */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground font-sans">Status:</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase font-mono ${
                        report.status === "pending"
                          ? "bg-amber-500/15 text-amber-500"
                          : report.status === "resolved"
                          ? "bg-emerald-500/15 text-emerald-500"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {report.status}
                    </span>
                  </div>

                  {report.status === "pending" && (
                    <div className="flex items-center gap-2">
                      {/* Resolve & Suspend Space */}
                      {report.targetType === "space" && (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isProcessing}
                          onClick={() => handleUpdateStatus(report.id, "resolved", "suspend_space")}
                          className="rounded-xl text-xs gap-1.5 h-8"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Resolve & Suspend Space</span>
                        </Button>
                      )}

                      {/* Resolve & Delist Answer */}
                      {report.targetType === "answer" && (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isProcessing}
                          onClick={() => handleUpdateStatus(report.id, "resolved", "delist_answer")}
                          className="rounded-xl text-xs gap-1.5 h-8"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Resolve & Delist Answer</span>
                        </Button>
                      )}

                      {/* Mark Resolved directly */}
                      <Button
                        size="sm"
                        variant="default"
                        disabled={isProcessing}
                        onClick={() => handleUpdateStatus(report.id, "resolved")}
                        className="rounded-xl text-xs gap-1.5 h-8"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Resolved</span>
                      </Button>

                      {/* Dismiss report */}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isProcessing}
                        onClick={() => handleUpdateStatus(report.id, "dismissed")}
                        className="rounded-xl text-xs gap-1.5 h-8"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Dismiss</span>
                      </Button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
