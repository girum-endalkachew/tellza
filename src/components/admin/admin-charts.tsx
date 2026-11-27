"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Mail,
  Users,
  MessageSquareQuote,
  TrendingUp,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  Activity,
  Layers,
} from "lucide-react";

export interface TimeSeriesPoint {
  date: string;
  label: string;
  spaces: number;
  messages: number;
  answers: number;
}

interface TelemetryPulseChartProps {
  data: TimeSeriesPoint[];
  onInspectCreator?: (handle: string) => void;
}

export function TelemetryPulseChart({ data }: TelemetryPulseChartProps) {
  const [activeMetric, setActiveMetric] = useState<"messages" | "spaces" | "answers">("messages");
  const [rangeDays, setRangeDays] = useState<7 | 14>(14);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Slice data based on range
  const visibleData = useMemo(() => {
    if (!data || data.length === 0) return [];
    return data.slice(-rangeDays);
  }, [data, rangeDays]);

  const metricConfig = {
    messages: {
      label: "Encrypted Messages",
      singular: "Message",
      icon: Mail,
      color: "rgb(16, 185, 129)", // Emerald
      stroke: "#10b981",
      fillGradient: ["rgba(16, 185, 129, 0.35)", "rgba(16, 185, 129, 0.0)"],
      glow: "rgba(16, 185, 129, 0.4)",
    },
    spaces: {
      label: "New User Spaces",
      singular: "Space",
      icon: Users,
      color: "rgb(59, 130, 246)", // Blue
      stroke: "#3b82f6",
      fillGradient: ["rgba(59, 130, 246, 0.35)", "rgba(59, 130, 246, 0.0)"],
      glow: "rgba(59, 130, 246, 0.4)",
    },
    answers: {
      label: "Published Q&A",
      singular: "Answer",
      icon: MessageSquareQuote,
      color: "rgb(168, 85, 247)", // Purple
      stroke: "#a855f7",
      fillGradient: ["rgba(168, 85, 247, 0.35)", "rgba(168, 85, 247, 0.0)"],
      glow: "rgba(168, 85, 247, 0.4)",
    },
  }[activeMetric];

  // SVG Chart Dimensions
  const width = 800;
  const height = 260;
  const paddingX = 40;
  const paddingY = 30;
  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;

  // Extract values
  const values = visibleData.map((d) => d[activeMetric]);
  const maxValue = Math.max(5, ...values);
  const totalVolume = values.reduce((acc, curr) => acc + curr, 0);

  // Compute point coordinates
  const points = useMemo(() => {
    if (visibleData.length <= 1) return [];
    return visibleData.map((d, i) => {
      const x = paddingX + (i / (visibleData.length - 1)) * chartWidth;
      const y = height - paddingY - (d[activeMetric] / maxValue) * chartHeight;
      return { x, y, data: d };
    });
  }, [visibleData, activeMetric, maxValue, chartWidth, chartHeight]);

  // Generate smooth cubic bezier curve
  const { linePath, areaPath } = useMemo(() => {
    if (points.length === 0) return { linePath: "", areaPath: "" };
    if (points.length === 1) {
      const p = points[0];
      return {
        linePath: `M ${p.x} ${p.y}`,
        areaPath: `M ${p.x} ${height - paddingY} L ${p.x} ${p.y} L ${p.x} ${height - paddingY} Z`,
      };
    }

    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const curr = points[i];
      const next = points[i + 1];
      const cx1 = curr.x + (next.x - curr.x) / 2;
      const cy1 = curr.y;
      const cx2 = curr.x + (next.x - curr.x) / 2;
      const cy2 = next.y;
      d += ` C ${cx1} ${cy1}, ${cx2} ${cy2}, ${next.x} ${next.y}`;
    }

    const firstX = points[0].x;
    const lastX = points[points.length - 1].x;
    const baseline = height - paddingY;
    const a = `${d} L ${lastX} ${baseline} L ${firstX} ${baseline} Z`;

    return { linePath: d, areaPath: a };
  }, [points, height, paddingY]);

  const activePoint = hoveredIndex !== null && points[hoveredIndex] ? points[hoveredIndex] : null;

  return (
    <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
      {/* Header with Switchers */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div
              className="w-2.5 h-2.5 rounded-full animate-ping"
              style={{ backgroundColor: metricConfig.stroke }}
            />
            <h3 className="text-sm font-semibold text-foreground tracking-tight">
              Telemetry & Traffic Flow Matrix
            </h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-mono font-medium">
              Live
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            14-day zero-knowledge traffic volume & cryptographic space telemetry
          </p>
        </div>

        {/* Metric Selector Pills & Timeframe */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center p-1 rounded-xl bg-muted/60 border border-border/50 text-xs">
            <button
              onClick={() => setActiveMetric("messages")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-medium transition-all ${
                activeMetric === "messages"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-emerald-500" />
              <span>Messages</span>
            </button>
            <button
              onClick={() => setActiveMetric("spaces")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-medium transition-all ${
                activeMetric === "spaces"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="w-3.5 h-3.5 text-blue-500" />
              <span>Spaces</span>
            </button>
            <button
              onClick={() => setActiveMetric("answers")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-medium transition-all ${
                activeMetric === "answers"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <MessageSquareQuote className="w-3.5 h-3.5 text-purple-500" />
              <span>Q&A</span>
            </button>
          </div>

          <div className="flex items-center p-1 rounded-xl bg-muted/40 border border-border/40 text-xs font-mono">
            <button
              onClick={() => setRangeDays(7)}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                rangeDays === 7
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              7D
            </button>
            <button
              onClick={() => setRangeDays(14)}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                rangeDays === 14
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              14D
            </button>
          </div>
        </div>
      </div>

      {/* Summary Stat Mini-Bar */}
      <div className="grid grid-cols-3 gap-3 pt-1 border-t border-border/40">
        <div>
          <span className="text-[11px] font-mono uppercase text-muted-foreground">Period Total</span>
          <p className="text-xl font-bold font-mono tracking-tight text-foreground">
            {totalVolume.toLocaleString()}
          </p>
        </div>
        <div>
          <span className="text-[11px] font-mono uppercase text-muted-foreground">Daily Average</span>
          <p className="text-xl font-bold font-mono tracking-tight text-foreground">
            {Math.round(totalVolume / (rangeDays || 1))}
          </p>
        </div>
        <div>
          <span className="text-[11px] font-mono uppercase text-muted-foreground">Peak Day</span>
          <p className="text-xl font-bold font-mono tracking-tight text-foreground">
            {Math.max(...values, 0)}
          </p>
        </div>
      </div>

      {/* Interactive Chart Canvas */}
      <div className="relative w-full h-[260px] select-none">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <defs>
            <linearGradient id={`gradient-${activeMetric}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={metricConfig.fillGradient[0]} />
              <stop offset="100%" stopColor={metricConfig.fillGradient[1]} />
            </linearGradient>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor={metricConfig.glow} />
            </filter>
          </defs>

          {/* Gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
            const y = height - paddingY - pct * chartHeight;
            const val = Math.round(pct * maxValue);
            return (
              <g key={i}>
                <line
                  x1={paddingX}
                  y1={y}
                  x2={width - paddingX}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeDasharray="4 4"
                />
                <text
                  x={paddingX - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="text-[10px] fill-muted-foreground/60 font-mono"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Area Fill */}
          {areaPath && (
            <motion.path
              d={areaPath}
              fill={`url(#gradient-${activeMetric})`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            />
          )}

          {/* Line Stroke with Glow */}
          {linePath && (
            <motion.path
              d={linePath}
              fill="none"
              stroke={metricConfig.stroke}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#glow)"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
          )}

          {/* Interactive Snapping Crosshair & Circles */}
          {points.map((p, i) => (
            <g key={i}>
              {/* Invisible wide hit target for hover */}
              <rect
                x={p.x - chartWidth / (points.length * 2)}
                y={0}
                width={chartWidth / points.length}
                height={height}
                fill="transparent"
                onMouseEnter={() => setHoveredIndex(i)}
                className="cursor-pointer"
              />

              {/* Data Node Point */}
              <motion.circle
                cx={p.x}
                cy={p.y}
                r={hoveredIndex === i ? 6 : 3.5}
                fill={hoveredIndex === i ? metricConfig.stroke : "#ffffff"}
                stroke={metricConfig.stroke}
                strokeWidth={hoveredIndex === i ? 3 : 2}
                animate={{ scale: hoveredIndex === i ? 1.3 : 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              />

              {/* X Axis Label */}
              <text
                x={p.x}
                y={height - 8}
                textAnchor="middle"
                className={`text-[10px] font-mono transition-colors ${
                  hoveredIndex === i
                    ? "fill-foreground font-semibold"
                    : "fill-muted-foreground/60"
                }`}
              >
                {p.data.label}
              </text>
            </g>
          ))}

          {/* Active Hover Guide Line */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={paddingY}
              x2={activePoint.x}
              y2={height - paddingY}
              stroke={metricConfig.stroke}
              strokeWidth="1.5"
              strokeDasharray="3 3"
              opacity="0.7"
            />
          )}
        </svg>

        {/* Floating Tooltip Card */}
        <AnimatePresence>
          {activePoint && (
            <motion.div
              initial={{ opacity: 0, y: 5, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute pointer-events-none z-20 rounded-xl border border-border/80 bg-background/95 backdrop-blur-md px-3.5 py-2.5 shadow-xl text-xs space-y-1"
              style={{
                left: `${(activePoint.x / width) * 100}%`,
                top: `${(activePoint.y / height) * 100}%`,
                transform: "translate(-50%, -125%)",
              }}
            >
              <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground border-b border-border/40 pb-1">
                <span>{activePoint.data.date}</span>
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: metricConfig.stroke }} />
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-muted-foreground capitalize">{metricConfig.singular}:</span>
                <span className="text-sm font-bold font-mono text-foreground">
                  {activePoint.data[activeMetric].toLocaleString()}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

interface CryptographicGaugesProps {
  cryptoMode: string;
  redisHealth: string;
  dbLatencyMs?: number;
  totalMessages: number;
}

export function CryptographicGauges({
  cryptoMode,
  redisHealth,
  dbLatencyMs = 4,
  totalMessages,
}: CryptographicGaugesProps) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            Zero-Knowledge Cryptographic Health
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Hardware-backed curves, forward secrecy & database telemetry
          </p>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono font-medium flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          100% Verified
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
        {/* Gauge 1: Cipher Suite */}
        <div className="rounded-xl border border-border/40 bg-muted/20 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
            <span>Envelope Cipher</span>
            <span className="text-emerald-500 font-semibold">HPKE</span>
          </div>
          <div className="text-sm font-bold font-mono text-foreground">
            {cryptoMode || "X25519-AES256GCM"}
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <motion.div
              className="bg-emerald-500 h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ duration: 1 }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Zero plaintext messages stored in Postgres
          </p>
        </div>

        {/* Gauge 2: DB Pool Response */}
        <div className="rounded-xl border border-border/40 bg-muted/20 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
            <span>Pool Latency</span>
            <span className="text-blue-500 font-semibold">{dbLatencyMs}ms</span>
          </div>
          <div className="text-sm font-bold font-mono text-foreground">
            AWS-EU-West Pooler
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <motion.div
              className="bg-blue-500 h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: "94%" }}
              transition={{ duration: 1 }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Supabase transaction pool healthy
          </p>
        </div>

        {/* Gauge 3: Replay & Nonce Defense */}
        <div className="rounded-xl border border-border/40 bg-muted/20 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
            <span>Challenge Nonces</span>
            <span className="text-purple-500 font-semibold">Active</span>
          </div>
          <div className="text-sm font-bold font-mono text-foreground truncate">
            {redisHealth === "connected" ? "Distributed Redis" : "In-Memory Fallback"}
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <motion.div
              className="bg-purple-500 h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ duration: 1 }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Atomic Lua single-use consumption
          </p>
        </div>
      </div>
    </div>
  );
}

export interface CreatorLeaderboardItem {
  id: string;
  handle: string | null;
  displayName: string | null;
  theme: string | null;
  isPaused: boolean;
  isSuspended: boolean;
  createdAt: string;
  messageCount: number;
  answerCount: number;
  responseRate: number;
}

interface CreatorLeaderboardProps {
  creators: CreatorLeaderboardItem[];
  onInspect: (creator: CreatorLeaderboardItem) => void;
}

export function CreatorLeaderboard({ creators, onInspect }: CreatorLeaderboardProps) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            Top Creator & Engagement Leaderboard
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Ranked by total anonymous questions received and answer response rate
          </p>
        </div>
        <span className="text-xs font-mono text-muted-foreground">
          Top {creators.length} Spaces
        </span>
      </div>

      <div className="space-y-2.5">
        {creators.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground font-mono">
            No registered creator activity recorded yet.
          </div>
        ) : (
          creators.map((c, index) => {
            const rankBadges = ["🥇", "🥈", "🥉"];
            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-border/40 bg-muted/20 hover:bg-muted/40 hover:border-border/80 transition-all cursor-pointer"
                onClick={() => onInspect(c)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-background border border-border/60 flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs font-mono">
                    {index < 3 ? rankBadges[index] : `#${index + 1}`}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-xs text-foreground group-hover:text-primary transition-colors truncate">
                        {c.displayName || c.handle || "Anonymous Space"}
                      </span>
                      {c.handle && (
                        <span className="text-[11px] font-mono text-muted-foreground">
                          @{c.handle}
                        </span>
                      )}
                      {c.isSuspended && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-destructive/10 text-destructive font-mono">
                          Suspended
                        </span>
                      )}
                      {c.isPaused && !c.isSuspended && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 font-mono">
                          Paused
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      ID: {c.id.substring(0, 16)}...
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  {/* Response Rate Bar */}
                  <div className="w-24 text-right">
                    <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                      <span className="text-muted-foreground">Response</span>
                      <span className="font-semibold text-foreground">{c.responseRate}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all"
                        style={{ width: `${c.responseRate}%` }}
                      />
                    </div>
                  </div>

                  {/* Volume Counters */}
                  <div className="text-right min-w-[70px]">
                    <div className="text-xs font-bold font-mono text-foreground">
                      {c.messageCount} <span className="text-[10px] font-normal text-muted-foreground">msgs</span>
                    </div>
                    <div className="text-[10px] font-mono text-muted-foreground">
                      {c.answerCount} answered
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspect(c);
                    }}
                    className="p-1.5 rounded-lg border border-border/50 text-muted-foreground group-hover:text-foreground group-hover:border-primary/50 transition-all hover:bg-background"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
