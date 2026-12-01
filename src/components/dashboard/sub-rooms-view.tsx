"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useVault } from "@/lib/vault/vault-context";
import { signCanonicalRequest } from "@/lib/crypto/keys";
import { Button } from "@/components/ui/button";
import {
  DoorClosed,
  DoorOpen,
  Plus,
  Copy,
  Check,
  Share2,
  ExternalLink,
  Layers,
  Sparkles,
  Inbox,
  AlertCircle,
  Hash,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Search,
} from "lucide-react";

interface SubRoomItem {
  id: string;
  slug: string;
  title: string;
  prompt: string;
  status: "live" | "paused" | "closed";
  responseCount: number;
  createdAt: string;
  shareUrl?: string;
}

interface SubRoomsViewProps {
  onFilterInboxRoom?: (roomId: string) => void;
  onOpenStudio?: (headline: string, body: string) => void;
}

const PRESET_ROOMS = [
  {
    slug: "confessions",
    title: "Anonymous Confessions",
    prompt: "Tell me a confession, secret, or something you've never said out loud.",
  },
  {
    slug: "feedback",
    title: "Constructive Feedback",
    prompt: "Give me honest, constructive critique on my work, personality, or projects.",
  },
  {
    slug: "ama",
    title: "Open AMA",
    prompt: "Ask me anything without holding back. I answer openly.",
  },
  {
    slug: "work",
    title: "Work & Collab Inquiries",
    prompt: "Send private questions, pitch ideas, or feedback regarding collaborations.",
  },
];

export function SubRoomsView({ onFilterInboxRoom, onOpenStudio }: SubRoomsViewProps) {
  const { activeSpace } = useVault();

  const [rooms, setRooms] = useState<SubRoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "live" | "paused" | "closed">("all");

  // Modal / Create state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newPrompt, setNewPrompt] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const loadRooms = async () => {
    if (!activeSpace) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/drops?spaceId=${activeSpace.spaceId}`);
      if (res.ok) {
        const data = await res.json();
        // Permanent sub-rooms (no durationHours or perpetual)
        const all = (data.drops || []) as Array<SubRoomItem & { durationHours?: number | null; format: string }>;
        setRooms(all);
      }
    } catch (err) {
      console.error("Failed to load sub-rooms:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRooms();
  }, [activeSpace]);

  const copyRoomLink = (slug: string, id: string) => {
    const url = `${window.location.origin}/u/${activeSpace?.handle}/drops/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const shareRoomLink = async (room: SubRoomItem) => {
    const url = `${window.location.origin}/u/${activeSpace?.handle}/drops/${room.slug}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: room.title, text: room.prompt || undefined, url });
        return;
      } catch {}
    }
    copyRoomLink(room.slug, room.id);
  };

  const filteredRooms = rooms.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.slug.toLowerCase().includes(q) ||
        (r.prompt || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSpace) return;
    if (!newTitle.trim()) {
      setCreateError("Please enter a room name.");
      return;
    }

    try {
      setIsCreating(true);
      setCreateError(null);

      const challengeRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId }),
      });
      const challengeData = await challengeRes.json();
      if (!challengeRes.ok) throw new Error(challengeData.error || "Failed challenge");

      const cleanSlug = (newSlug.trim() || newTitle.trim())
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "-")
        .replace(/^-+|-+$/g, "");

      const payload = {
        spaceId: activeSpace.spaceId,
        action: "CREATE_DROP" as const,
        nonce: challengeData.nonce,
        timestamp: Date.now(),
        details: {
          format: "feedback" as const,
          title: newTitle.trim(),
          prompt: newPrompt.trim() || `Send anonymous messages to /${cleanSlug}`,
          slug: cleanSlug,
          durationHours: null, // Sub-rooms are permanent static links
          responseCap: null,
          categories: [],
          pulseOptions: [],
          settings: { isSubRoom: true },
        },
      };

      const signature = signCanonicalRequest(activeSpace.signing.privateKey, payload);

      const res = await fetch("/api/drops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: activeSpace.spaceId,
          signature,
          payload,
        }),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Failed to create Sub-Room");

      setShowCreateModal(false);
      setNewTitle("");
      setNewSlug("");
      setNewPrompt("");
      await loadRooms();
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : "Failed to create Sub-Room");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-6 max-w-5xl w-full mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-primary uppercase">
            <DoorOpen className="w-3.5 h-3.5" />
            <span>Dedicated Inboxes</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Sub-Rooms
          </h1>
          <p className="text-xs text-muted-foreground">
            Permanent topic-specific handles under your link (e.g. tellza.me/u/@{activeSpace?.handle}/work)
          </p>
        </div>

        <Button
          onClick={() => setShowCreateModal(true)}
          className="rounded-full px-4 h-9 text-xs font-semibold gap-1.5 cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Sub-Room</span>
        </Button>
      </div>

      {/* Preset Sub-Room Ideas */}
      <div className="p-4 rounded-2xl bg-secondary/30 border border-border/60 space-y-3">
        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          Quick Room Templates
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {PRESET_ROOMS.map((p) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => {
                setNewTitle(p.title);
                setNewSlug(p.slug);
                setNewPrompt(p.prompt);
                setShowCreateModal(true);
              }}
              className="p-3 rounded-xl border border-border/60 bg-card hover:border-primary/40 text-left transition-all cursor-pointer space-y-1"
            >
              <div className="text-xs font-bold text-foreground truncate">/{p.slug}</div>
              <div className="text-[11px] text-muted-foreground truncate">{p.title}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Rooms List */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-2">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-muted-foreground">Loading Sub-Rooms...</span>
        </div>
      ) : rooms.length === 0 ? (
        <div className="text-center py-12 space-y-4 p-6 rounded-2xl border border-dashed border-border">
          <DoorClosed className="w-10 h-10 text-muted-foreground/50 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-foreground">No Sub-Rooms created yet</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Create dedicated sub-rooms like <span className="font-mono">/confessions</span> or <span className="font-mono">/ama</span> so your main inbox doesn&apos;t pile up.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 max-w-md mx-auto pt-1">
            {PRESET_ROOMS.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => {
                  setNewTitle(p.title);
                  setNewSlug(p.slug);
                  setNewPrompt(p.prompt);
                  setShowCreateModal(true);
                }}
                className="px-3 py-1.5 rounded-full bg-secondary/70 hover:bg-primary/15 hover:text-primary border border-border/60 text-xs font-medium transition-colors cursor-pointer"
              >
                + /{p.slug}
              </button>
            ))}
          </div>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="rounded-full px-4 h-9 text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Custom Sub-Room</span>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Search & Status Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 bg-secondary/40 p-1 rounded-full border border-border/50 self-start">
              {(["all", "live", "paused", "closed"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 text-xs font-medium rounded-full capitalize transition-all cursor-pointer ${
                    statusFilter === st
                      ? "bg-background text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search sub-rooms..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-full bg-card border border-border/60 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {filteredRooms.length === 0 ? (
            <div className="text-center py-10 rounded-2xl border border-dashed border-border text-xs text-muted-foreground">
              No sub-rooms match your filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRooms.map((room, idx) => (
            <motion.div
              key={room.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.05 }}
              whileHover={{ y: -3, transition: { duration: 0.15 } }}
              className="p-5 rounded-2xl bg-card border border-border/80 shadow-xs space-y-4 hover:border-primary/40 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 truncate">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[11px] font-bold">
                      /{room.slug}
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground truncate">{room.title}</h3>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyRoomLink(room.slug, room.id)}
                    title="Copy Room Link"
                    className="p-2 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer transition-colors active:scale-90"
                  >
                    {copiedId === room.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => shareRoomLink(room)}
                    title="Share Room"
                    className="p-2 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer transition-colors active:scale-90"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={`/u/${activeSpace?.handle}/drops/${room.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Open public page"
                    className="p-2 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer transition-colors active:scale-90"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                {room.prompt || "No prompt provided."}
              </p>

              <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-mono text-[11px]">
                  {room.responseCount} {room.responseCount === 1 ? "message" : "messages"}
                </span>

                <div className="flex items-center gap-2">
                  {onOpenStudio && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onOpenStudio(room.title, room.prompt)}
                      className="h-8 text-xs font-medium rounded-lg cursor-pointer"
                    >
                      <Layers className="w-3 h-3 text-accent mr-1" />
                      <span>Card</span>
                    </Button>
                  )}
                  {onFilterInboxRoom && (
                    <Button
                      size="sm"
                      onClick={() => onFilterInboxRoom(room.id)}
                      className="h-8 text-xs font-semibold rounded-lg gap-1 cursor-pointer bg-secondary hover:bg-secondary/80 text-foreground"
                    >
                      <Inbox className="w-3 h-3" />
                      <span>Open Inbox</span>
                    </Button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
            </div>
          )}
        </div>
      )}

      {/* Create Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-card border border-border rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl relative"
            >
              <div>
                <h2 className="text-lg font-bold text-foreground">Create a Sub-Room</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Set up a permanent custom link under @{activeSpace?.handle}
                </p>
              </div>

              {createError && (
                <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}

              <form onSubmit={handleCreateRoom} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Room Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Work Inquiries, Confessions"
                    value={newTitle}
                    onChange={(e) => {
                      setNewTitle(e.target.value);
                      if (!newSlug) {
                        setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "-"));
                      }
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Room URL Handle</label>
                  <div className="flex items-center rounded-xl bg-input/40 border border-border px-3 text-xs font-mono text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
                    <span>tellza.me/u/{activeSpace?.handle}/</span>
                    <input
                      type="text"
                      required
                      placeholder="slug"
                      value={newSlug}
                      onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                      className="flex-1 py-2.5 bg-transparent text-foreground focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Prompt / Description</label>
                  <textarea
                    rows={3}
                    placeholder="What should people send into this room?"
                    value={newPrompt}
                    onChange={(e) => setNewPrompt(e.target.value)}
                    className="w-full p-3 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowCreateModal(false)}
                    className="rounded-full text-xs cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isCreating}
                    className="rounded-full text-xs font-semibold px-5 cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    {isCreating ? "Creating..." : "Create Room"}
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
