"use client";

import React, { useState, useEffect } from "react";
import { useVault } from "@/lib/vault/vault-context";
import { signCanonicalRequest } from "@/lib/crypto/keys";
import {
  BarChart3,
  Mail,
  Star,
  Sparkles,
  MessageSquare,
  Lock,
  ShieldCheck,
  TrendingUp,
  Radio,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface AnalyticsViewProps {
  onNavigateTab?: (tab: string) => void;
}

export function AnalyticsView({ onNavigateTab }: AnalyticsViewProps) {
  const { activeSpace, status } = useVault();
  const isLocked = status === "locked";
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalMessages: 0,
    unreadMessages: 0,
    starredMessages: 0,
    repliedMessages: 0,
    publishedAnswers: 0,
    activeDrops: 0,
  });

  useEffect(() => {
    async function fetchStats() {
      if (!activeSpace || isLocked) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        // Fetch challenge
        const challengeRes = await fetch("/api/auth/challenge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ spaceId: activeSpace.spaceId }),
        });
        const challengeData = await challengeRes.json();
        if (!challengeRes.ok) return;

        // Fetch inbox messages to calculate stats
        const payload = {
          spaceId: activeSpace.spaceId,
          action: "READ_INBOX" as const,
          nonce: challengeData.nonce,
          timestamp: Date.now(),
        };

        const signature = signCanonicalRequest(
          activeSpace.signing.privateKey,
          payload
        );

        const res = await fetch("/api/inbox/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            spaceId: activeSpace.spaceId,
            signature,
            payload,
          }),
        });

        const data = await res.json();
        if (res.ok && data.messages) {
          const msgs = data.messages;
          const total = msgs.length;
          const unread = msgs.filter((m: { isRead?: boolean }) => !m.isRead).length;
          const starred = msgs.filter((m: { isStarred?: boolean }) => m.isStarred).length;
          const replied = msgs.filter((m: { reply?: unknown }) => Boolean(m.reply)).length;

          // Fetch answers & drops count
          let publishedCount = 0;
          let dropsCount = 0;
          try {
            const profileRes = await fetch(`/api/u/${activeSpace.handle}`);
            const profileData = await profileRes.json();
            if (profileData?.answers) {
              publishedCount = profileData.answers.length;
            }
            if (profileData?.activeDrops) {
              dropsCount = profileData.activeDrops.length;
            }
          } catch {}

          setStats({
            totalMessages: total,
            unreadMessages: unread,
            starredMessages: starred,
            repliedMessages: replied,
            publishedAnswers: publishedCount,
            activeDrops: dropsCount,
          });
        }
      } catch (err) {
        console.error("Failed to fetch analytics:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, [activeSpace, isLocked]);

  if (!activeSpace) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center text-muted-foreground text-sm">
        No active cryptographic space loaded.
      </div>
    );
  }

  const cards = [
    {
      title: "Encrypted Inflow",
      value: stats.totalMessages,
      description: "Total end-to-end encrypted submissions received",
      icon: Mail,
      accent: "text-primary",
    },
    {
      title: "Unread Messages",
      value: stats.unreadMessages,
      description: "Awaiting your private key decryption",
      icon: Lock,
      accent: "text-sky-400",
    },
    {
      title: "Starred Notes",
      value: stats.starredMessages,
      description: "Saved in your priority inbox",
      icon: Star,
      accent: "text-amber-400",
    },
    {
      title: "Encrypted Replies",
      value: stats.repliedMessages,
      description: "Private zero-knowledge responses delivered",
      icon: MessageSquare,
      accent: "text-emerald-400",
    },
    {
      title: "Active Drops",
      value: stats.activeDrops,
      description: "Live AMAs, polls, and feedback sessions",
      icon: Radio,
      accent: "text-fuchsia-400",
    },
    {
      title: "Public Answers",
      value: stats.publishedAnswers,
      description: "Signed Q&A answers published to your profile",
      icon: Sparkles,
      accent: "text-indigo-400",
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-6 max-w-5xl w-full mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-primary uppercase">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Space Telemetry</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Analytics & Insights
          </h1>
          <p className="text-xs text-muted-foreground">
            Zero-knowledge telemetry computed locally and server-aggregated without identity tracking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onNavigateTab && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigateTab("drops")}
                className="text-xs gap-1.5 rounded-full"
              >
                <Radio className="w-3.5 h-3.5 text-primary" />
                <span>Drops</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigateTab("studio")}
                className="text-xs gap-1.5 rounded-full"
              >
                <Layers className="w-3.5 h-3.5 text-accent" />
                <span>Studio</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Metrics Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-card/40 border border-border/50 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => {
            const IconComponent = c.icon;
            return (
              <div
                key={c.title}
                className="p-5 rounded-2xl bg-card/60 border border-border/60 space-y-3 backdrop-blur-xs hover:border-primary/40 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">{c.title}</span>
                  <div className="p-2 rounded-xl bg-secondary/50">
                    <IconComponent className={`w-4 h-4 ${c.accent}`} />
                  </div>
                </div>
                <div>
                  <div className="text-3xl font-extrabold tracking-tight font-mono text-foreground">
                    {c.value}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                    {c.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Security Health Card */}
      <div className="p-5 rounded-2xl bg-secondary/30 border border-border/60 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Cryptographic Security Guarantee</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Tellza servers never store plaintext messages. All message statistics, counts, and
          interactions are decrypted entirely client-side using your device&apos;s X25519 private key.
        </p>
        <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10px] text-muted-foreground">
          <span className="px-2 py-0.5 rounded-md bg-secondary/60 border border-border/60">
            Space: {activeSpace.spaceId}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-secondary/60 border border-border/60">
            Handle: @{activeSpace.handle}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            Key Vault: Active
          </span>
        </div>
      </div>
    </div>
  );
}
