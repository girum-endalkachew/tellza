"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Radio,
  Sparkles,
  AlertTriangle,
  Info,
  CheckCircle2,
  Wrench,
  Send,
  Eye,
  History,
  Trash2,
  ExternalLink,
  RefreshCw,
  Power,
  Layers,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";
import type { BroadcastAnnouncement } from "@/lib/admin/system-controls";

interface BroadcastHistoryItem {
  id: string;
  action: string;
  reason: string;
  createdAt: string;
  announcement?: BroadcastAnnouncement;
}

export default function AdminBroadcastsPage() {
  const [activeBroadcast, setActiveBroadcast] = useState<BroadcastAnnouncement | null>(null);
  const [history, setHistory] = useState<BroadcastHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<"info" | "warning" | "celebration" | "maintenance">("info");
  const [isActive, setIsActive] = useState(false);
  const [actionLabel, setActionLabel] = useState("");
  const [actionUrl, setActionUrl] = useState("");

  const fetchBroadcasts = async () => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/broadcasts`);
      if (res.ok) {
        const data = await res.json();
        setActiveBroadcast(data.active);
        setHistory(data.history || []);

        if (data.active) {
          setTitle(data.active.title || "");
          setMessage(data.active.message || "");
          setType(data.active.type || "info");
          setIsActive(data.active.isActive || false);
          setActionLabel(data.active.actionLabel || "");
          setActionUrl(data.active.actionUrl || "");
        }
      }
    } catch (err) {
      console.error("Failed to load broadcasts:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBroadcasts();
  }, []);

  const handleSaveBroadcast = async () => {
    setSubmitting(true);
    setSuccessToast(null);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/broadcasts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          message,
          type,
          isActive,
          actionLabel: actionLabel.trim() || undefined,
          actionUrl: actionUrl.trim() || undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setActiveBroadcast(data.broadcast);
        setSuccessToast(
          isActive
            ? "Broadcast pushed LIVE across all Tellza visitor sessions!"
            : "Broadcast banner deactivated successfully."
        );
        fetchBroadcasts();
      }
    } catch (err) {
      console.error("Failed to save broadcast:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/broadcasts`, { method: "DELETE" });
      if (res.ok) {
        setIsActive(false);
        setActiveBroadcast((prev) => (prev ? { ...prev, isActive: false } : null));
        setSuccessToast("Banner taken down.");
        fetchBroadcasts();
      }
    } catch (err) {
      console.error("Failed to deactivate broadcast:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestoreFromHistory = (item: BroadcastAnnouncement) => {
    setTitle(item.title);
    setMessage(item.message);
    setType(item.type);
    setIsActive(true);
    setActionLabel(item.actionLabel || "");
    setActionUrl(item.actionUrl || "");
    setSuccessToast("Restored template into composer! Click 'Push Broadcast' to activate.");
  };

  const typeStyles = {
    info: {
      bg: "bg-blue-500/10 border-blue-500/30 text-blue-400",
      icon: Info,
      badge: "bg-blue-500/20 text-blue-400 border-blue-500/40",
      glow: "border-blue-500/40 shadow-[0_0_20px_rgba(59,130,246,0.15)]",
    },
    warning: {
      bg: "bg-amber-500/10 border-amber-500/30 text-amber-400",
      icon: AlertTriangle,
      badge: "bg-amber-500/20 text-amber-400 border-amber-500/40",
      glow: "border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.15)]",
    },
    celebration: {
      bg: "bg-purple-500/10 border-purple-500/30 text-purple-400",
      icon: Sparkles,
      badge: "bg-purple-500/20 text-purple-400 border-purple-500/40",
      glow: "border-purple-500/40 shadow-[0_0_20px_rgba(168,85,247,0.15)]",
    },
    maintenance: {
      bg: "bg-rose-500/10 border-rose-500/30 text-rose-400",
      icon: Wrench,
      badge: "bg-rose-500/20 text-rose-400 border-rose-500/40",
      glow: "border-rose-500/40 shadow-[0_0_20px_rgba(244,63,94,0.15)]",
    },
  };

  const CurrentIcon = typeStyles[type].icon;

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-primary font-bold uppercase">
              Operations & Public Comms
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            Global Broadcast Announcements
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Push real-time system notices, maintenance alerts, or product celebrations across Tellza.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border bg-card/70 backdrop-blur-md">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                activeBroadcast?.isActive ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground/40"
              }`}
            />
            <span className="text-xs font-mono font-medium">
              {activeBroadcast?.isActive ? "Banner Live" : "No Active Banner"}
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchBroadcasts}
            className="rounded-xl text-xs gap-1.5 border-border/80 bg-card/50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync</span>
          </Button>
        </div>
      </div>

      {/* Success Notification Banner */}
      <AnimatePresence>
        {successToast && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center justify-between shadow-sm"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-medium">{successToast}</span>
            </div>
            <button
              onClick={() => setSuccessToast(null)}
              className="text-emerald-400 hover:text-emerald-300 font-bold px-2 py-0.5"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WYSIWYG Live Banner Preview */}
      <div className="rounded-2xl border border-border/70 bg-card/70 backdrop-blur-xl p-6 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Eye className="w-4 h-4 text-primary" />
            Live Visitor Preview (How it renders on public spaces)
          </span>
          <span className={`text-[10px] px-2 py-0.5 rounded-md font-mono border ${typeStyles[type].badge}`}>
            {type.toUpperCase()}
          </span>
        </div>

        {/* The simulated banner */}
        <motion.div
          key={`${type}-${title}`}
          initial={{ opacity: 0.8, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`p-4 rounded-2xl border ${typeStyles[type].bg} ${typeStyles[type].glow} flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all`}
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-background/50 border border-border/40 shrink-0 mt-0.5">
              <CurrentIcon className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <h4 className="text-sm font-bold text-foreground">
                {title || "Broadcast Headline Appears Here"}
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {message || "The announcement body text will be visible to all visitors and creators right here."}
              </p>
            </div>
          </div>

          {actionLabel && (
            <div className="shrink-0 flex items-center gap-2 self-start sm:self-center">
              <span className="px-3.5 py-1.5 rounded-xl bg-background text-foreground border border-border text-xs font-semibold flex items-center gap-1.5 shadow-xs">
                <span>{actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          )}
        </motion.div>
      </div>

      {/* 2-Column: Composer & Presets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Banner Composer Form */}
        <div className="lg:col-span-2 rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-border/40 pb-4">
            <div>
              <h3 className="text-base font-bold text-foreground tracking-tight flex items-center gap-2">
                <Radio className="w-4 h-4 text-primary" />
                Broadcast Composer
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Customize content, audience, and action links
              </p>
            </div>

            {/* Live Toggle */}
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold text-foreground">
                {isActive ? "Status: Live" : "Status: Inactive"}
              </span>
              <button
                type="button"
                onClick={() => setIsActive(!isActive)}
                className={`w-12 h-6 rounded-full transition-colors p-1 cursor-pointer relative ${
                  isActive ? "bg-emerald-500" : "bg-muted"
                }`}
              >
                <motion.div
                  className="w-4 h-4 rounded-full bg-white shadow-xs"
                  animate={{ x: isActive ? 24 : 0 }}
                  transition={{ type: "spring", stiffness: 450, damping: 30 }}
                />
              </button>
            </div>
          </div>

          {/* Theme Style Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              Style Preset
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { key: "info", label: "Information", icon: Info, color: "text-blue-400" },
                  { key: "celebration", label: "Celebration", icon: Sparkles, color: "text-purple-400" },
                  { key: "warning", label: "Warning Alert", icon: AlertTriangle, color: "text-amber-400" },
                  { key: "maintenance", label: "Maintenance", icon: Wrench, color: "text-rose-400" },
                ] as const
              ).map((preset) => {
                const Icon = preset.icon;
                const isSelected = type === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => setType(preset.key)}
                    className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2.5 transition-all cursor-pointer ${
                      isSelected
                        ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                        : "border-border/60 bg-muted/20 hover:bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${preset.color}`} />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Headline Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              Headline Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Scheduled Network Upgrade / Tellza v2.0 Released!"
              className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Message Body */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              Message Body
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a clear, concise notice explaining what visitors or creators need to know..."
              className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>

          {/* Action Link Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                Button Label (Optional)
              </label>
              <input
                type="text"
                value={actionLabel}
                onChange={(e) => setActionLabel(e.target.value)}
                placeholder="e.g. Learn More / View Status"
                className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                Destination URL (Optional)
              </label>
              <input
                type="text"
                value={actionUrl}
                onChange={(e) => setActionUrl(e.target.value)}
                placeholder="https://... or /safety"
                className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {/* Save & Deactivate Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border/40">
            {activeBroadcast?.isActive ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDeactivate}
                disabled={submitting}
                className="rounded-xl text-xs text-rose-500 hover:text-rose-400 border-rose-500/30 hover:bg-rose-500/10 cursor-pointer"
              >
                <Power className="w-3.5 h-3.5 mr-1" />
                <span>Take Down Banner</span>
              </Button>
            ) : (
              <div />
            )}

            <Button
              size="sm"
              onClick={handleSaveBroadcast}
              disabled={submitting || !title.trim()}
              className="rounded-xl text-xs gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-5 cursor-pointer shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isActive ? "Push Broadcast Live" : "Save Draft"}</span>
            </Button>
          </div>
        </div>

        {/* Right Col: Quick Broadcast Templates */}
        <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-6 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-foreground tracking-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              Quick Templates
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              1-click presets for common platform announcements
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                title: "Maintenance Notice",
                msg: "We are performing scheduled maintenance on our encrypted database pooler. Traffic is unaffected.",
                type: "maintenance" as const,
                label: "Status Page",
                url: "/portal-9x2k/health",
              },
              {
                title: "Anonymous Story Drops are Live!",
                msg: "Launch interactive AMA prompts and polls on your Instagram or TikTok stories now.",
                type: "celebration" as const,
                label: "Try Drops",
                url: "/drops",
              },
              {
                title: "Enhanced Zero-Knowledge Security",
                msg: "All messages now utilize post-quantum resistant nonce verification.",
                type: "info" as const,
                label: "Read Docs",
                url: "/safety",
              },
            ].map((tpl) => (
              <div
                key={tpl.title}
                onClick={() => {
                  setTitle(tpl.title);
                  setMessage(tpl.msg);
                  setType(tpl.type);
                  setActionLabel(tpl.label);
                  setActionUrl(tpl.url);
                }}
                className="p-3.5 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/40 transition-all cursor-pointer group space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-foreground group-hover:text-primary transition-colors">
                    {tpl.title}
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase">
                    {tpl.type}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-2">
                  {tpl.msg}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Broadcast History Table */}
      <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-foreground tracking-tight flex items-center gap-2">
              <History className="w-4 h-4 text-primary" />
              Announcement Audit History
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Chronological log of past broadcasts pushed to production
            </p>
          </div>
          <span className="text-xs font-mono text-muted-foreground">
            {history.length} records logged
          </span>
        </div>

        {history.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No previous broadcast logs recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {history.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                        item.action === "ACTIVATE_BROADCAST"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {item.action}
                    </span>
                    <span className="font-semibold text-foreground">
                      {item.announcement?.title || item.reason}
                    </span>
                  </div>
                  {item.announcement?.message && (
                    <p className="text-muted-foreground text-[11px] line-clamp-1">
                      {item.announcement.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                  {item.announcement && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRestoreFromHistory(item.announcement!)}
                      className="text-xs text-primary hover:text-primary/80 h-7 px-2.5 rounded-lg"
                    >
                      Reuse Template
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
