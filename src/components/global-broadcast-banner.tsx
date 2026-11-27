"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Info, AlertTriangle, PartyPopper, Wrench, X, ExternalLink } from "lucide-react";
import Link from "next/link";

interface BroadcastData {
  id: string;
  title: string;
  message: string;
  type: "info" | "warning" | "celebration" | "maintenance";
  actionLabel?: string;
  actionUrl?: string;
}

export function GlobalBroadcastBanner() {
  const [broadcast, setBroadcast] = useState<BroadcastData | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    async function checkBroadcast() {
      try {
        const res = await fetch("/api/broadcast");
        if (res.ok) {
          const data = await res.json();
          if (data.active && data.broadcast) {
            // Check if dismissed in session storage
            const dismissedId = sessionStorage.getItem("tellza_dismissed_broadcast");
            if (dismissedId !== data.broadcast.id) {
              setBroadcast(data.broadcast);
            }
          }
        }
      } catch {
        // Silently ignore broadcast fetch errors
      }
    }

    checkBroadcast();
  }, []);

  const handleDismiss = () => {
    if (broadcast) {
      sessionStorage.setItem("tellza_dismissed_broadcast", broadcast.id);
    }
    setDismissed(true);
  };

  if (!broadcast || dismissed) return null;

  const styleConfig = {
    info: {
      bg: "bg-blue-600/95 dark:bg-blue-950/95",
      border: "border-blue-500/40",
      icon: Info,
      text: "text-white dark:text-blue-100",
      accent: "text-blue-200",
    },
    warning: {
      bg: "bg-amber-600/95 dark:bg-amber-950/95",
      border: "border-amber-500/40",
      icon: AlertTriangle,
      text: "text-white dark:text-amber-100",
      accent: "text-amber-200",
    },
    celebration: {
      bg: "bg-purple-600/95 dark:bg-purple-950/95",
      border: "border-purple-500/40",
      icon: PartyPopper,
      text: "text-white dark:text-purple-100",
      accent: "text-purple-200",
    },
    maintenance: {
      bg: "bg-rose-600/95 dark:bg-rose-950/95",
      border: "border-rose-500/40",
      icon: Wrench,
      text: "text-white dark:text-rose-100",
      accent: "text-rose-200",
    },
  }[broadcast.type || "info"];

  const Icon = styleConfig.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ duration: 0.3 }}
        className={`w-full ${styleConfig.bg} border-b ${styleConfig.border} backdrop-blur-md z-50 text-xs px-4 py-2.5 relative shadow-md`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <Icon className={`w-4 h-4 shrink-0 ${styleConfig.accent}`} />
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
              <span className={`font-bold ${styleConfig.text} shrink-0`}>
                {broadcast.title}
              </span>
              <span className={`hidden sm:inline ${styleConfig.accent}`}>•</span>
              <span className={`truncate text-[11px] sm:text-xs ${styleConfig.accent}`}>
                {broadcast.message}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {broadcast.actionLabel && broadcast.actionUrl && (
              <Link
                href={broadcast.actionUrl}
                className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white font-medium text-[11px] flex items-center gap-1 transition-all"
              >
                <span>{broadcast.actionLabel}</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            )}

            <button
              onClick={handleDismiss}
              aria-label="Dismiss banner"
              className="p-1 rounded-md text-white/70 hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
