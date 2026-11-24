"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useVault } from "@/lib/vault/vault-context";
import { TellzaLogo } from "@/components/tellza-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Plus,
  Radio,
  Clock,
  Users,
  Copy,
  Check,
  Share2,
  ChevronRight,
  ArrowLeft,
  Inbox,
  BarChart3,
  HelpCircle,
  MessageSquare,
  Lightbulb,
  Heart,
  Vote,
  ExternalLink,
  Layers,
  Pause,
  Play,
  XCircle,
} from "lucide-react";

interface DropItem {
  id: string;
  slug: string;
  format: "ama" | "feedback" | "impressions" | "suggestions" | "pulse";
  title: string;
  prompt: string;
  status: "live" | "paused" | "closed" | "archived" | "expired" | "cap_reached";
  durationHours: number | null;
  expiresAt: string | null;
  responseCap: number | null;
  responseCount: number;
  createdAt: string;
  shareUrl?: string;
  pulseOptions?: Array<{ id: string; label: string; voteCount: number }>;
}

export default function DropsPage() {
  const router = useRouter();
  const { status, activeSpace, spaces } = useVault();

  const [drops, setDrops] = useState<DropItem[]>([]);
  const [filter, setFilter] = useState<"all" | "live" | "paused" | "closed">("all");
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeSpace) {
      if (status !== "loading") {
        setLoading(false);
      }
      return;
    }

    async function loadDrops() {
      try {
        setLoading(true);
        const res = await fetch(`/api/drops?spaceId=${activeSpace?.spaceId}`);
        if (res.ok) {
          const data = await res.json();
          setDrops(data.drops || []);
        }
      } catch (err) {
        console.error("Failed to load drops:", err);
      } finally {
        setLoading(false);
      }
    }

    loadDrops();
  }, [activeSpace, status]);

  const copyDropLink = (drop: DropItem, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const url = `${window.location.origin}/u/${activeSpace?.handle}/drops/${drop.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(drop.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getFormatIcon = (format: string) => {
    switch (format) {
      case "ama":
        return <HelpCircle className="w-4 h-4 text-violet-500" />;
      case "feedback":
        return <MessageSquare className="w-4 h-4 text-sky-500" />;
      case "impressions":
        return <Heart className="w-4 h-4 text-amber-500" />;
      case "suggestions":
        return <Lightbulb className="w-4 h-4 text-emerald-500" />;
      case "pulse":
        return <Vote className="w-4 h-4 text-fuchsia-500" />;
      default:
        return <Sparkles className="w-4 h-4 text-primary" />;
    }
  };

  const getFormatBadge = (format: string) => {
    switch (format) {
      case "ama":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">Ask Me Anything</span>;
      case "feedback":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">Honest Feedback</span>;
      case "impressions":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">First Impressions</span>;
      case "suggestions":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">Suggestion Box</span>;
      case "pulse":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border border-fuchsia-500/20">Pulse Poll</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20">Drop</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "live":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </span>
        );
      case "paused":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <Pause className="w-3 h-3" />
            Paused
          </span>
        );
      case "closed":
      case "expired":
      case "cap_reached":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-500/10 text-zinc-500 border border-zinc-500/20">
            <XCircle className="w-3 h-3" />
            Closed
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-500/10 text-zinc-500 border border-zinc-500/20 capitalize">
            {status}
          </span>
        );
    }
  };

  const filteredDrops = drops.filter((d) => {
    if (filter === "all") return true;
    if (filter === "live") return d.status === "live";
    if (filter === "paused") return d.status === "paused";
    if (filter === "closed") return d.status === "closed" || d.status === "expired" || d.status === "cap_reached";
    return true;
  });

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Header */}
      <header className="h-16 border-b border-border/60 bg-card/65 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <Link href={activeSpace ? `/app/${activeSpace.spaceId}/inbox` : "/"} className="flex items-center gap-2">
            <TellzaLogo size={38} showText textClassName="text-xl font-bold tracking-tight" />
          </Link>
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground border-l border-border/60 pl-4">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span className="font-semibold text-foreground">Tellza Drops</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {activeSpace && (
            <Link
              href={`/app/${activeSpace.spaceId}/inbox`}
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-secondary/60 transition-colors"
            >
              <Inbox className="w-4 h-4" />
              <span className="hidden sm:inline">Inbox</span>
            </Link>
          )}
          <Link
            href="/app/studio"
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-secondary/60 transition-colors"
          >
            <Layers className="w-4 h-4" />
            <span className="hidden sm:inline">Studio</span>
          </Link>
          <ThemeToggle />
          <Link href="/app/drops/new">
            <Button size="sm" className="rounded-full px-4 h-9 gap-1.5 font-semibold text-xs shadow-sm bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="w-3.5 h-3.5" />
              <span>Create Drop</span>
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 md:p-8 space-y-6">
        {/* Banner Hero */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-primary/10 via-accent/10 to-transparent border border-border/70 backdrop-blur-xs">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-primary uppercase">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>Time-Bound Anonymous Interactions</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Tellza Drops
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
              Launch focused, temporary sessions for AMAs, constructive feedback, first impressions, and live polls without accounts.
            </p>
          </div>

          <Link href="/app/drops/new">
            <Button size="lg" className="rounded-full px-6 h-11 text-sm font-semibold gap-2 shadow-sm bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90">
              <Sparkles className="w-4 h-4" />
              <span>Launch a Drop</span>
            </Button>
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-border/50 pb-3">
          <div className="flex items-center gap-1 bg-secondary/50 p-1 rounded-full border border-border/60">
            {(["all", "live", "paused", "closed"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 text-xs font-medium rounded-full capitalize transition-all cursor-pointer ${
                  filter === tab
                    ? "bg-background text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab}
                {tab === "all" && drops.length > 0 && ` (${drops.length})`}
                {tab === "live" && ` (${drops.filter((d) => d.status === "live").length})`}
              </button>
            ))}
          </div>

          <div className="text-xs text-muted-foreground font-mono">
            {filteredDrops.length} {filteredDrops.length === 1 ? "Drop" : "Drops"}
          </div>
        </div>

        {/* Drops List */}
        {loading ? (
          <div className="py-16 text-center text-xs text-muted-foreground font-mono">
            Loading your Drops...
          </div>
        ) : filteredDrops.length === 0 ? (
          <div className="py-16 text-center space-y-4 border border-dashed border-border/80 rounded-2xl p-8 bg-card/40">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">
                {filter === "all" ? "No Drops yet" : `No ${filter} Drops`}
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {filter === "all"
                  ? "Launch your first Drop to start receiving focused, anonymous questions, feedback, or poll votes."
                  : `You don't have any Drops in the ${filter} state right now.`}
              </p>
            </div>
            {filter === "all" && (
              <Link href="/app/drops/new">
                <Button size="sm" className="rounded-full px-5 h-9 font-semibold text-xs gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Your First Drop</span>
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredDrops.map((drop) => {
                const isPulse = drop.format === "pulse";
                const capText = drop.responseCap ? `${drop.responseCount}/${drop.responseCap}` : `${drop.responseCount}`;
                const progressPct = drop.responseCap ? Math.min(100, Math.round((drop.responseCount / drop.responseCap) * 100)) : 0;

                return (
                  <motion.div
                    key={drop.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="p-5 rounded-2xl bg-card/80 border border-border/70 hover:border-border transition-all shadow-xs hover:shadow-md flex flex-col justify-between space-y-4 group"
                  >
                    <div className="space-y-3">
                      {/* Top Row: Format & Status */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {getFormatIcon(drop.format)}
                          {getFormatBadge(drop.format)}
                        </div>
                        {getStatusBadge(drop.status)}
                      </div>

                      {/* Drop Title & Prompt */}
                      <div>
                        <Link href={`/app/drops/${drop.id}`} className="block group-hover:text-primary transition-colors">
                          <h3 className="text-base font-bold text-foreground line-clamp-2 tracking-tight">
                            {drop.title}
                          </h3>
                        </Link>
                        {drop.prompt && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                            {drop.prompt}
                          </p>
                        )}
                      </div>

                      {/* Pulse Options Preview if Pulse */}
                      {isPulse && drop.pulseOptions && drop.pulseOptions.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {drop.pulseOptions.slice(0, 3).map((opt) => (
                            <div key={opt.id} className="text-[11px] flex items-center justify-between px-2.5 py-1 rounded-lg bg-secondary/60 text-muted-foreground">
                              <span className="truncate max-w-[200px]">{opt.label}</span>
                              <span className="font-mono font-semibold text-foreground text-[10px]">{opt.voteCount} votes</span>
                            </div>
                          ))}
                          {drop.pulseOptions.length > 3 && (
                            <div className="text-[10px] text-muted-foreground text-center">
                              +{drop.pulseOptions.length - 3} more options
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Bottom Metadata & Controls */}
                    <div className="pt-3 border-t border-border/40 space-y-3">
                      <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" />
                          <span>{capText} responses</span>
                        </div>
                        {drop.expiresAt ? (
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              {new Date(drop.expiresAt) > new Date()
                                ? `Expires ${new Date(drop.expiresAt).toLocaleDateString([], { month: "short", day: "numeric" })}`
                                : "Expired"}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-muted-foreground/70">No expiration</span>
                        )}
                      </div>

                      {drop.responseCap && (
                        <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-primary h-full transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={(e) => copyDropLink(drop, e)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary/60 hover:bg-secondary text-xs font-medium text-foreground transition-colors cursor-pointer"
                        >
                          {copiedId === drop.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span className="text-emerald-500">Link Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>

                        <div className="flex items-center gap-1.5">
                          {activeSpace && (
                            <Link
                              href={`/u/${activeSpace.handle}/drops/${drop.slug}`}
                              target="_blank"
                              className="p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                              title="Open Public Drop Page"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          )}
                          <Link
                            href={`/app/drops/${drop.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary/10 hover:bg-primary/20 text-xs font-semibold text-primary transition-colors"
                          >
                            <span>Manage</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}
