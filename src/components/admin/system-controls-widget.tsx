"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Megaphone,
  Radio,
  Power,
  Sparkles,
  CheckCircle2,
  XCircle,
  Loader2,
  Sliders,
  ExternalLink,
  Info,
  PartyPopper,
  Wrench,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";
import type {
  SystemControlsState,
  BroadcastAnnouncement,
} from "@/lib/admin/system-controls";

interface SystemControlsWidgetProps {
  controls: SystemControlsState;
  broadcast: BroadcastAnnouncement;
  onControlsUpdated: (newControls: SystemControlsState) => void;
  onBroadcastUpdated: (newBroadcast: BroadcastAnnouncement) => void;
}

export function SystemControlsWidget({
  controls,
  broadcast,
  onControlsUpdated,
  onBroadcastUpdated,
}: SystemControlsWidgetProps) {
  const [updatingField, setUpdatingField] = useState<string | null>(null);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);

  // Broadcast composer state
  const [draftTitle, setDraftTitle] = useState(broadcast.title || "");
  const [draftMessage, setDraftMessage] = useState(broadcast.message || "");
  const [draftType, setDraftType] = useState<"info" | "warning" | "celebration" | "maintenance">(
    broadcast.type || "info"
  );
  const [draftActionLabel, setDraftActionLabel] = useState(broadcast.actionLabel || "");
  const [draftActionUrl, setDraftActionUrl] = useState(broadcast.actionUrl || "");
  const [isSubmittingBroadcast, setIsSubmittingBroadcast] = useState(false);

  const toggleControl = async (field: keyof SystemControlsState) => {
    setUpdatingField(field);
    const nextVal = !controls[field];
    try {
      const res = await fetch(`${ADMIN_API_PATH}/controls`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_controls",
          controls: { [field]: nextVal },
          reason: `Admin toggled ${String(field)} to ${nextVal}`,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onControlsUpdated(data.controls);
      }
    } catch (err) {
      console.error("Failed to toggle control:", err);
    } finally {
      setUpdatingField(null);
    }
  };

  const handleSaveBroadcast = async (activeState: boolean) => {
    setIsSubmittingBroadcast(true);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/controls`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_broadcast",
          broadcast: {
            title: draftTitle.trim() || "System Announcement",
            message: draftMessage.trim(),
            type: draftType,
            isActive: activeState,
            actionLabel: draftActionLabel.trim() || undefined,
            actionUrl: draftActionUrl.trim() || undefined,
          },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onBroadcastUpdated(data.broadcast);
        setShowBroadcastModal(false);
      }
    } catch (err) {
      console.error("Failed to save broadcast:", err);
    } finally {
      setIsSubmittingBroadcast(false);
    }
  };

  const applyPreset = (preset: {
    title: string;
    message: string;
    type: "info" | "warning" | "celebration" | "maintenance";
    label?: string;
    url?: string;
  }) => {
    setDraftTitle(preset.title);
    setDraftMessage(preset.message);
    setDraftType(preset.type);
    setDraftActionLabel(preset.label || "");
    setDraftActionUrl(preset.url || "");
  };

  const typeConfig = {
    info: { icon: Info, color: "text-blue-500", bg: "bg-blue-500/10", border: "border-blue-500/30" },
    warning: { icon: AlertTriangle, color: "text-amber-500", bg: "bg-amber-500/10", border: "border-amber-500/30" },
    celebration: { icon: PartyPopper, color: "text-purple-500", bg: "bg-purple-500/10", border: "border-purple-500/30" },
    maintenance: { icon: Wrench, color: "text-rose-500", bg: "bg-rose-500/10", border: "border-rose-500/30" },
  }[broadcast.type || "info"];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* 1. Emergency Kill-Switches Control Room */}
      <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
              <Power className="w-4 h-4 text-primary" />
              Platform Emergency Kill-Switches
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Instant cluster overrides to mitigate active spam attacks or service degradation
            </p>
          </div>
          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
            Zero-Downtime
          </span>
        </div>

        <div className="space-y-2.5 pt-1">
          {/* Switch 1: Registration Lockdown */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-border/40 bg-muted/20">
            <div className="space-y-0.5 pr-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Lockdown New Registrations
                </span>
                {controls.lockdownRegistration && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-destructive/15 text-destructive font-mono font-bold">
                    Active Lock
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Rejects new Ed25519 space initialization requests temporarily
              </p>
            </div>

            <button
              disabled={updatingField === "lockdownRegistration"}
              onClick={() => toggleControl("lockdownRegistration")}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                controls.lockdownRegistration ? "bg-destructive" : "bg-muted"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  controls.lockdownRegistration ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Switch 2: Message Ingestion Pause */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-border/40 bg-muted/20">
            <div className="space-y-0.5 pr-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Pause Message Ingestion
                </span>
                {controls.pauseMessageIngestion && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/15 text-amber-500 font-mono font-bold">
                    Ingestion Throttled
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Rejects anonymous envelope submissions across all spaces
              </p>
            </div>

            <button
              disabled={updatingField === "pauseMessageIngestion"}
              onClick={() => toggleControl("pauseMessageIngestion")}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                controls.pauseMessageIngestion ? "bg-amber-500" : "bg-muted"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  controls.pauseMessageIngestion ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Switch 3: Maintenance Banner Mode */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-border/40 bg-muted/20">
            <div className="space-y-0.5 pr-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Scheduled Maintenance Mode
                </span>
                {controls.maintenanceMode && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-500/15 text-blue-500 font-mono font-bold">
                    Banner Active
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Informs creators of scheduled cryptographic upgrades
              </p>
            </div>

            <button
              disabled={updatingField === "maintenanceMode"}
              onClick={() => toggleControl("maintenanceMode")}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                controls.maintenanceMode ? "bg-blue-600" : "bg-muted"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  controls.maintenanceMode ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Global System Broadcast & Announcement Dispatcher */}
      <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-primary" />
                Global System Announcement Dispatcher
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Broadcast instant sticky alert banners directly across active user browsers
              </p>
            </div>

            <span
              className={`text-xs px-2.5 py-1 rounded-full font-mono font-medium flex items-center gap-1.5 ${
                broadcast.isActive
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                  : "bg-muted text-muted-foreground border border-border/40"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  broadcast.isActive ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground/50"
                }`}
              />
              {broadcast.isActive ? "Live on Client" : "Deactivated"}
            </span>
          </div>

          {/* Current Broadcast Preview Card */}
          <div className={`mt-3.5 p-3.5 rounded-xl border ${typeConfig.border} ${typeConfig.bg} space-y-2`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <typeConfig.icon className={`w-4 h-4 ${typeConfig.color}`} />
                <span className="text-xs font-bold text-foreground">{broadcast.title}</span>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                {broadcast.type}
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {broadcast.message || "No announcement message set."}
            </p>
            {broadcast.actionLabel && (
              <div className="pt-1 flex items-center gap-1 text-[11px] font-semibold text-primary">
                <span>{broadcast.actionLabel}</span>
                <ExternalLink className="w-3 h-3" />
              </div>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-border/40 flex items-center justify-between">
          <span className="text-[11px] font-mono text-muted-foreground">
            {broadcast.isActive ? "Delivering to all active visitors" : "No active banner shown to users"}
          </span>

          <Button
            size="sm"
            onClick={() => {
              setDraftTitle(broadcast.title);
              setDraftMessage(broadcast.message);
              setDraftType(broadcast.type);
              setDraftActionLabel(broadcast.actionLabel || "");
              setDraftActionUrl(broadcast.actionUrl || "");
              setShowBroadcastModal(true);
            }}
            className="rounded-xl text-xs gap-1.5 font-medium"
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Compose Broadcast</span>
          </Button>
        </div>
      </div>

      {/* Broadcast Composer Modal */}
      <AnimatePresence>
        {showBroadcastModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-border rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-border/50">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-primary/10 text-primary">
                    <Megaphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">
                      Compose System Announcement
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Pushed directly to all active visitor viewports
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowBroadcastModal(false)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Presets */}
              <div>
                <span className="text-[11px] font-mono uppercase text-muted-foreground block mb-1.5">
                  Quick Presets
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={() =>
                      applyPreset({
                        title: "🚀 Tellza 2.0 Is Live",
                        message: "Enjoy private drops, instant pulse polls, and studio cards.",
                        type: "celebration",
                        label: "Explore Features",
                        url: "/drops",
                      })
                    }
                    className="text-[11px] px-2.5 py-1 rounded-lg border border-border/60 bg-muted/30 hover:bg-muted text-foreground transition-colors"
                  >
                    🎉 New Features
                  </button>
                  <button
                    onClick={() =>
                      applyPreset({
                        title: "🛠️ Scheduled Maintenance Tonight",
                        message: "Cluster database optimization scheduled from 02:00 - 02:15 UTC.",
                        type: "maintenance",
                      })
                    }
                    className="text-[11px] px-2.5 py-1 rounded-lg border border-border/60 bg-muted/30 hover:bg-muted text-foreground transition-colors"
                  >
                    🛠️ Maintenance
                  </button>
                  <button
                    onClick={() =>
                      applyPreset({
                        title: "🔒 Security Advisory: Keep Your Backup Key Safe",
                        message: "Never share your private recovery file. Tellza staff will never ask for it.",
                        type: "warning",
                      })
                    }
                    className="text-[11px] px-2.5 py-1 rounded-lg border border-border/60 bg-muted/30 hover:bg-muted text-foreground transition-colors"
                  >
                    ⚠️ Security Notice
                  </button>
                </div>
              </div>

              {/* Form Inputs */}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                    Banner Style / Tone:
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(["info", "warning", "celebration", "maintenance"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setDraftType(t)}
                        className={`p-2 rounded-xl border text-center font-mono capitalize transition-all ${
                          draftType === t
                            ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                            : "border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                    Announcement Headline:
                  </label>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="e.g. Tellza Scheduled Maintenance"
                    className="w-full px-3.5 py-2 rounded-xl bg-secondary/50 border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                    Message Body:
                  </label>
                  <textarea
                    rows={2}
                    value={draftMessage}
                    onChange={(e) => setDraftMessage(e.target.value)}
                    placeholder="Provide details visible to visitors..."
                    className="w-full px-3.5 py-2 rounded-xl bg-secondary/50 border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary text-xs resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                      Action Label (Optional):
                    </label>
                    <input
                      type="text"
                      value={draftActionLabel}
                      onChange={(e) => setDraftActionLabel(e.target.value)}
                      placeholder="e.g. Read Status"
                      className="w-full px-3.5 py-2 rounded-xl bg-secondary/50 border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                      Action Link (Optional):
                    </label>
                    <input
                      type="text"
                      value={draftActionUrl}
                      onChange={(e) => setDraftActionUrl(e.target.value)}
                      placeholder="e.g. /privacy"
                      className="w-full px-3.5 py-2 rounded-xl bg-secondary/50 border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Live Preview Card */}
              <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-1">
                <span className="text-[10px] font-mono uppercase text-primary font-bold">
                  Live Viewport Preview:
                </span>
                <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                  <span>{draftTitle || "Your Headline"}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary font-mono uppercase">
                    {draftType}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {draftMessage || "Your announcement message body will be displayed here..."}
                </p>
              </div>

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-between border-t border-border/50">
                {broadcast.isActive ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isSubmittingBroadcast}
                    onClick={() => handleSaveBroadcast(false)}
                    className="rounded-xl text-xs text-destructive border-destructive/30 hover:bg-destructive/10"
                  >
                    Deactivate Banner
                  </Button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowBroadcastModal(false)}
                    className="rounded-xl text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    disabled={isSubmittingBroadcast || !draftTitle.trim() || !draftMessage.trim()}
                    onClick={() => handleSaveBroadcast(true)}
                    className="rounded-xl text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                  >
                    {isSubmittingBroadcast ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                    ) : null}
                    Publish Live
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
