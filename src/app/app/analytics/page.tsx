"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TellzaLogo } from "@/components/tellza-logo";
import { useVault } from "@/lib/vault/vault-context";
import { signCanonicalRequest } from "@/lib/crypto/keys";
import {
  BarChart3,
  ArrowLeft,
  Mail,
  Star,
  Sparkles,
  MessageSquare,
  Lock,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

export default function AnalyticsPage() {
  const router = useRouter();
  const { activeSpace, status } = useVault();

  useEffect(() => {
    if (activeSpace) {
      router.replace(`/app/${activeSpace.spaceId}/inbox?tab=analytics`);
    }
  }, [activeSpace, router]);
  const isLocked = status === "locked";
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalMessages: 0,
    unreadMessages: 0,
    starredMessages: 0,
    repliedMessages: 0,
    publishedAnswers: 0,
  });

  useEffect(() => {
    async function fetchStats() {
      if (!activeSpace || isLocked) {
        setLoading(false);
        return;
      }

      try {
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

          // Fetch answers
          let publishedCount = 0;
          try {
            const answersRes = await fetch(`/api/u/${activeSpace.handle}`);
            const answersData = await answersRes.json();
            if (answersData && answersData.answers) {
              publishedCount = answersData.answers.length;
            }
          } catch {}

          setStats({
            totalMessages: total,
            unreadMessages: unread,
            starredMessages: starred,
            repliedMessages: replied,
            publishedAnswers: publishedCount,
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
      <div className="min-h-screen flex items-center justify-center p-4 bg-background text-foreground text-sm">
        No active space identity loaded.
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
      description: "Saved in your encrypted priority feed",
      icon: Star,
      accent: "text-amber-400",
    },
    {
      title: "Encrypted Replies",
      value: stats.repliedMessages,
      description: "Replies delivered to anonymous sender return keys",
      icon: MessageSquare,
      accent: "text-blue-400",
    },
    {
      title: "Published Q&A Cards",
      value: stats.publishedAnswers,
      description: "Signed answers shared publicly with link kits",
      icon: Sparkles,
      accent: "text-purple-400",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Header */}
      <header className="h-14 border-b border-border/60 bg-card/60 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <Link
            href={`/app/${activeSpace.spaceId}/inbox`}
            className="flex items-center gap-2 p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <TellzaLogo size={32} />
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm tracking-tight">Privacy Analytics</span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              @{activeSpace.handle}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-primary" />
            <span>Activity & Privacy Metrics</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Zero-knowledge statistics calculated client-side from your decrypted metadata.
          </p>
        </div>

        {/* Highlight Card */}
        <div className="p-5 rounded-2xl bg-gradient-to-r from-primary/10 via-card to-card border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary uppercase font-mono tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Zero-Tracker Architecture</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
              Tellza does not store or track IP addresses, browser cookies, device fingerprints, or message plaintext.
              These counts are aggregated locally on your device.
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xs text-muted-foreground font-mono">Response Rate</div>
            <div className="text-xl font-bold font-mono text-foreground">
              {stats.totalMessages > 0
                ? `${Math.round((stats.repliedMessages / stats.totalMessages) * 100)}%`
                : "0%"}
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.title}
                className="p-5 rounded-2xl bg-card border border-border/70 hover:border-border transition-all space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground uppercase font-mono tracking-wider">
                    {c.title}
                  </span>
                  <Icon className={`w-4 h-4 ${c.accent}`} />
                </div>
                <div className="text-3xl font-bold font-mono tracking-tight text-foreground">
                  {loading ? "..." : c.value}
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {c.description}
                </p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
