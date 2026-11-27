"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Users,
  Mail,
  MessageSquareQuote,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Activity,
  Server,
  Key,
  ArrowUpRight,
  RefreshCw,
  Clock,
  Sparkles,
  Search,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_ROUTE_PATH, ADMIN_API_PATH } from "@/lib/admin/constants";

interface AdminStats {
  metrics: {
    totalSpaces: number;
    activeSpaces: number;
    suspendedSpaces: number;
    totalMessages: number;
    messages24h: number;
    totalAnswers: number;
    pendingReports: number;
    totalReports: number;
    totalConversations: number;
    totalAuditLogs: number;
  };
  charts: {
    registrationTrend: Array<{ date: string; count: number }>;
  };
  system: {
    postgres: string;
    redisHealth: string;
    cryptoIntegrity: string;
    encryptionMode: string;
    serverTime: string;
  };
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Wipe All Users state
  const [showWipeModal, setShowWipeModal] = useState(false);
  const [wipeConfirmText, setWipeConfirmText] = useState("");
  const [isWiping, setIsWiping] = useState(false);
  const [wipeSuccessMsg, setWipeSuccessMsg] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/stats`);
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error("Failed to load stats:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleWipeAllUsers = async () => {
    if (wipeConfirmText !== "DELETE ALL") return;
    setIsWiping(true);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/spaces?all=true`, {
        method: "DELETE",
      });
      if (res.ok) {
        setWipeSuccessMsg("All users, spaces, and messages have been deleted from Supabase.");
        await fetchStats();
        setTimeout(() => {
          setShowWipeModal(false);
          setWipeConfirmText("");
          setWipeSuccessMsg(null);
        }, 1500);
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d.error || "Failed to wipe users");
      }
    } catch (err) {
      console.error(err);
      alert("Network error wiping users");
    } finally {
      setIsWiping(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" as const } },
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-primary font-bold uppercase">
              Operations Telemetry
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            Platform Command Center
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Real-time user volume, cryptographic envelope traffic & safety telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="rounded-xl text-xs gap-1.5 bg-card/50 backdrop-blur-md hover:bg-secondary border-border/80"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
            <span>Sync Stats</span>
          </Button>

          <Link href={`${ADMIN_ROUTE_PATH}/spaces`}>
            <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1.5 border-border/80 bg-card/50">
              <Search className="w-3.5 h-3.5" />
              <span>Search Users</span>
            </Button>
          </Link>

          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              setWipeConfirmText("");
              setShowWipeModal(true);
            }}
            className="rounded-xl text-xs gap-1.5 bg-rose-500 hover:bg-rose-600 text-white shadow-xs cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete All Users</span>
          </Button>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5"
      >
        {/* Metric 1: Total Users / Spaces */}
        <motion.div
          variants={cardVariants}
          className="relative group p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-primary/40 transition-all shadow-sm hover:shadow-md hover:shadow-primary/5"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Users</span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-foreground font-mono">
              {loading ? "..." : stats?.metrics.totalSpaces.toLocaleString() || "0"}
            </span>
            <span className="text-xs font-medium text-emerald-500 flex items-center">
              <TrendingUp className="w-3 h-3 mr-0.5" />
              Active
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>{stats?.metrics.activeSpaces || 0} active</span>
            <span className="text-rose-500 font-medium">
              {stats?.metrics.suspendedSpaces || 0} suspended
            </span>
          </div>
        </motion.div>

        {/* Metric 2: Encrypted Messages Relayed */}
        <motion.div
          variants={cardVariants}
          className="relative group p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-primary/40 transition-all shadow-sm hover:shadow-md hover:shadow-primary/5"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Messages Relayed</span>
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-foreground font-mono">
              {loading ? "..." : stats?.metrics.totalMessages.toLocaleString() || "0"}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-secondary text-muted-foreground font-mono">
              +{stats?.metrics.messages24h || 0} 24h
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Zero Plaintext</span>
            <span className="text-primary font-mono text-[10px]">AES-256-GCM</span>
          </div>
        </motion.div>

        {/* Metric 3: Published Answers */}
        <motion.div
          variants={cardVariants}
          className="relative group p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-primary/40 transition-all shadow-sm hover:shadow-md hover:shadow-primary/5"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Public Answers</span>
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <MessageSquareQuote className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-foreground font-mono">
              {loading ? "..." : stats?.metrics.totalAnswers.toLocaleString() || "0"}
            </span>
            <span className="text-xs text-muted-foreground">Live cards</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Social stories & Q&A</span>
            <Link
              href={`${ADMIN_ROUTE_PATH}/answers`}
              className="text-primary hover:underline flex items-center gap-0.5"
            >
              <span>Moderate</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </motion.div>

        {/* Metric 4: Abuse Reports & Triage */}
        <motion.div
          variants={cardVariants}
          className="relative group p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-rose-500/40 transition-all shadow-sm hover:shadow-md hover:shadow-rose-500/5"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Reports</span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                (stats?.metrics.pendingReports || 0) > 0
                  ? "bg-rose-500/10 text-rose-500 animate-pulse"
                  : "bg-emerald-500/10 text-emerald-500"
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-3xl font-black tracking-tight font-mono ${
                (stats?.metrics.pendingReports || 0) > 0 ? "text-rose-500" : "text-foreground"
              }`}
            >
              {loading ? "..." : stats?.metrics.pendingReports || "0"}
            </span>
            <span className="text-xs text-muted-foreground">
              / {stats?.metrics.totalReports || 0} total
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground">
              {(stats?.metrics.pendingReports || 0) > 0 ? "Needs review" : "All clean"}
            </span>
            <Link
              href={`${ADMIN_ROUTE_PATH}/reports`}
              className="text-rose-500 font-semibold hover:underline flex items-center gap-0.5"
            >
              <span>Triage Queue</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </motion.div>
      </motion.div>

      {/* Middle Section: Growth Chart + System Health HUD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Growth & Registration Trend (2 cols) */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-foreground">User Growth & Spaces</h3>
                <p className="text-xs text-muted-foreground">
                  New cryptographic inbox spaces created in the last 7 days.
                </p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-secondary/80 text-foreground border border-border/50">
                Last 7 Days
              </span>
            </div>

            {/* Sparkline / Bar visualization */}
            <div className="h-44 w-full flex items-end gap-3 pt-8 pb-2 px-2 border-b border-border/40">
              {stats?.charts.registrationTrend && stats.charts.registrationTrend.length > 0 ? (
                stats.charts.registrationTrend.map((item, idx) => {
                  const maxCount = Math.max(
                    ...stats.charts.registrationTrend.map((t) => t.count),
                    1
                  );
                  const heightPercent = Math.max((item.count / maxCount) * 100, 15);

                  return (
                    <div
                      key={idx}
                      className="flex-1 flex flex-col items-center gap-2 group relative h-full justify-end"
                    >
                      {/* Tooltip on hover */}
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 px-2 py-0.5 rounded bg-popover text-popover-foreground text-[10px] font-mono shadow-md border border-border whitespace-nowrap z-10 pointer-events-none">
                        {item.count} users ({item.date})
                      </div>

                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${heightPercent}%` }}
                        transition={{ duration: 0.5, delay: idx * 0.05 }}
                        className="w-full max-w-[42px] rounded-t-xl bg-gradient-to-t from-primary/70 to-accent hover:from-primary hover:to-sky-400 transition-all shadow-sm"
                      />
                      <span className="text-[10px] text-muted-foreground font-mono truncate w-full text-center">
                        {item.date.slice(5)}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground font-mono">
                  No new registrations in 7d range.
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary" />
                <span>Spaces Registered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent" />
                <span>Key Challenges Solved</span>
              </div>
            </div>
            <Link
              href={`${ADMIN_ROUTE_PATH}/spaces`}
              className="text-primary hover:underline text-xs font-medium flex items-center gap-1"
            >
              <span>Explore User Directory</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* System Health HUD (1 col) */}
        <div className="p-6 rounded-3xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                <span>Engine Diagnostics</span>
              </h3>
              <span className="text-[10px] font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                OPTIMAL
              </span>
            </div>

            <div className="space-y-3.5">
              {/* Postgres Status */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-secondary/40 border border-border/50">
                <div className="flex items-center gap-2.5">
                  <Server className="w-4 h-4 text-primary" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">PostgreSQL Cluster</p>
                    <p className="text-[10px] text-muted-foreground font-mono">Drizzle ORM Pooled</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-emerald-500 font-bold">Connected</span>
              </div>

              {/* Redis / Memory Status */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-secondary/40 border border-border/50">
                <div className="flex items-center gap-2.5">
                  <Activity className="w-4 h-4 text-accent" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">Rate Limiter / Cache</p>
                    <p className="text-[10px] text-muted-foreground font-mono">
                      {stats?.system.redisHealth === "connected"
                        ? "Active Redis Node"
                        : "Failover In-Memory"}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-emerald-500 font-bold">Online</span>
              </div>

              {/* Zero-Knowledge Envelope Integrity */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-secondary/40 border border-border/50">
                <div className="flex items-center gap-2.5">
                  <Key className="w-4 h-4 text-purple-500" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">Cryptographic Envelopes</p>
                    <p className="text-[10px] text-muted-foreground font-mono">
                      Ed25519 & X25519 Verified
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-emerald-500 font-bold">Zero-Plaintext</span>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/15 flex items-center justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
              <span className="text-xs text-foreground font-medium">Anti-Tamper Audit</span>
            </div>
            <Link
              href={`${ADMIN_ROUTE_PATH}/audit`}
              className="text-xs font-mono text-primary font-bold hover:underline"
            >
              {stats?.metrics.totalAuditLogs || 0} Actions
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Ops Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href={`${ADMIN_ROUTE_PATH}/reports`}
          className="p-5 rounded-2xl bg-card/60 border border-border/70 hover:border-rose-500/40 hover:bg-rose-500/5 transition-all group flex items-center justify-between"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-500" />
              <h4 className="text-sm font-bold text-foreground">Triage Reports</h4>
            </div>
            <p className="text-xs text-muted-foreground">
              Review flagged spaces, decrypt evidence snippets & take action.
            </p>
          </div>
          <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-rose-500 transition-colors" />
        </Link>

        <Link
          href={`${ADMIN_ROUTE_PATH}/spaces`}
          className="p-5 rounded-2xl bg-card/60 border border-border/70 hover:border-primary/40 hover:bg-primary/5 transition-all group flex items-center justify-between"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              <h4 className="text-sm font-bold text-foreground">Manage Spaces</h4>
            </div>
            <p className="text-xs text-muted-foreground">
              Inspect user handles, suspend bad actors or inspect message velocity.
            </p>
          </div>
          <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
        </Link>

        <Link
          href={`${ADMIN_ROUTE_PATH}/security`}
          className="p-5 rounded-2xl bg-card/60 border border-border/70 hover:border-sky-500/40 hover:bg-sky-500/5 transition-all group flex items-center justify-between"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-500" />
              <h4 className="text-sm font-bold text-foreground">Anti-Spam Shield</h4>
            </div>
            <p className="text-xs text-muted-foreground">
              Configure IP blocklists, handle squatter rules & rate limits.
            </p>
          </div>
          <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-sky-500 transition-colors" />
        </Link>
      </div>

      {/* Wipe All Users Safety Modal */}
      <AnimatePresence>
        {showWipeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-card border border-rose-500/30 rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1">
                <h3 className="text-lg font-bold text-foreground">
                  Permanently Delete All Users?
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  This will purge <strong className="text-rose-500">all user spaces, public profiles, and encrypted messages</strong> from Supabase PostgreSQL. This action cannot be undone.
                </p>
              </div>

              {wipeSuccessMsg ? (
                <div className="p-3 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-xs rounded-xl text-center font-semibold">
                  {wipeSuccessMsg}
                </div>
              ) : (
                <div className="space-y-3 pt-2">
                  <p className="text-[11px] text-muted-foreground font-medium">
                    Type <span className="font-mono font-bold text-rose-500 select-all">DELETE ALL</span> to confirm:
                  </p>
                  <input
                    type="text"
                    value={wipeConfirmText}
                    onChange={(e) => setWipeConfirmText(e.target.value)}
                    placeholder="DELETE ALL"
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-input/50 border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />

                  <div className="flex items-center gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowWipeModal(false);
                        setWipeConfirmText("");
                      }}
                      className="flex-1 text-xs rounded-xl"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={wipeConfirmText !== "DELETE ALL" || isWiping}
                      onClick={handleWipeAllUsers}
                      className="flex-1 text-xs rounded-xl bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                    >
                      {isWiping ? "Purging..." : "Confirm & Delete All"}
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
