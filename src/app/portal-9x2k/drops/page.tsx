"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Layers,
  Sparkles,
  Search,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  XCircle,
  Trash2,
  ExternalLink,
  RefreshCw,
  MessageCircle,
  BarChart2,
  Users,
  Compass,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";

interface DropItem {
  id: string;
  spaceId: string;
  slug: string;
  format: string;
  title: string;
  prompt: string;
  status: string;
  durationHours: number | null;
  expiresAt: string | null;
  responseCap: number | null;
  responseCount: number;
  closedAt: string | null;
  createdAt: string;
  creatorHandle: string | null;
  creatorDisplayName: string | null;
}

interface DropsData {
  summary: {
    totalDrops: number;
    liveDrops: number;
    pausedDrops: number;
    closedDrops: number;
    totalResponses: number;
  };
  drops: DropItem[];
}

export default function AdminDropsPage() {
  const [data, setData] = useState<DropsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [formatFilter, setFormatFilter] = useState("all");

  // Delete modal state
  const [deleteDropTarget, setDeleteDropTarget] = useState<DropItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchDrops = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set("q", searchQuery);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (formatFilter !== "all") params.set("format", formatFilter);

      const res = await fetch(`${ADMIN_API_PATH}/drops?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error("Failed to load drops:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDrops();
  }, [statusFilter, formatFilter]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDrops();
  };

  const handleStatusChange = async (dropId: string, nextStatus: string) => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/drops`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dropId, status: nextStatus }),
      });
      if (res.ok) {
        fetchDrops();
      }
    } catch (err) {
      console.error("Failed to update drop status:", err);
    }
  };

  const handleDeleteDrop = async () => {
    if (!deleteDropTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/drops?id=${deleteDropTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeleteDropTarget(null);
        fetchDrops();
      }
    } catch (err) {
      console.error("Failed to delete drop:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const formatLabels: Record<string, { label: string; color: string }> = {
    ama: { label: "AMA Question", color: "bg-blue-500/10 text-blue-400 border-blue-500/30" },
    pulse: { label: "Poll / Pulse", color: "bg-purple-500/10 text-purple-400 border-purple-500/30" },
    feedback: { label: "Feedback", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" },
    impressions: { label: "First Impression", color: "bg-amber-500/10 text-amber-400 border-amber-500/30" },
    suggestions: { label: "Suggestions", color: "bg-pink-500/10 text-pink-400 border-pink-500/30" },
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-primary font-bold uppercase">
              Engagement & Timed Interactions
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            Story Drops & Live AMAs Monitor
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Audit anonymous prompt drops, active polls, participation limits, and moderation controls.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="rounded-xl text-xs gap-1.5 bg-card/50 backdrop-blur-md hover:bg-secondary border-border/80"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
            <span>Sync</span>
          </Button>

          <Link href="/drops/new" target="_blank">
            <Button size="sm" className="rounded-xl text-xs gap-1.5 bg-primary text-primary-foreground font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Preview Drop Creator</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
        <div className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Drops</span>
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-foreground font-mono">
              {loading ? "..." : data?.summary.totalDrops.toLocaleString() || "0"}
            </span>
            <span className="text-xs text-muted-foreground">all-time</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 text-[11px] text-muted-foreground font-mono">
            <span>Stories & AMA Links</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Live Now</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-emerald-500 font-mono">
              {loading ? "..." : data?.summary.liveDrops.toLocaleString() || "0"}
            </span>
            <span className="text-xs text-muted-foreground">accepting responses</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 text-[11px] text-muted-foreground font-mono">
            <span>Active on Social Bios</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Submissions</span>
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <MessageCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-foreground font-mono">
              {loading ? "..." : data?.summary.totalResponses.toLocaleString() || "0"}
            </span>
            <span className="text-xs text-muted-foreground">relayed</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 text-[11px] text-muted-foreground font-mono">
            <span>Anonymous Responses</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Closed / Paused</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-foreground font-mono">
              {loading
                ? "..."
                : ((data?.summary.closedDrops || 0) + (data?.summary.pausedDrops || 0)).toLocaleString()}
            </span>
            <span className="text-xs text-muted-foreground">expired or halted</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 text-[11px] text-muted-foreground font-mono">
            <span>{data?.summary.pausedDrops || 0} paused / {data?.summary.closedDrops || 0} closed</span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchDrops()}
            placeholder="Search by title, slug, or creator handle..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-secondary/50 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="flex items-center p-1 rounded-xl bg-secondary/40 border border-border/60 text-xs">
            {(["all", "live", "paused", "closed"] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                  statusFilter === st
                    ? "bg-background text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {st.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Format Filter */}
          <div className="flex items-center p-1 rounded-xl bg-secondary/40 border border-border/60 text-xs">
            {(["all", "ama", "pulse", "feedback"] as const).map((fmt) => (
              <button
                key={fmt}
                onClick={() => setFormatFilter(fmt)}
                className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                  formatFilter === fmt
                    ? "bg-primary/10 text-primary border border-primary/25 font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Drops Directory Table */}
      <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-border/40 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            Active & Past Drops Directory
          </h3>
          <span className="text-xs font-mono text-muted-foreground">
            {data?.drops.length || 0} drops listed
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-primary" />
            <span>Loading drops telemetry...</span>
          </div>
        ) : data?.drops.length === 0 ? (
          <div className="py-16 text-center text-xs text-muted-foreground space-y-2">
            <p>No story drops match your search or filter.</p>
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {data?.drops.map((drop) => {
              const formatInfo = formatLabels[drop.format] || {
                label: drop.format,
                color: "bg-muted text-muted-foreground",
              };

              const capPercent = drop.responseCap
                ? Math.min(100, Math.round((drop.responseCount / drop.responseCap) * 100))
                : null;

              return (
                <div
                  key={drop.id}
                  className="p-5 hover:bg-muted/10 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  {/* Left: Info */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${formatInfo.color}`}>
                        {formatInfo.label}
                      </span>

                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                          drop.status === "live"
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                            : drop.status === "paused"
                            ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {drop.status.toUpperCase()}
                      </span>

                      {drop.creatorHandle && (
                        <Link
                          href={`/u/${drop.creatorHandle}`}
                          target="_blank"
                          className="text-xs font-mono text-primary hover:underline flex items-center gap-0.5"
                        >
                          <span>@{drop.creatorHandle}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-foreground truncate">
                      {drop.title}
                    </h4>

                    {drop.prompt && (
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {drop.prompt}
                      </p>
                    )}

                    <div className="flex items-center gap-4 text-[11px] font-mono text-muted-foreground pt-1">
                      <span>Slug: /{drop.slug}</span>
                      <span>Created: {new Date(drop.createdAt).toLocaleDateString()}</span>
                      {drop.expiresAt && (
                        <span className="text-amber-400">
                          Expires: {new Date(drop.expiresAt).toLocaleTimeString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Middle: Submissions & Cap */}
                  <div className="w-full lg:w-48 shrink-0 space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-muted-foreground">Responses</span>
                      <span className="font-bold text-foreground">
                        {drop.responseCount}
                        {drop.responseCap ? ` / ${drop.responseCap}` : " (No Cap)"}
                      </span>
                    </div>
                    {capPercent !== null && (
                      <div className="w-full bg-secondary rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-primary h-full rounded-full"
                          style={{ width: `${capPercent}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
                    {/* View Live Drop */}
                    <Link href={`/drops/${drop.id}`} target="_blank">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-xl text-xs gap-1 border-border/80 bg-card/50"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View</span>
                      </Button>
                    </Link>

                    {/* Pause / Resume */}
                    {drop.status === "live" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusChange(drop.id, "paused")}
                        className="h-8 rounded-xl text-xs gap-1 text-amber-400 border-amber-500/30 hover:bg-amber-500/10"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </Button>
                    ) : drop.status === "paused" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusChange(drop.id, "live")}
                        className="h-8 rounded-xl text-xs gap-1 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Resume</span>
                      </Button>
                    ) : null}

                    {/* Close Drop */}
                    {drop.status !== "closed" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusChange(drop.id, "closed")}
                        className="h-8 rounded-xl text-xs gap-1 text-muted-foreground hover:text-foreground"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Close</span>
                      </Button>
                    )}

                    {/* Force Delete */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteDropTarget(drop)}
                      className="h-8 w-8 p-0 rounded-xl text-rose-500 hover:text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteDropTarget && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-destructive/40 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3 text-rose-500">
                <div className="p-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/20">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">Force Delete Drop?</h3>
                  <p className="text-xs text-muted-foreground">Admin Moderation Action</p>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                Are you sure you want to delete <strong className="text-foreground">{deleteDropTarget.title}</strong>? All responses submitted to this drop will be disassociated and the public URL will become 404.
              </p>

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isDeleting}
                  onClick={() => setDeleteDropTarget(null)}
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={isDeleting}
                  onClick={handleDeleteDrop}
                  className="rounded-xl text-xs bg-rose-500 hover:bg-rose-600 text-white"
                >
                  {isDeleting ? "Deleting..." : "Permanently Delete"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
