"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Key,
  ShieldAlert,
  ShieldCheck,
  Ban,
  PauseCircle,
  PlayCircle,
  ExternalLink,
  Copy,
  Check,
  User,
  Sparkles,
  Calendar,
  MessageSquareQuote,
  Mail,
  Award,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export interface CreatorDetails {
  id: string;
  handle?: string | null;
  displayName?: string | null;
  theme?: string | null;
  publicSigningKey?: string;
  isPaused: boolean;
  isSuspended: boolean;
  createdAt: string;
  messageCount: number;
  answerCount?: number;
  reportCount?: number;
}

interface CreatorInspectorDrawerProps<T extends CreatorDetails = CreatorDetails> {
  creator: T | null;
  onClose: () => void;
  onToggleSuspension: (creator: T) => Promise<void>;
  onTogglePause: (creator: T) => Promise<void>;
  onDeleteSpace?: (creator: T) => Promise<void>;
}

export function CreatorInspectorDrawer<T extends CreatorDetails = CreatorDetails>({
  creator,
  onClose,
  onToggleSuspension,
  onTogglePause,
  onDeleteSpace,
}: CreatorInspectorDrawerProps<T>) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedBadges, setSelectedBadges] = useState<string[]>(["Verified Creator"]);

  if (!creator) return null;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleAction = async (fn: (c: T) => Promise<void>) => {
    setIsUpdating(true);
    try {
      await fn(creator);
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleBadge = (badge: string) => {
    setSelectedBadges((prev) =>
      prev.includes(badge) ? prev.filter((b) => b !== badge) : [...prev, badge]
    );
  };

  const badgePresets = [
    { label: "Verified Creator", color: "bg-blue-500/10 text-blue-500 border-blue-500/30" },
    { label: "OG Space", color: "bg-purple-500/10 text-purple-500 border-purple-500/30" },
    { label: "VIP Community", color: "bg-amber-500/10 text-amber-500 border-amber-500/30" },
    { label: "Staff", color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/30" },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end">
        {/* Backdrop click */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0"
          onClick={onClose}
        />

        {/* Slide-over Drawer */}
        <motion.div
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className="relative w-full max-w-lg bg-card border-l border-border h-full shadow-2xl flex flex-col z-10 overflow-y-auto"
        >
          {/* Header */}
          <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-md border-b border-border p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-base">
                {(creator.displayName || creator.handle || "U")[0].toUpperCase()}
              </div>
              <div>
                <h3 className="font-semibold text-base text-foreground leading-tight">
                  {creator.displayName || "Anonymous Creator"}
                </h3>
                <p className="text-xs font-mono text-muted-foreground">
                  {creator.handle ? `@${creator.handle}` : "No public handle"}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="p-5 space-y-6 flex-1">
            {/* Status Pills */}
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-mono font-medium flex items-center gap-1.5 ${
                  creator.isSuspended
                    ? "bg-destructive/10 text-destructive border border-destructive/20"
                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                }`}
              >
                {creator.isSuspended ? (
                  <>
                    <Ban className="w-3.5 h-3.5" /> Suspended
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" /> Good Standing
                  </>
                )}
              </span>

              <span
                className={`text-xs px-2.5 py-1 rounded-full font-mono font-medium flex items-center gap-1.5 ${
                  creator.isPaused
                    ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                    : "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                }`}
              >
                {creator.isPaused ? (
                  <>
                    <PauseCircle className="w-3.5 h-3.5" /> Ingestion Paused
                  </>
                ) : (
                  <>
                    <PlayCircle className="w-3.5 h-3.5" /> Receiving Messages
                  </>
                )}
              </span>

              {creator.handle && (
                <a
                  href={`/u/${creator.handle}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs px-2.5 py-1 rounded-full bg-muted border border-border text-foreground hover:text-primary transition-colors flex items-center gap-1"
                >
                  <span>Visit Profile</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-border/50 bg-muted/20 p-3 text-center">
                <span className="text-[10px] font-mono uppercase text-muted-foreground">Messages</span>
                <p className="text-lg font-bold font-mono text-foreground mt-0.5">
                  {creator.messageCount || 0}
                </p>
              </div>
              <div className="rounded-xl border border-border/50 bg-muted/20 p-3 text-center">
                <span className="text-[10px] font-mono uppercase text-muted-foreground">Answered</span>
                <p className="text-lg font-bold font-mono text-foreground mt-0.5">
                  {creator.answerCount || 0}
                </p>
              </div>
              <div className="rounded-xl border border-border/50 bg-muted/20 p-3 text-center">
                <span className="text-[10px] font-mono uppercase text-muted-foreground">Reports</span>
                <p className={`text-lg font-bold font-mono mt-0.5 ${
                  (creator.reportCount || 0) > 0 ? "text-destructive" : "text-foreground"
                }`}>
                  {creator.reportCount || 0}
                </p>
              </div>
            </div>

            {/* Cryptographic Identifiers */}
            <div className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <Key className="w-4 h-4 text-primary" />
                Cryptographic Identity Fingerprint
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-[11px] font-mono text-muted-foreground">Space ID:</span>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-background border border-border/60 font-mono text-foreground mt-1">
                    <span className="truncate mr-2">{creator.id}</span>
                    <button
                      onClick={() => copyToClipboard(creator.id, "spaceId")}
                      className="text-muted-foreground hover:text-foreground shrink-0"
                    >
                      {copiedKey === "spaceId" ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {creator.publicSigningKey && (
                  <div>
                    <span className="text-[11px] font-mono text-muted-foreground">
                      Public Signing Key (Ed25519 Hex):
                    </span>
                    <div className="flex items-center justify-between p-2 rounded-lg bg-background border border-border/60 font-mono text-foreground mt-1">
                      <span className="truncate mr-2">{creator.publicSigningKey}</span>
                      <button
                        onClick={() => copyToClipboard(creator.publicSigningKey!, "signingKey")}
                        className="text-muted-foreground hover:text-foreground shrink-0"
                      >
                        {copiedKey === "signingKey" ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Badges Assigner */}
            <div className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <Award className="w-4 h-4 text-amber-500" />
                Assigned Platform Badges
              </div>
              <p className="text-xs text-muted-foreground">
                Toggle display badges rendered on this creator&apos;s public Q&A cards and profile header.
              </p>
              <div className="flex items-center gap-2 flex-wrap pt-1">
                {badgePresets.map((b) => {
                  const isAssigned = selectedBadges.includes(b.label);
                  return (
                    <button
                      key={b.label}
                      onClick={() => toggleBadge(b.label)}
                      className={`text-xs px-2.5 py-1 rounded-lg border font-mono transition-all ${
                        isAssigned
                          ? `${b.color} font-semibold shadow-xs`
                          : "bg-background/80 text-muted-foreground border-border/50 opacity-60 hover:opacity-100"
                      }`}
                    >
                      {isAssigned ? "✓ " : "+ "}
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Moderation Actions */}
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-destructive">
                <ShieldAlert className="w-4 h-4" />
                Administrative Interventions
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isUpdating}
                  onClick={() => handleAction(onToggleSuspension)}
                  className={`text-xs font-mono justify-start ${
                    creator.isSuspended
                      ? "text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/10"
                      : "text-destructive border-destructive/30 hover:bg-destructive/10"
                  }`}
                >
                  <Ban className="w-3.5 h-3.5 mr-1.5" />
                  {creator.isSuspended ? "Restore Space" : "Suspend Space"}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={isUpdating}
                  onClick={() => handleAction(onTogglePause)}
                  className="text-xs font-mono justify-start text-muted-foreground hover:text-foreground"
                >
                  {creator.isPaused ? (
                    <>
                      <PlayCircle className="w-3.5 h-3.5 mr-1.5 text-blue-500" />
                      Unpause Space
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-3.5 h-3.5 mr-1.5 text-amber-500" />
                      Pause Space
                    </>
                  )}
                </Button>
              </div>

              {onDeleteSpace && (
                <div className="pt-2 border-t border-destructive/20">
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={isUpdating}
                    onClick={() => {
                      if (confirm(`Permanently delete space ${creator.handle || creator.id}? This will erase all encrypted messages and public answers.`)) {
                        handleAction(onDeleteSpace);
                      }
                    }}
                    className="w-full text-xs font-mono justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                    Permanently Delete Space
                  </Button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
