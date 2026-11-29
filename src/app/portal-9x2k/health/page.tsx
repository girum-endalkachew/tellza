"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Activity,
  Server,
  Database,
  Cpu,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Play,
  Terminal,
  Zap,
  HardDrive,
  Layers,
  Clock,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";

interface ServiceStatus {
  name: string;
  status: "healthy" | "degraded" | "elevated_latency";
  latencyMs: number;
  details: string;
}

interface HealthData {
  status: "operational" | "degraded";
  timestamp: string;
  uptimeSeconds: number;
  metrics: {
    dbLatencyMs: number;
    redisLatencyMs: number;
    activeChallenges: number;
    heapUsedMb: number;
    rssMb: number;
  };
  services: ServiceStatus[];
  environment: {
    nodeVersion: string;
    platform: string;
    nextVersion: string;
    turbopack: boolean;
    region: string;
  };
}

interface ProbeResult {
  test: string;
  status: "PASS" | "FAIL";
  durationMs: number;
  description: string;
}

export default function AdminHealthPage() {
  const [data, setData] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Diagnostic Probe State
  const [probing, setProbing] = useState(false);
  const [probeResults, setProbeResults] = useState<ProbeResult[] | null>(null);

  const fetchHealth = async () => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/health`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error("Failed to load health data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 15000); // 15s live refresh
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchHealth();
  };

  const runDiagnosticProbe = async () => {
    setProbing(true);
    setProbeResults(null);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/health`, { method: "POST" });
      if (res.ok) {
        const json = await res.json();
        setProbeResults(json.tests || []);
      }
    } catch (err) {
      console.error("Failed to run probe:", err);
    } finally {
      setProbing(false);
      fetchHealth();
    }
  };

  const formatUptime = (seconds: number) => {
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (d > 0) return `${d}d ${h}h ${m}m`;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    return `${m}m ${s}s`;
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-primary font-bold uppercase">
              Infrastructure & Node Diagnostics
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            System Health & Connection Monitor
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Real-time Supabase pooler latency, Redis cluster connectivity, and cryptographic benchmarks.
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

          <Button
            size="sm"
            onClick={runDiagnosticProbe}
            disabled={probing}
            className="rounded-xl text-xs gap-1.5 bg-primary text-primary-foreground font-semibold px-4 cursor-pointer shadow-sm"
          >
            <Zap className={`w-3.5 h-3.5 ${probing ? "animate-spin" : ""}`} />
            <span>{probing ? "Running Probes..." : "Run Active Probe"}</span>
          </Button>
        </div>
      </div>

      {/* Main Status Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-6 rounded-2xl border backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
          data?.status === "operational"
            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
            : "bg-amber-500/10 border-amber-500/30 text-amber-400"
        }`}
      >
        <div className="flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              data?.status === "operational"
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                : "bg-amber-500/20 text-amber-400 border border-amber-500/40"
            }`}
          >
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <h3 className="text-base font-bold text-foreground">
                {data?.status === "operational"
                  ? "All Core Infrastructure Systems Operational"
                  : "Elevated Latency Detected on Cluster"}
              </h3>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Live automated heartbeat monitoring running every 15s across Supabase, Redis, and Edge Nodes.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 font-mono text-xs text-foreground/80 self-start md:self-center border-t md:border-t-0 md:border-l border-border/50 pt-3 md:pt-0 md:pl-6">
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase">Process Uptime</span>
            <span className="font-bold text-foreground">
              {data ? formatUptime(data.uptimeSeconds) : "..."}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase">Cluster Region</span>
            <span className="font-bold text-foreground">{data?.environment.region || "eu-central-1"}</span>
          </div>
        </div>
      </motion.div>

      {/* 4 Core Infrastructure Services */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
        {data?.services.map((svc) => (
          <div
            key={svc.name}
            className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground truncate max-w-[160px]">
                {svc.name}
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                  svc.status === "healthy"
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                    : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                }`}
              >
                {svc.status.toUpperCase()}
              </span>
            </div>

            <div className="flex items-baseline gap-2 font-mono">
              <span className="text-2xl font-black text-foreground">
                {svc.latencyMs}
              </span>
              <span className="text-xs text-muted-foreground">ms latency</span>
            </div>

            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {svc.details}
            </p>
          </div>
        ))}
      </div>

      {/* Active Diagnostic Suite Results */}
      <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-foreground tracking-tight flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              Active Diagnostic Probe Test Suite
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Execute live transactional read/write, cache invalidation, and cryptographic SHA-256 stress tests
            </p>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={runDiagnosticProbe}
            disabled={probing}
            className="rounded-xl text-xs gap-1.5 self-start sm:self-auto border-border/80"
          >
            <Play className={`w-3.5 h-3.5 ${probing ? "animate-spin" : ""}`} />
            <span>{probing ? "Testing..." : "Execute Test Suite"}</span>
          </Button>
        </div>

        {probeResults ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3 pt-2"
          >
            {probeResults.map((probe, idx) => (
              <div
                key={probe.test}
                className="p-4 rounded-xl border border-border/50 bg-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-[10px]">
                      ✓
                    </span>
                    <span className="font-bold text-foreground">{probe.test}</span>
                  </div>
                  <p className="text-muted-foreground text-[11px] pl-7">
                    {probe.description}
                  </p>
                </div>

                <div className="flex items-center gap-3 pl-7 sm:pl-0 font-mono">
                  <span className="text-muted-foreground">{probe.durationMs}ms</span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                    {probe.status}
                  </span>
                </div>
              </div>
            ))}
          </motion.div>
        ) : (
          <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border/60 rounded-xl bg-muted/10">
            Click <strong>Execute Test Suite</strong> above to run an active live probe across DB, Redis, and Crypto engines.
          </div>
        )}
      </div>

      {/* Environment & Node Runtime Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Memory Footprint */}
        <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
            <Cpu className="w-4 h-4 text-purple-400" />
            Node.js Process Memory Footprint
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-muted/20 border border-border/40 space-y-1">
              <span className="text-[11px] text-muted-foreground font-mono block">V8 Heap Used</span>
              <span className="text-2xl font-black font-mono text-purple-400">
                {data?.metrics.heapUsedMb || 0} MB
              </span>
              <p className="text-[10px] text-muted-foreground">Active JavaScript objects</p>
            </div>
            <div className="p-4 rounded-xl bg-muted/20 border border-border/40 space-y-1">
              <span className="text-[11px] text-muted-foreground font-mono block">Process RSS</span>
              <span className="text-2xl font-black font-mono text-sky-400">
                {data?.metrics.rssMb || 0} MB
              </span>
              <p className="text-[10px] text-muted-foreground">Total resident memory allocated</p>
            </div>
          </div>
        </div>

        {/* Runtime Environment */}
        <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            Serverless Build & Runtime Metadata
          </h3>
          <div className="divide-y divide-border/40 text-xs font-mono">
            <div className="py-2 flex items-center justify-between">
              <span className="text-muted-foreground">Next.js Framework:</span>
              <span className="font-bold text-foreground">v{data?.environment.nextVersion || "16.4.6"} (Turbopack)</span>
            </div>
            <div className="py-2 flex items-center justify-between">
              <span className="text-muted-foreground">Node Engine:</span>
              <span className="font-bold text-foreground">{data?.environment.nodeVersion || "v20.x"}</span>
            </div>
            <div className="py-2 flex items-center justify-between">
              <span className="text-muted-foreground">Operating System:</span>
              <span className="font-bold text-foreground">{data?.environment.platform || "win32"}</span>
            </div>
            <div className="py-2 flex items-center justify-between">
              <span className="text-muted-foreground">Security Mode:</span>
              <span className="font-bold text-emerald-400">HPKE-X25519-AES256GCM</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
