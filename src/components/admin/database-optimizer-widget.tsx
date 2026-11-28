"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Database,
  Server,
  Trash2,
  RefreshCw,
  Sparkles,
  HardDrive,
  Cpu,
  Layers,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";

interface TableStat {
  name: string;
  label: string;
  rows: number;
  expired?: number;
  estSizeKb: number;
  type: string;
}

interface DatabaseSummary {
  totalRows: number;
  estTotalStorageKb: number;
  expiredNonces: number;
  poolConnection: string;
  vacuumRecommended: boolean;
}

export function DatabaseOptimizerWidget() {
  const [tables, setTables] = useState<TableStat[]>([]);
  const [summary, setSummary] = useState<DatabaseSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pruningAction, setPruningAction] = useState<string | null>(null);
  const [pruneResult, setPruneResult] = useState<string | null>(null);

  const fetchDatabaseStats = async () => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/database`);
      if (res.ok) {
        const data = await res.json();
        setTables(data.tables || []);
        setSummary(data.summary || null);
      }
    } catch (err) {
      console.error("Failed to fetch database telemetry:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDatabaseStats();
  }, []);

  const handlePrune = async (action: string) => {
    setPruningAction(action);
    setPruneResult(null);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/database`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (res.ok) {
        setPruneResult(data.message || "Maintenance completed successfully");
        await fetchDatabaseStats();
        setTimeout(() => setPruneResult(null), 4000);
      } else {
        alert(data.error || "Prune action failed");
      }
    } catch (err) {
      console.error(err);
      alert("Network error executing prune action");
    } finally {
      setPruningAction(null);
    }
  };

  const maxRows = Math.max(...tables.map((t) => t.rows), 10);

  return (
    <div className="space-y-6">
      {/* 1. Database Health & Pool HUD */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-mono uppercase">Total Rows Stored</span>
            <Database className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl font-black font-mono text-foreground">
            {summary ? summary.totalRows.toLocaleString() : "..."}
          </p>
          <span className="text-[10px] text-muted-foreground font-mono">
            Across 7 active tables
          </span>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-mono uppercase">Storage Footprint</span>
            <HardDrive className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-black font-mono text-foreground">
            {summary ? `${summary.estTotalStorageKb} KB` : "..."}
          </p>
          <span className="text-[10px] text-muted-foreground font-mono">
            Optimized zero-bloat schema
          </span>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-mono uppercase">Expired Nonces</span>
            <Cpu className="w-4 h-4 text-amber-500" />
          </div>
          <p className={`text-2xl font-black font-mono ${
            (summary?.expiredNonces || 0) > 0 ? "text-amber-500" : "text-foreground"
          }`}>
            {summary ? summary.expiredNonces : "0"}
          </p>
          <span className="text-[10px] text-muted-foreground font-mono">
            Single-use auth challenges
          </span>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-mono uppercase">Pool Topology</span>
            <Server className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-sm font-bold font-mono text-foreground truncate mt-1">
            Supabase PgBouncer
          </p>
          <span className="text-[10px] text-emerald-500 font-mono">
            Transaction Pooling Active
          </span>
        </div>
      </div>

      {/* 2. Prune Actions Center */}
      <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              1-Click Table Pruning & Cold-Storage Manager
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Safely clean expired transient records to maintain microsecond query latencies
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setRefreshing(true);
              fetchDatabaseStats();
            }}
            disabled={refreshing}
            className="rounded-xl text-xs gap-1.5 h-8 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
            <span>Recalculate Sizes</span>
          </Button>
        </div>

        {pruneResult && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-mono flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{pruneResult}</span>
          </motion.div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {/* Prune 1: Expired Challenges */}
          <div className="p-4 rounded-xl border border-border/50 bg-muted/20 space-y-3 flex flex-col justify-between">
            <div className="space-y-1">
              <span className="font-semibold text-xs text-foreground block">
                Prune Expired Challenges
              </span>
              <p className="text-[11px] text-muted-foreground">
                Removes cryptographic replay challenges past their 5-minute TTL.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={pruningAction !== null}
              onClick={() => handlePrune("prune_expired_challenges")}
              className="w-full rounded-xl text-xs font-mono justify-center"
            >
              {pruningAction === "prune_expired_challenges" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
              ) : (
                <Trash2 className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
              )}
              Clean Nonces
            </Button>
          </div>

          {/* Prune 2: Resolved Reports */}
          <div className="p-4 rounded-xl border border-border/50 bg-muted/20 space-y-3 flex flex-col justify-between">
            <div className="space-y-1">
              <span className="font-semibold text-xs text-foreground block">
                Prune Resolved Reports
              </span>
              <p className="text-[11px] text-muted-foreground">
                Cleans old abuse reports marked resolved or dismissed over 30 days ago.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={pruningAction !== null}
              onClick={() => handlePrune("prune_old_reports")}
              className="w-full rounded-xl text-xs font-mono justify-center"
            >
              {pruningAction === "prune_old_reports" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
              ) : (
                <Trash2 className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
              )}
              Archive Old Reports
            </Button>
          </div>

          {/* Prune 3: Expired Reply Sessions */}
          <div className="p-4 rounded-xl border border-border/50 bg-muted/20 space-y-3 flex flex-col justify-between">
            <div className="space-y-1">
              <span className="font-semibold text-xs text-foreground block">
                Prune Inactive Sessions
              </span>
              <p className="text-[11px] text-muted-foreground">
                Cleans expired sender conversation links where credentials lapsed.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={pruningAction !== null}
              onClick={() => handlePrune("prune_expired_conversations")}
              className="w-full rounded-xl text-xs font-mono justify-center"
            >
              {pruningAction === "prune_expired_conversations" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
              ) : (
                <Trash2 className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
              )}
              Prune Sessions
            </Button>
          </div>
        </div>
      </div>

      {/* 3. Table Capacity & Row Distribution Table */}
      <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground tracking-tight">
              Schema Capacity & Table Densities
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Live record counts and storage allocation across PostgreSQL tables
            </p>
          </div>
          <span className="text-xs font-mono text-muted-foreground">
            Postgres 16 / Supabase
          </span>
        </div>

        <div className="space-y-3 pt-1">
          {tables.map((t) => {
            const percent = Math.max((t.rows / maxRows) * 100, 3);
            return (
              <div
                key={t.name}
                className="p-3 rounded-xl border border-border/40 bg-muted/20 space-y-2 hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-bold text-foreground">{t.name}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-secondary text-muted-foreground">
                      {t.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-foreground font-semibold">
                      {t.rows.toLocaleString()} rows
                    </span>
                    <span className="text-muted-foreground text-[11px]">
                      ~{t.estSizeKb} KB
                    </span>
                  </div>
                </div>

                <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                  <motion.div
                    className="bg-primary h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${percent}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
