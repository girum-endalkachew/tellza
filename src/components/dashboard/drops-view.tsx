"use client";

import React, { useState, useEffect } from "react";
import { useVault } from "@/lib/vault/vault-context";
import { signCanonicalRequest } from "@/lib/crypto/keys";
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
  AlertCircle,
  Trash2,
  CheckCircle2,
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

interface DropsViewProps {
  onFilterInboxDrop?: (dropId: string) => void;
  onOpenStudio?: (headline: string, body: string) => void;
}

const FORMAT_CONFIGS = {
  ama: {
    title: "Ask Me Anything",
    icon: HelpCircle,
    color: "text-violet-500",
    badge: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
    remixes: [
      { title: "Ask Me Anything", prompt: "Ask me anything anonymously. I reply to interesting questions." },
      { title: "Career & Tech AMA", prompt: "Ask about my journey, tech stack, or engineering opinions." },
    ],
  },
  feedback: {
    title: "Honest Feedback",
    icon: MessageSquare,
    color: "text-sky-500",
    badge: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
    remixes: [
      { title: "Constructive Feedback", prompt: "What is one thing I should improve or do differently?" },
      { title: "Project Review", prompt: "What are your honest thoughts on what I built?" },
    ],
  },
  impressions: {
    title: "First Impressions",
    icon: Heart,
    color: "text-amber-500",
    badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    remixes: [
      { title: "First Impressions", prompt: "What was your first impression of me vs how you see me now?" },
      { title: "Describe my vibe", prompt: "Describe my personality or energy in 3 words." },
    ],
  },
  suggestions: {
    title: "Suggestions Box",
    icon: Lightbulb,
    color: "text-emerald-500",
    badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    remixes: [
      { title: "Ideas & Suggestions", prompt: "Drop your creative ideas, recommendations, or book/music picks." },
      { title: "Feature Requests", prompt: "What should I create or build next?" },
    ],
  },
  pulse: {
    title: "Pulse Poll",
    icon: Vote,
    color: "text-fuchsia-500",
    badge: "bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/20",
    remixes: [
      { title: "Community Pulse", prompt: "Vote on what direction we should take next." },
      { title: "Quick Vote", prompt: "Which option best represents your preference?" },
    ],
  },
};

export function DropsView({ onFilterInboxDrop, onOpenStudio }: DropsViewProps) {
  const { activeSpace } = useVault();

  // Subview: "list" | "new" | "detail"
  const [subView, setSubView] = useState<"list" | "new" | "detail">("list");
  const [selectedDropId, setSelectedDropId] = useState<string | null>(null);

  // Drops list state
  const [drops, setDrops] = useState<DropItem[]>([]);
  const [filter, setFilter] = useState<"all" | "live" | "paused" | "closed">("all");
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New Drop creation state
  const [newFormat, setNewFormat] = useState<keyof typeof FORMAT_CONFIGS>("ama");
  const [newTitle, setNewTitle] = useState(FORMAT_CONFIGS.ama.remixes[0].title);
  const [newPrompt, setNewPrompt] = useState(FORMAT_CONFIGS.ama.remixes[0].prompt);
  const [newDuration, setNewDuration] = useState<number | null>(24);
  const [newCap, setNewCap] = useState<number | null>(null);
  const [newPulseOptions, setNewPulseOptions] = useState<string[]>(["Option 1", "Option 2"]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedDrop, setPublishedDrop] = useState<{ id: string; slug: string; shareUrl: string } | null>(null);

  // Detail view state
  const [detailDrop, setDetailDrop] = useState<DropItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  // Load drops list
  const loadDrops = async () => {
    if (!activeSpace) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/drops?spaceId=${activeSpace.spaceId}`);
      if (res.ok) {
        const data = await res.json();
        setDrops(data.drops || []);
      }
    } catch (err) {
      console.error("Failed to load drops:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrops();
  }, [activeSpace]);

  // Load single drop detail
  const loadDropDetail = async (dropId: string) => {
    try {
      setDetailLoading(true);
      const res = await fetch(`/api/drops/${dropId}`);
      if (res.ok) {
        const data = await res.json();
        setDetailDrop(data.drop);
      }
    } catch (err) {
      console.error("Failed to load drop detail:", err);
    } finally {
      setDetailLoading(false);
    }
  };

  const openDropDetail = (dropId: string) => {
    setSelectedDropId(dropId);
    setSubView("detail");
    loadDropDetail(dropId);
  };

  const copyDropLink = (slug: string, id: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const url = `${window.location.origin}/u/${activeSpace?.handle}/drops/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Launch new drop
  const handleCreateDrop = async () => {
    if (!activeSpace) return;
    if (!newTitle.trim()) {
      setPublishError("Please enter a title for your Drop.");
      return;
    }

    try {
      setIsPublishing(true);
      setPublishError(null);

      // 1. Fetch challenge nonce
      const challengeRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId }),
      });

      if (!challengeRes.ok) {
        throw new Error("Failed to get challenge nonce");
      }
      const { nonce } = await challengeRes.json();

      // 2. Sign creation payload
      const payload = {
        spaceId: activeSpace.spaceId,
        action: "CREATE_DROP" as const,
        nonce,
        timestamp: Date.now(),
        details: {
          format: newFormat,
          title: newTitle.trim(),
          prompt: newPrompt.trim(),
          durationHours: newDuration,
          responseCap: newCap,
          pulseOptions: newFormat === "pulse" ? newPulseOptions.map((o) => o.trim()) : undefined,
        },
      };

      const signature = signCanonicalRequest(activeSpace.signing.privateKey, payload);

      // 3. Post to API
      const res = await fetch("/api/drops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: activeSpace.spaceId,
          signature,
          payload,
        }),
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to create Drop");
      }

      const resData = await res.json();
      setPublishedDrop({
        id: resData.drop.id,
        slug: resData.drop.slug,
        shareUrl: resData.drop.shareUrl,
      });

      await loadDrops();
    } catch (err: unknown) {
      setPublishError(err instanceof Error ? err.message : "Failed to create Drop");
    } finally {
      setIsPublishing(false);
    }
  };

  // Drop status actions
  const handleDropAction = async (actionDetails: { status?: string; prompt?: string }) => {
    if (!activeSpace || !selectedDropId) return;
    try {
      setActionLoading(true);
      const challengeRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId }),
      });
      const { nonce } = await challengeRes.json();

      const payload = {
        spaceId: activeSpace.spaceId,
        action: "UPDATE_DROP" as const,
        nonce,
        timestamp: Date.now(),
        details: actionDetails,
      };

      const signature = signCanonicalRequest(activeSpace.signing.privateKey, payload);

      const res = await fetch(`/api/drops/${selectedDropId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId, signature, payload }),
      });

      if (res.ok) {
        await loadDropDetail(selectedDropId);
        await loadDrops();
      }
    } catch (err) {
      console.error("Action failed:", err);
    } finally {
      setActionLoading(false);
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
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-6 max-w-5xl w-full mx-auto">
      {/* SUBVIEW 1: DROPS LIST */}
      {subView === "list" && (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-primary uppercase">
                <Radio className="w-3.5 h-3.5" />
                <span>Tellza Drops Hub</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Active & Past Drops
              </h1>
              <p className="text-xs text-muted-foreground">
                Time-bound interactive sessions for AMAs, feedback, pulse voting, and impressions.
              </p>
            </div>

            <Button
              onClick={() => {
                setPublishedDrop(null);
                setPublishError(null);
                setSubView("new");
              }}
              className="rounded-full px-5 h-9 font-semibold text-xs gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Launch a Drop</span>
            </Button>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-3">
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
                </button>
              ))}
            </div>

            <span className="text-xs font-mono text-muted-foreground">
              {filteredDrops.length} {filteredDrops.length === 1 ? "Drop" : "Drops"}
            </span>
          </div>

          {/* Drops Cards Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-40 rounded-2xl bg-card/40 border border-border/50 animate-pulse" />
              ))}
            </div>
          ) : filteredDrops.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-dashed border-border/70 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
                <Radio className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-foreground">No drops in this category</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Launch your first Drop to gather targeted anonymous feedback, host an AMA, or run a live poll.
              </p>
              <Button
                onClick={() => setSubView("new")}
                size="sm"
                className="rounded-full px-4 text-xs font-semibold"
              >
                Launch a Drop
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDrops.map((drop) => {
                const cfg = FORMAT_CONFIGS[drop.format] || FORMAT_CONFIGS.ama;
                const IconComponent = cfg.icon;
                return (
                  <div
                    key={drop.id}
                    className="p-5 rounded-2xl bg-card/60 border border-border/60 space-y-4 backdrop-blur-xs hover:border-primary/40 transition-colors flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${cfg.badge}`}>
                          {cfg.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            drop.status === "live"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                              : drop.status === "paused"
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                              : "bg-secondary text-muted-foreground border border-border/60"
                          }`}
                        >
                          {drop.status}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-foreground leading-snug">{drop.title}</h3>
                        {drop.prompt && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                            {drop.prompt}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-4 text-[11px] text-muted-foreground font-mono">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-primary" />
                          <span>{drop.responseCount} received</span>
                        </span>
                        {drop.durationHours && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{drop.durationHours}h limit</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/40 gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => copyDropLink(drop.slug, drop.id, e)}
                          className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-secondary/60 transition-colors cursor-pointer"
                        >
                          {copiedId === drop.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedId === drop.id ? "Copied" : "Copy Link"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            const url = `${window.location.origin}/u/${activeSpace?.handle}/drops/${drop.slug}`;
                            if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
                              try {
                                await navigator.share({ title: drop.title, text: drop.prompt || undefined, url });
                                return;
                              } catch {}
                            }
                            copyDropLink(drop.slug, drop.id, e);
                          }}
                          title="Share Drop"
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {onFilterInboxDrop && drop.responseCount > 0 && (
                          <button
                            type="button"
                            onClick={() => onFilterInboxDrop(drop.id)}
                            className="text-xs text-primary hover:underline flex items-center gap-1 px-2 py-1 cursor-pointer"
                          >
                            <Inbox className="w-3.5 h-3.5" />
                            <span>Inbox</span>
                          </button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openDropDetail(drop.id)}
                          className="h-8 text-xs font-semibold rounded-full"
                        >
                          Manage
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBVIEW 2: NEW DROP WIZARD */}
      {subView === "new" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-border/60">
            <button
              type="button"
              onClick={() => setSubView("list")}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Drops</span>
            </button>
            <span className="text-xs font-mono font-semibold text-primary">New Drop Setup</span>
          </div>

          {publishedDrop ? (
            <div className="p-6 sm:p-8 rounded-2xl bg-card/60 border border-border/60 text-center space-y-4 backdrop-blur-xs">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-extrabold tracking-tight">Your Drop is Live!</h2>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Share this link on your stories, group chats, or bio. Responses flow directly into your encrypted Tellza inbox.
              </p>

              <div className="p-3 rounded-xl bg-secondary/50 font-mono text-xs text-foreground flex items-center justify-between max-w-md mx-auto border border-border/50">
                <span className="truncate">{window.location.origin}{publishedDrop.shareUrl}</span>
                <button
                  type="button"
                  onClick={() => copyDropLink(publishedDrop.slug, publishedDrop.id)}
                  className="text-primary hover:underline ml-2 shrink-0 cursor-pointer text-xs"
                >
                  {copiedId === publishedDrop.id ? "Copied!" : "Copy"}
                </button>
              </div>

              <div className="flex items-center justify-center gap-3 pt-4">
                <Button
                  onClick={() => openDropDetail(publishedDrop.id)}
                  className="rounded-full px-5 text-xs font-semibold"
                >
                  Manage Drop
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setSubView("list")}
                  className="rounded-full px-5 text-xs font-semibold"
                >
                  Back to All Drops
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-card/60 border border-border/60 space-y-5 backdrop-blur-xs">
              {/* Step 1: Format */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground">1. Choose Format</label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(Object.keys(FORMAT_CONFIGS) as Array<keyof typeof FORMAT_CONFIGS>).map((fmt) => {
                    const cfg = FORMAT_CONFIGS[fmt];
                    const Icon = cfg.icon;
                    const isSel = newFormat === fmt;
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => {
                          setNewFormat(fmt);
                          setNewTitle(cfg.remixes[0].title);
                          setNewPrompt(cfg.remixes[0].prompt);
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isSel
                            ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary/30"
                            : "border-border/60 bg-secondary/30 hover:bg-secondary/60"
                        }`}
                      >
                        <Icon className={`w-4 h-4 mb-2 ${cfg.color}`} />
                        <div className="text-xs font-bold text-foreground leading-tight">{cfg.title}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Title & Prompt */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">2. Title & Prompt</label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    maxLength={100}
                    placeholder="Drop title..."
                    className="w-full px-3.5 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-ring font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <textarea
                    value={newPrompt}
                    onChange={(e) => setNewPrompt(e.target.value)}
                    rows={3}
                    maxLength={400}
                    placeholder="Add instructions or prompt details..."
                    className="w-full px-3.5 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                  />
                </div>

                {/* Remix suggestions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-muted-foreground">Remix:</span>
                  {FORMAT_CONFIGS[newFormat].remixes.map((remix) => (
                    <button
                      key={remix.title}
                      type="button"
                      onClick={() => {
                        setNewTitle(remix.title);
                        setNewPrompt(remix.prompt);
                      }}
                      className="px-2.5 py-1 rounded-full text-[11px] bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground border border-border/50 transition-colors cursor-pointer"
                    >
                      {remix.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 3: Pulse Poll Options (if pulse) */}
              {newFormat === "pulse" && (
                <div className="space-y-2 p-4 rounded-xl bg-secondary/30 border border-border/60">
                  <label className="text-xs font-semibold text-foreground">Poll Options</label>
                  {newPulseOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const updated = [...newPulseOptions];
                          updated[idx] = e.target.value;
                          setNewPulseOptions(updated);
                        }}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-input/40 border border-border text-xs"
                      />
                      {newPulseOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setNewPulseOptions(newPulseOptions.filter((_, i) => i !== idx))}
                          className="text-muted-foreground hover:text-destructive p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {newPulseOptions.length < 6 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setNewPulseOptions([...newPulseOptions, `Option ${newPulseOptions.length + 1}`])}
                      className="text-xs h-7 rounded-lg"
                    >
                      + Add Option
                    </Button>
                  )}
                </div>
              )}

              {/* Step 4: Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Duration Limit</label>
                  <select
                    value={newDuration || ""}
                    onChange={(e) => setNewDuration(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-3 py-2 rounded-xl bg-input/40 border border-border text-xs text-foreground cursor-pointer"
                  >
                    <option value="24">24 Hours</option>
                    <option value="48">48 Hours</option>
                    <option value="72">3 Days</option>
                    <option value="168">7 Days</option>
                    <option value="">No Expiry</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Response Cap</label>
                  <select
                    value={newCap || ""}
                    onChange={(e) => setNewCap(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-3 py-2 rounded-xl bg-input/40 border border-border text-xs text-foreground cursor-pointer"
                  >
                    <option value="">Unlimited</option>
                    <option value="20">20 responses</option>
                    <option value="50">50 responses</option>
                    <option value="100">100 responses</option>
                  </select>
                </div>
              </div>

              {publishError && (
                <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs flex items-center gap-2 border border-destructive/20">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{publishError}</span>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <Button
                  onClick={handleCreateDrop}
                  disabled={isPublishing}
                  className="rounded-full px-6 h-9 text-xs font-semibold cursor-pointer"
                >
                  {isPublishing ? "Signing & Launching..." : "Launch Drop"}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBVIEW 3: DROP DETAIL */}
      {subView === "detail" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-border/60">
            <button
              type="button"
              onClick={() => setSubView("list")}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Drops</span>
            </button>
            <span className="text-xs font-mono font-semibold text-primary">Drop Management</span>
          </div>

          {detailLoading || !detailDrop ? (
            <div className="h-64 rounded-2xl bg-card/40 border border-border/50 animate-pulse" />
          ) : (
            <div className="space-y-6">
              {/* Drop Overview Header */}
              <div className="p-6 rounded-2xl bg-card/60 border border-border/60 space-y-4 backdrop-blur-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                      {detailDrop.format} drop
                    </span>
                    <h2 className="text-xl font-bold text-foreground mt-0.5">{detailDrop.title}</h2>
                    <p className="text-xs text-muted-foreground mt-1">{detailDrop.prompt}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {detailDrop.status === "live" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDropAction({ status: "paused" })}
                        disabled={actionLoading}
                        className="text-xs rounded-full gap-1"
                      >
                        <Pause className="w-3.5 h-3.5 text-amber-500" />
                        <span>Pause</span>
                      </Button>
                    ) : detailDrop.status === "paused" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDropAction({ status: "live" })}
                        disabled={actionLoading}
                        className="text-xs rounded-full gap-1"
                      >
                        <Play className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Resume</span>
                      </Button>
                    ) : null}

                    {detailDrop.status !== "closed" && (
                      confirmClose ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setConfirmClose(false);
                              handleDropAction({ status: "closed" });
                            }}
                            disabled={actionLoading}
                            className="text-xs rounded-full h-8 cursor-pointer"
                          >
                            Confirm Close
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmClose(false)}
                            className="text-xs rounded-full h-8 cursor-pointer"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmClose(true)}
                          disabled={actionLoading}
                          className="text-xs rounded-full gap-1 text-destructive cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Close</span>
                        </Button>
                      )
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-muted-foreground pt-2 border-t border-border/40">
                  <span>Status: <strong className="text-foreground capitalize">{detailDrop.status}</strong></span>
                  <span>Responses: <strong className="text-foreground">{detailDrop.responseCount}</strong></span>
                  <button
                    type="button"
                    onClick={() => copyDropLink(detailDrop.slug, detailDrop.id)}
                    className="text-primary hover:underline cursor-pointer"
                  >
                    {copiedId === detailDrop.id ? "Link Copied!" : "Copy Public Link"}
                  </button>
                </div>
              </div>

              {/* Pulse Poll Breakdown (if format is pulse) */}
              {detailDrop.format === "pulse" && detailDrop.pulseOptions && (
                <div className="p-6 rounded-2xl bg-card/60 border border-border/60 space-y-4 backdrop-blur-xs">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Vote className="w-4 h-4 text-fuchsia-500" />
                    <span>Live Pulse Voting Breakdown</span>
                  </h3>

                  <div className="space-y-3">
                    {detailDrop.pulseOptions.map((opt) => {
                      const totalVotes = detailDrop.pulseOptions?.reduce((acc, o) => acc + o.voteCount, 0) || 0;
                      const percent = totalVotes > 0 ? Math.round((opt.voteCount / totalVotes) * 100) : 0;
                      return (
                        <div key={opt.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-foreground">{opt.label}</span>
                            <span className="font-mono text-muted-foreground">
                              {opt.voteCount} votes ({percent}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-secondary/80 overflow-hidden">
                            <div
                              className="h-full bg-primary transition-all duration-500 rounded-full"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Direct Actions */}
              <div className="flex items-center gap-3">
                {onFilterInboxDrop && (
                  <Button
                    onClick={() => onFilterInboxDrop(detailDrop.id)}
                    className="rounded-full px-5 text-xs font-semibold gap-1.5"
                  >
                    <Inbox className="w-3.5 h-3.5" />
                    <span>View Encrypted Responses in Inbox</span>
                  </Button>
                )}
                {onOpenStudio && (
                  <Button
                    variant="outline"
                    onClick={() => onOpenStudio(detailDrop.title, detailDrop.prompt)}
                    className="rounded-full px-5 text-xs font-semibold gap-1.5"
                  >
                    <Layers className="w-3.5 h-3.5 text-accent" />
                    <span>Create Studio Share Card</span>
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
