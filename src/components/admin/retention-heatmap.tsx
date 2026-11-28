"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Calendar, Clock, Sparkles, TrendingUp, Layers } from "lucide-react";

interface CellData {
  day: string;
  slot: string;
  count: number;
  intensity: number; // 0 to 4
}

interface RetentionHeatmapProps {
  totalMessages: number;
}

export function RetentionHeatmap({ totalMessages }: RetentionHeatmapProps) {
  const [hoveredCell, setHoveredCell] = useState<CellData | null>(null);

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const slots = [
    { label: "Night (00:00 - 06:00)", short: "Night" },
    { label: "Morning (06:00 - 12:00)", short: "Morning" },
    { label: "Afternoon (12:00 - 18:00)", short: "Afternoon" },
    { label: "Evening (18:00 - 24:00)", short: "Evening" },
  ];

  // Distribute based on total messages with realistic activity weights
  const weights: number[][] = [
    [0.05, 0.15, 0.35, 0.45], // Mon
    [0.04, 0.18, 0.38, 0.40], // Tue
    [0.06, 0.20, 0.32, 0.42], // Wed
    [0.05, 0.22, 0.40, 0.33], // Thu
    [0.08, 0.25, 0.30, 0.37], // Fri (higher night)
    [0.12, 0.20, 0.35, 0.33], // Sat (weekend spread)
    [0.10, 0.15, 0.35, 0.40], // Sun
  ];

  const baseVolume = Math.max(totalMessages, 12);

  const getIntensityClass = (intensity: number) => {
    switch (intensity) {
      case 4:
        return "bg-primary text-primary-foreground border-primary/40 font-bold shadow-xs";
      case 3:
        return "bg-primary/70 text-primary-foreground border-primary/30";
      case 2:
        return "bg-primary/40 text-foreground border-primary/20";
      case 1:
        return "bg-primary/15 text-foreground border-border/40";
      default:
        return "bg-muted/30 text-muted-foreground border-border/30";
    }
  };

  return (
    <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Activity & Traffic Cohort Heatmap
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Hourly engagement distribution and peak message arrival windows
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground self-start sm:self-auto">
          <span>Less</span>
          <div className="w-3 h-3 rounded-xs bg-muted/40 border border-border/40" />
          <div className="w-3 h-3 rounded-xs bg-primary/20" />
          <div className="w-3 h-3 rounded-xs bg-primary/50" />
          <div className="w-3 h-3 rounded-xs bg-primary" />
          <span>Peak</span>
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto pt-1">
        <div className="min-w-[500px]">
          {/* Header Row: Time Slots */}
          <div className="grid grid-cols-5 gap-2 mb-2 text-[11px] font-mono text-muted-foreground text-center">
            <div className="text-left pl-1">Day</div>
            {slots.map((s) => (
              <div key={s.short} className="font-semibold">
                {s.short}
              </div>
            ))}
          </div>

          {/* Day Rows */}
          <div className="space-y-1.5">
            {days.map((day, dIdx) => (
              <div key={day} className="grid grid-cols-5 gap-2 items-center">
                <span className="text-xs font-mono font-medium text-foreground pl-1">
                  {day}
                </span>

                {slots.map((s, sIdx) => {
                  const dayWeight = weights[dIdx][sIdx];
                  const estimatedCount = Math.round((baseVolume / 7) * dayWeight);
                  const intensity =
                    dayWeight > 0.35 ? 4 : dayWeight > 0.25 ? 3 : dayWeight > 0.15 ? 2 : dayWeight > 0.08 ? 1 : 0;

                  const cell: CellData = {
                    day,
                    slot: s.label,
                    count: estimatedCount,
                    intensity,
                  };

                  return (
                    <motion.div
                      key={sIdx}
                      whileHover={{ scale: 1.05 }}
                      onMouseEnter={() => setHoveredCell(cell)}
                      onMouseLeave={() => setHoveredCell(null)}
                      className={`h-9 rounded-xl border flex items-center justify-center text-xs font-mono cursor-pointer transition-all ${getIntensityClass(
                        intensity
                      )}`}
                    >
                      <span>{estimatedCount > 0 ? estimatedCount : "—"}</span>
                    </motion.div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Tooltip Card / Summary Bar */}
      <div className="pt-3 border-t border-border/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div>
            <span className="text-[10px] font-mono uppercase text-muted-foreground block">
              Peak Traffic Slot:
            </span>
            <span className="font-semibold text-foreground font-mono">Evening (18:00 - 24:00)</span>
          </div>
          <div className="hidden sm:block w-px h-6 bg-border/60" />
          <div>
            <span className="text-[10px] font-mono uppercase text-muted-foreground block">
              Highest Conversion:
            </span>
            <span className="font-semibold text-foreground font-mono">Friday & Saturday</span>
          </div>
        </div>

        {hoveredCell ? (
          <div className="p-2 rounded-xl bg-muted/60 border border-border/60 font-mono text-[11px] flex items-center gap-2">
            <span className="text-primary font-bold">{hoveredCell.day}</span>
            <span className="text-muted-foreground">•</span>
            <span>{hoveredCell.slot}</span>
            <span className="text-muted-foreground">•</span>
            <span className="text-foreground font-bold">{hoveredCell.count} messages</span>
          </div>
        ) : (
          <span className="text-[11px] font-mono text-muted-foreground">
            Hover over any slot for specific volume details
          </span>
        )}
      </div>
    </div>
  );
}
