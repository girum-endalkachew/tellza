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
  Radio,
  Power,
  Database,
  Lock,
  Palette,
  Layers,
  Sliders,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_ROUTE_PATH, ADMIN_API_PATH } from "@/lib/admin/constants";
import {
  TelemetryPulseChart,
  CryptographicGauges,
  CreatorLeaderboard,
  type TimeSeriesPoint,
  type CreatorLeaderboardItem,
} from "@/components/admin/admin-charts";
import { SystemControlsWidget } from "@/components/admin/system-controls-widget";
import { RetentionHeatmap } from "@/components/admin/retention-heatmap";
import { ThreatRadarWidget } from "@/components/admin/threat-radar-widget";
import { DatabaseOptimizerWidget } from "@/components/admin/database-optimizer-widget";
import { ThemeStudioWidget } from "@/components/admin/theme-studio-widget";
import {
  CreatorInspectorDrawer,
  type CreatorDetails,
} from "@/components/admin/creator-inspector-drawer";
import type {
  SystemControlsState,
  BroadcastAnnouncement,
} from "@/lib/admin/system-controls";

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
    timeSeries?: TimeSeriesPoint[];
  };
  leaderboard?: CreatorLeaderboardItem[];
  controls: SystemControlsState;
  broadcast: BroadcastAnnouncement;
  system: {
    postgres: string;
    dbLatencyMs?: number;
    redisHealth: string;
    cryptoIntegrity: string;
    encryptionMode: string;
    serverTime: string;
  };
}

type TabType = "telemetry" | "mission-control" | "threat-radar" | "database" | "studio";

export default function AdminOverviewPage() {
  const [activeTab, setActiveTab] = useState<TabType>("telemetry");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Inspector Drawer state
  const [inspectingCreator, setInspectingCreator] = useState<CreatorDetails | null>(null);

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

  const handleToggleSuspension = async (creator: CreatorDetails) => {
    try {
      const nextSuspended = !creator.isSuspended;
      const res = await fetch(`${ADMIN_API_PATH}/spaces`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: creator.id,
          isSuspended: nextSuspended,
          reason: nextSuspended ? "Admin safety suspension" : "Admin suspension lifted",
        }),
      });
      if (res.ok) {
        setInspectingCreator((prev) => (prev ? { ...prev, isSuspended: nextSuspended } : null));
        await fetchStats();
      }
    } catch (err) {
      console.error("Failed to toggle suspension:", err);
    }
  };

  const handleTogglePause = async (creator: CreatorDetails) => {
    try {
      const nextPaused = !creator.isPaused;
      const res = await fetch(`${ADMIN_API_PATH}/spaces`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: creator.id,
          isPaused: nextPaused,
          reason: nextPaused ? "Admin paused space" : "Admin unpaused space",
        }),
      });
      if (res.ok) {
        setInspectingCreator((prev) => (prev ? { ...prev, isPaused: nextPaused } : null));
        await fetchStats();
      }
    } catch (err) {
      console.error("Failed to toggle pause:", err);
    }
  };

  const handleDeleteSpace = async (creator: CreatorDetails) => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/spaces?spaceId=${creator.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setInspectingCreator(null);
        await fetchStats();
      }
    } catch (err) {
      console.error("Failed to delete space:", err);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // 30s live poll
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  const navTabs = [
    { key: "telemetry", label: "Telemetry & Charts", icon: Activity },
    { key: "mission-control", label: "Mission Control", icon: Power },
    { key: "threat-radar", label: "Threat Radar & Firewall", icon: Lock },
    { key: "database", label: "Storage & Prune Engine", icon: Database },
    { key: "studio", label: "Card & Theme Studio", icon: Palette },
  ] as const;

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-primary font-bold uppercase">
              Operations Telemetry & Command Center
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            Platform Command Center
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Zero-knowledge traffic flow, interactive analytics, kill-switches & creator controls.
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

      {/* Primary Metrics Grid (Always Visible across tabs for immediate situational awareness) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
        {/* Metric 1: Total Users / Spaces */}
        <div className="relative group p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-primary/40 transition-all shadow-sm">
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
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground font-mono">
            <span>{stats?.metrics.activeSpaces || 0} active</span>
            <span className="text-rose-500 font-medium">
              {stats?.metrics.suspendedSpaces || 0} suspended
            </span>
          </div>
        </div>

        {/* Metric 2: Encrypted Messages Relayed */}
        <div className="relative group p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-primary/40 transition-all shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Messages Relayed</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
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
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground font-mono">
            <span>Zero Plaintext</span>
            <span className="text-primary font-mono text-[10px]">AES-256-GCM</span>
          </div>
        </div>

        {/* Metric 3: Published Answers */}
        <div className="relative group p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-primary/40 transition-all shadow-sm">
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
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground font-mono">
            <span>Social Q&A</span>
            <Link
              href={`${ADMIN_ROUTE_PATH}/answers`}
              className="text-primary hover:underline flex items-center gap-0.5 font-sans"
            >
              <span>Moderate</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Metric 4: Abuse Reports & Triage */}
        <div className="relative group p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-rose-500/40 transition-all shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Reports</span>
            <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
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
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] font-mono">
            <span className="text-muted-foreground">
              {(stats?.metrics.pendingReports || 0) > 0 ? "Needs review" : "Clean queue"}
            </span>
            <Link
              href={`${ADMIN_ROUTE_PATH}/reports`}
              className="text-rose-500 font-semibold hover:underline flex items-center gap-0.5 font-sans"
            >
              <span>Triage Queue</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Nav Tab Switcher with Animated Pill */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 overflow-x-auto">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`relative px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                isActive
                  ? "text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="adminActiveTabPill"
                  className="absolute inset-0 bg-primary/10 border border-primary/25 rounded-xl z-0"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <Icon className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Telemetry & Charts */}
      {activeTab === "telemetry" && (
        <div className="space-y-6">
          <TelemetryPulseChart
            data={stats?.charts.timeSeries || []}
            onInspectCreator={(handle) => {
              const match = stats?.leaderboard?.find((c) => c.handle === handle);
              if (match) setInspectingCreator(match);
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CreatorLeaderboard
              creators={stats?.leaderboard || []}
              onInspect={(c) => setInspectingCreator(c)}
            />

            <div className="space-y-6">
              <RetentionHeatmap totalMessages={stats?.metrics.totalMessages || 0} />
              <CryptographicGauges
                cryptoMode={stats?.system.encryptionMode || "X25519-AES256GCM (HPKE)"}
                redisHealth={stats?.system.redisHealth || "connected"}
                dbLatencyMs={stats?.system.dbLatencyMs}
                totalMessages={stats?.metrics.totalMessages || 0}
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Mission Control & Kill-Switches */}
      {activeTab === "mission-control" && stats?.controls && stats?.broadcast && (
        <div className="space-y-6">
          <SystemControlsWidget
            controls={stats.controls}
            broadcast={stats.broadcast}
            onControlsUpdated={(next) =>
              setStats((prev) => (prev ? { ...prev, controls: next } : null))
            }
            onBroadcastUpdated={(next) =>
              setStats((prev) => (prev ? { ...prev, broadcast: next } : null))
            }
          />

          <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-semibold text-foreground tracking-tight">
              Operational Safety Shortcuts
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <Link
                href={`${ADMIN_ROUTE_PATH}/spaces`}
                className="p-3.5 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/40 transition-colors flex items-center justify-between"
              >
                <div>
                  <span className="font-semibold text-foreground block">User Management</span>
                  <span className="text-[11px] text-muted-foreground">Directory & badges</span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
              </Link>
              <Link
                href={`${ADMIN_ROUTE_PATH}/security`}
                className="p-3.5 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/40 transition-colors flex items-center justify-between"
              >
                <div>
                  <span className="font-semibold text-foreground block">Firewall & IPs</span>
                  <span className="text-[11px] text-muted-foreground">Block entity rules</span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
              </Link>
              <Link
                href={`${ADMIN_ROUTE_PATH}/reports`}
                className="p-3.5 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/40 transition-colors flex items-center justify-between"
              >
                <div>
                  <span className="font-semibold text-foreground block">Abuse Queue</span>
                  <span className="text-[11px] text-muted-foreground">Decrypted reports</span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
              </Link>
              <Link
                href={`${ADMIN_ROUTE_PATH}/audit`}
                className="p-3.5 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/40 transition-colors flex items-center justify-between"
              >
                <div>
                  <span className="font-semibold text-foreground block">Audit History</span>
                  <span className="text-[11px] text-muted-foreground">Forensic action logs</span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Threat Radar & Live Firewall */}
      {activeTab === "threat-radar" && <ThreatRadarWidget />}

      {/* Tab 4: Database Storage & 1-Click Prune Engine */}
      {activeTab === "database" && <DatabaseOptimizerWidget />}

      {/* Tab 5: Card & Theme Studio */}
      {activeTab === "studio" && <ThemeStudioWidget />}

      {/* Creator Inspector Drawer */}
      <CreatorInspectorDrawer
        creator={inspectingCreator}
        onClose={() => setInspectingCreator(null)}
        onToggleSuspension={handleToggleSuspension}
        onTogglePause={handleTogglePause}
        onDeleteSpace={handleDeleteSpace}
      />

      {/* Delete All Users Confirmation Modal */}
      <AnimatePresence>
        {showWipeModal && (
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
                  <h3 className="text-base font-bold text-foreground">Wipe All Users from Supabase?</h3>
                  <p className="text-xs text-muted-foreground">Permanent destructive action</p>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                This will delete <strong className="text-foreground">all spaces, user handles, encrypted messages, conversations, and drops</strong> directly from your Supabase database.
              </p>

              {wipeSuccessMsg ? (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs">
                  {wipeSuccessMsg}
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-[11px] font-mono text-muted-foreground block">
                    Type <strong className="text-rose-500">DELETE ALL</strong> to confirm:
                  </label>
                  <input
                    type="text"
                    value={wipeConfirmText}
                    onChange={(e) => setWipeConfirmText(e.target.value)}
                    placeholder="DELETE ALL"
                    className="w-full px-3.5 py-2 rounded-xl bg-secondary/60 border border-border text-foreground text-xs font-mono focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isWiping}
                  onClick={() => setShowWipeModal(false)}
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={wipeConfirmText !== "DELETE ALL" || isWiping}
                  onClick={handleWipeAllUsers}
                  className="rounded-xl text-xs bg-rose-500 hover:bg-rose-600 text-white"
                >
                  {isWiping ? "Deleting..." : "Permanently Delete All"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
