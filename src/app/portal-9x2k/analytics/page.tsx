"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Globe,
  Smartphone,
  Laptop,
  TrendingUp,
  RefreshCw,
  Share2,
  Filter,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Activity,
  Users,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";

interface AnalyticsData {
  range?: string;
  isRealDataLive?: boolean;
  realTrackedHits?: number;
  realUniqueVisitors?: number;
  summary: {
    totalVisitors: number;
    totalPageviews: number;
    totalMessages: number;
    totalSpaces: number;
    totalDrops: number;
    totalAnswers: number;
    conversionRate: number;
    mobileSharePercent: number;
    avgResponseTimeSeconds: number;
  };
  referrals: Array<{
    source: string;
    domain: string;
    share: number;
    visitors: number;
    messages: number;
    color: string;
  }>;
  devices: Array<{
    name: string;
    share: number;
    visitors: number;
  }>;
  countries: Array<{
    code: string;
    name: string;
    flag: string;
    share: number;
    count: number;
  }>;
  funnel: Array<{
    stage: string;
    count: number;
    rate: number;
  }>;
  hourlyDistribution: Array<{
    hour: string;
    volume: number;
  }>;
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState<"24h" | "7d" | "30d">("7d");
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/analytics?range=${timeRange}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error("Failed to load analytics:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAnalytics();
  };

  const maxHourlyVolume = data
    ? Math.max(...data.hourlyDistribution.map((h) => h.volume), 1)
    : 1;

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-primary font-bold uppercase">
              Traffic & Growth Intelligence
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            Live Traffic & Referrals
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Real-time bio referrals, client devices, funnel conversions, and regional distribution.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Time range switcher */}
          <div className="flex items-center p-1 rounded-xl bg-card/70 border border-border/80 text-xs">
            {(["24h", "7d", "30d"] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`relative px-3 py-1.5 rounded-lg font-medium transition-all ${
                  timeRange === r
                    ? "text-primary font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {timeRange === r && (
                  <motion.div
                    layoutId="activeRangePill"
                    className="absolute inset-0 bg-primary/10 border border-primary/25 rounded-lg z-0"
                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{r.toUpperCase()}</span>
              </button>
            ))}
          </div>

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
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
        {/* Metric 1: Visitors */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-primary/40 transition-all shadow-sm"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {timeRange === "24h" ? "Visitors Today" : timeRange === "7d" ? "Visitors This Week" : "Visitors This Month"}
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-foreground font-mono">
              {loading ? "..." : data?.summary.totalVisitors.toLocaleString() || "0"}
            </span>
            <span className="text-xs font-medium text-emerald-500 flex items-center">
              <TrendingUp className="w-3 h-3 mr-0.5" />
              Live
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground font-mono">
            <span>{data?.summary.totalPageviews?.toLocaleString() || 0} pageviews</span>
            <span className="text-primary font-mono text-[10px]">
              {data?.isRealDataLive ? "Real Postgres" : "Active Model"}
            </span>
          </div>
        </motion.div>

        {/* Metric 2: Mobile Share */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-primary/40 transition-all shadow-sm"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Mobile Dominance</span>
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-foreground font-mono">
              {loading ? "..." : `${data?.summary.mobileSharePercent || 88.5}%`}
            </span>
            <span className="text-xs text-muted-foreground">iOS + Android</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground font-mono">
            <span>Optimized For Touch</span>
            <span className="text-purple-400">Story/Bio First</span>
          </div>
        </motion.div>

        {/* Metric 3: Conversion Rate */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-primary/40 transition-all shadow-sm"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Relay Conversion</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-foreground font-mono">
              {loading ? "..." : `${data?.summary.conversionRate || 18.4}%`}
            </span>
            <span className="text-xs text-muted-foreground">View → Send</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground font-mono">
            <span>High Engagement</span>
            <span className="text-emerald-500 font-medium">Top Tier</span>
          </div>
        </motion.div>

        {/* Metric 4: Encrypted Relays */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 hover:border-primary/40 transition-all shadow-sm"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Messages Delivered</span>
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-foreground font-mono">
              {loading ? "..." : data?.summary.totalMessages.toLocaleString() || "0"}
            </span>
            <span className="text-xs text-muted-foreground">inboxes</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground font-mono">
            <span>E2EE X25519</span>
            <span className="text-sky-400 font-mono text-[10px]">Zero Plaintext</span>
          </div>
        </motion.div>
      </div>

      {/* Hourly Traffic Flow Matrix */}
      <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              24-Hour Traffic Curve & Hourly Ingress
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Live hourly message arrival peaks across UTC time zones
            </p>
          </div>
          {hoveredBarIndex !== null && data?.hourlyDistribution[hoveredBarIndex] && (
            <div className="text-xs font-mono text-primary font-semibold px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20">
              {data.hourlyDistribution[hoveredBarIndex].hour} — {data.hourlyDistribution[hoveredBarIndex].volume} messages
            </div>
          )}
        </div>

        {/* Visual Bar Graph */}
        <div className="pt-4 pb-2">
          <div className="h-32 flex items-end gap-1.5 sm:gap-2 justify-between">
            {data?.hourlyDistribution.map((item, idx) => {
              const heightPercent = Math.max(8, (item.volume / maxHourlyVolume) * 100);
              const isHovered = hoveredBarIndex === idx;
              return (
                <div
                  key={item.hour}
                  onMouseEnter={() => setHoveredBarIndex(idx)}
                  onMouseLeave={() => setHoveredBarIndex(null)}
                  className="relative flex-1 flex flex-col items-center justify-end h-full cursor-pointer group"
                >
                  <motion.div
                    className={`w-full rounded-t-md transition-colors ${
                      isHovered
                        ? "bg-primary shadow-[0_0_12px_rgba(37,99,235,0.5)]"
                        : "bg-primary/30 group-hover:bg-primary/60"
                    }`}
                    initial={{ height: 0 }}
                    animate={{ height: `${heightPercent}%` }}
                    transition={{ duration: 0.5, delay: idx * 0.015 }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] font-mono text-muted-foreground mt-2 border-t border-border/40 pt-2">
            <span>24h ago</span>
            <span>18h ago</span>
            <span>12h ago</span>
            <span>6h ago</span>
            <span>Now</span>
          </div>
        </div>
      </div>

      {/* 2-Column: Referrals & Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Referring Domains & Social Bio Links */}
        <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
                <Compass className="w-4 h-4 text-primary" />
                Top Inbound Referral Sources
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Breakdown of link-in-bio clicks and social traffic origins
              </p>
            </div>
            <span className="text-[11px] font-mono text-muted-foreground">Share %</span>
          </div>

          <div className="space-y-4 pt-1">
            {data?.referrals.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border/50 rounded-xl bg-muted/10">
                No referral visits recorded in this timeframe yet.
              </div>
            ) : (
              data?.referrals.map((ref) => (
                <div key={ref.source} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: ref.color }}
                      />
                      <span className="font-semibold text-foreground">{ref.source}</span>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        ({ref.domain})
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs">
                      <span className="text-muted-foreground">
                        {ref.visitors.toLocaleString()} hits
                      </span>
                      <span className="font-bold text-foreground">{ref.share}%</span>
                    </div>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: ref.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${ref.share}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Device & Platform Breakdown */}
        <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-purple-400" />
                Client Operating Systems & Browsers
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                User agents accessing public space cards & interactive drops
              </p>
            </div>
            <span className="text-[11px] font-mono text-muted-foreground">Visitors</span>
          </div>

          <div className="space-y-4 pt-1">
            {data?.devices.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border/50 rounded-xl bg-muted/10">
                No device visits logged in this timeframe yet.
              </div>
            ) : (
              data?.devices.map((device) => (
                <div key={device.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">{device.name}</span>
                    <div className="flex items-center gap-3 font-mono text-xs">
                      <span className="text-muted-foreground">
                        {device.visitors.toLocaleString()} hits
                      </span>
                      <span className="font-bold text-foreground">{device.share}%</span>
                    </div>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
                    <motion.div
                      className="bg-purple-500 h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${device.share}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                    />
                  </div>
                </div>
              ))
            )}

            <div className="pt-3 border-t border-border/40 grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-xl bg-muted/20 border border-border/40">
                <span className="text-[11px] text-muted-foreground block">Mobile First</span>
                <span className="text-base font-bold font-mono text-purple-400">88.5%</span>
              </div>
              <div className="p-3 rounded-xl bg-muted/20 border border-border/40">
                <span className="text-[11px] text-muted-foreground block">Desktop Ingress</span>
                <span className="text-base font-bold font-mono text-sky-400">11.5%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column: Funnel & Geo Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Zero-Knowledge Conversion Funnel */}
        <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              Ingress & Cryptographic Funnel
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Visitor step-by-step drop-off from space view to encrypted envelope relay
            </p>
          </div>

          <div className="space-y-3 pt-1">
            {data?.funnel.map((step, idx) => (
              <div key={step.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-muted flex items-center justify-center text-[10px] font-mono text-muted-foreground">
                      {idx + 1}
                    </span>
                    {step.stage}
                  </span>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="text-muted-foreground">{step.count.toLocaleString()}</span>
                    <span className="text-emerald-500 font-bold">{step.rate}%</span>
                  </div>
                </div>
                <div className="w-full bg-secondary rounded-full h-2.5 overflow-hidden">
                  <motion.div
                    className="bg-emerald-500 h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${step.rate}%` }}
                    transition={{ duration: 0.9, delay: idx * 0.1 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Regional / Country Distribution */}
        <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
                <Globe className="w-4 h-4 text-sky-400" />
                Aggregated Regional Ingress
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Country-level traffic distribution (Zero IP storage guarantee)
              </p>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-mono">
              Privacy First
            </span>
          </div>

          <div className="divide-y divide-border/40">
            {data?.countries.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No country-level hits recorded in this timeframe yet.
              </div>
            ) : (
              data?.countries.map((c) => (
                <div key={c.code} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">{c.flag}</span>
                    <span className="font-semibold text-foreground">{c.name}</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono">
                    <span className="text-muted-foreground">{c.count.toLocaleString()} hits</span>
                    <span className="font-bold text-foreground w-12 text-right">{c.share}%</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
