"use client";

import React, { useState, useEffect, use, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useVault } from "@/lib/vault/vault-context";
import { TellzaLogo } from "@/components/tellza-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  ArrowLeft,
  Clock,
  Users,
  Copy,
  Check,
  Share2,
  ExternalLink,
  Pause,
  Play,
  XCircle,
  Trash2,
  Inbox,
  BarChart3,
  Vote,
  Layers,
  AlertCircle,
  HelpCircle,
  MessageSquare,
  Heart,
  Lightbulb,
  Edit3,
} from "lucide-react";

interface DropDetail {
  id: string;
  spaceId: string;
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
  shareUrl: string;
  owner: { handle: string; displayName: string } | null;
  pulseOptions?: Array<{ id: string; label: string; voteCount: number }>;
}

function DropDetailContent({
  params,
}: {
  params: Promise<{ dropId: string }>;
}) {
  const resolvedParams = use(params);
  const dropId = resolvedParams.dropId;
  const router = useRouter();
  const { activeSpace } = useVault();

  const [drop, setDrop] = useState<DropDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Edit prompt state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editPrompt, setEditPrompt] = useState("");

  const loadDrop = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/drops/${dropId}`);
      if (!res.ok) {
        throw new Error("Drop not found");
      }
      const data = await res.json();
      setDrop(data.drop);
      setEditTitle(data.drop.title);
      setEditPrompt(data.drop.prompt || "");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load Drop");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dropId) {
      loadDrop();
    }
  }, [dropId]);

  const executeDropAction = async (actionDetails: Record<string, any>) => {
    if (!activeSpace) return;
    try {
      setActionLoading(true);
      setActionError(null);

      // Challenge nonce
      const challengeRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId }),
      });
      if (!challengeRes.ok) {
        const errJson = await challengeRes.json().catch(() => ({}));
        throw new Error(errJson.error || "Challenge failed");
      }
      const { nonce } = await challengeRes.json();

      // Sign
      const { signCanonicalRequest } = await import("@/lib/crypto/keys");
      const privateKey = activeSpace.signing.privateKey;
      if (!privateKey) throw new Error("Vault is locked");

      const payload = {
        spaceId: activeSpace.spaceId,
        action: "UPDATE_DROP" as const,
        nonce,
        timestamp: Date.now(),
        details: actionDetails,
      };

      const signature = signCanonicalRequest(privateKey, payload);

      const res = await fetch(`/api/drops/${dropId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: activeSpace.spaceId,
          signature,
          payload,
        }),
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Action failed");
      }

      await loadDrop();
      setShowEditModal(false);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!activeSpace || !confirm("Are you sure you want to delete this Drop?")) return;
    try {
      setActionLoading(true);
      const challengeRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId }),
      });
      if (!challengeRes.ok) {
        const errJson = await challengeRes.json().catch(() => ({}));
        throw new Error(errJson.error || "Challenge failed");
      }
      const { nonce } = await challengeRes.json();

      const { signCanonicalRequest } = await import("@/lib/crypto/keys");
      const privateKey = activeSpace.signing.privateKey;
      if (!privateKey) throw new Error("Vault is locked");

      const payload = {
        spaceId: activeSpace.spaceId,
        action: "DELETE_DROP" as const,
        nonce,
        timestamp: Date.now(),
        details: {},
      };

      const signature = signCanonicalRequest(privateKey, payload);

      const res = await fetch(`/api/drops/${dropId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: activeSpace.spaceId,
          signature,
          payload,
        }),
      });

      if (res.ok) {
        router.push("/app/drops");
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setActionLoading(false);
    }
  };

  const copyLink = () => {
    if (!drop) return;
    const url = `${window.location.origin}${drop.shareUrl}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="text-xs font-mono text-muted-foreground animate-pulse">
          Loading Drop details...
        </div>
      </div>
    );
  }

  if (error || !drop) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-4 space-y-4">
        <AlertCircle className="w-8 h-8 text-destructive" />
        <p className="text-sm font-semibold">{error || "Drop not found"}</p>
        <Link href="/app/drops">
          <Button variant="outline" size="sm" className="rounded-full">
            Back to Drops
          </Button>
        </Link>
      </div>
    );
  }

  const isPulse = drop.format === "pulse";
  const totalPulseVotes = drop.pulseOptions?.reduce((a, b) => a + b.voteCount, 0) || 0;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Header */}
      <header className="h-16 border-b border-border/60 bg-card/65 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <Link
            href="/app/drops"
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-lg hover:bg-secondary/60"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">All Drops</span>
          </Link>
          <div className="h-4 w-px bg-border/60 hidden sm:block" />
          <TellzaLogo size={36} showText textClassName="text-xl font-bold tracking-tight" />
        </div>

        <div className="flex items-center gap-3">
          {activeSpace && (
            <Link
              href={`/app/${activeSpace.spaceId}/inbox?dropId=${drop.id}`}
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10"
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>View Responses ({drop.responseCount})</span>
            </Link>
          )}
          <ThemeToggle />
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 md:p-8 space-y-6">
        {actionError && (
          <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Drop Hero Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20 uppercase tracking-wider font-mono">
                  {drop.format}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                    drop.status === "live"
                      ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                      : "bg-secondary text-muted-foreground border border-border"
                  }`}
                >
                  {drop.status}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                {drop.title}
              </h1>
              {drop.prompt && (
                <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed pt-1">
                  {drop.prompt}
                </p>
              )}
            </div>

            {/* Quick Actions (Pause/Resume, Edit, Delete) */}
            <div className="flex items-center gap-2 shrink-0">
              {drop.status === "live" ? (
                <Button
                  onClick={() => executeDropAction({ status: "paused" })}
                  disabled={actionLoading}
                  variant="outline"
                  size="sm"
                  className="rounded-full text-xs gap-1.5 cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </Button>
              ) : drop.status === "paused" ? (
                <Button
                  onClick={() => executeDropAction({ status: "live" })}
                  disabled={actionLoading}
                  variant="outline"
                  size="sm"
                  className="rounded-full text-xs gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume</span>
                </Button>
              ) : null}

              {drop.status !== "closed" && (
                <Button
                  onClick={() => executeDropAction({ status: "closed" })}
                  disabled={actionLoading}
                  variant="outline"
                  size="sm"
                  className="rounded-full text-xs gap-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Close Early</span>
                </Button>
              )}

              <Button
                onClick={() => setShowEditModal(true)}
                variant="outline"
                size="sm"
                className="rounded-full text-xs gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </Button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={actionLoading}
                className="p-2 text-muted-foreground hover:text-destructive transition-colors rounded-full hover:bg-secondary cursor-pointer"
                title="Delete Drop"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/50">
              <span className="block text-[11px] font-mono text-muted-foreground uppercase">
                Responses
              </span>
              <span className="text-xl font-bold text-foreground">
                {drop.responseCount}
                {drop.responseCap && (
                  <span className="text-xs text-muted-foreground font-normal">
                    {" "}
                    / {drop.responseCap}
                  </span>
                )}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/50">
              <span className="block text-[11px] font-mono text-muted-foreground uppercase">
                Status
              </span>
              <span className="text-xl font-bold capitalize text-foreground">
                {drop.status}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/50">
              <span className="block text-[11px] font-mono text-muted-foreground uppercase">
                Active Window
              </span>
              <span className="text-xs font-semibold text-foreground truncate block mt-1">
                {drop.expiresAt ? (
                  new Date(drop.expiresAt) > new Date() ? (
                    `Expires ${new Date(drop.expiresAt).toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                    })}`
                  ) : (
                    "Expired"
                  )
                ) : (
                  "No Expiration"
                )}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/50">
              <span className="block text-[11px] font-mono text-muted-foreground uppercase">
                Created
              </span>
              <span className="text-xs font-semibold text-foreground truncate block mt-1">
                {new Date(drop.createdAt).toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>

          {/* Share Kit Row */}
          <div className="p-4 rounded-2xl bg-secondary/30 border border-border/60 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="text"
                readOnly
                value={`${typeof window !== "undefined" ? window.location.origin : ""}${drop.shareUrl}`}
                className="flex-1 sm:w-80 bg-background border border-border/80 rounded-xl px-3 py-1.5 text-xs font-mono text-foreground focus:outline-none"
              />
              <Button
                onClick={copyLink}
                size="sm"
                className="rounded-xl px-3.5 h-8 font-semibold text-xs gap-1 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Link href={drop.shareUrl} target="_blank">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full text-xs gap-1.5 border-border cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Public View</span>
                </Button>
              </Link>

              <Link href={`/app/studio?dropId=${drop.id}`}>
                <Button
                  size="sm"
                  className="rounded-full text-xs gap-1.5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Studio Card</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Pulse Results Section if Pulse format */}
        {isPulse && drop.pulseOptions && (
          <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Vote className="w-5 h-5 text-fuchsia-500" />
                  <span>Pulse Aggregate Results</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Anonymous votes recorded with cryptographic hash deduplication.
                </p>
              </div>

              <span className="text-xs font-mono font-semibold text-muted-foreground">
                Total: {totalPulseVotes} votes
              </span>
            </div>

            <div className="space-y-3 pt-2">
              {drop.pulseOptions.map((opt) => {
                const pct = totalPulseVotes > 0 ? Math.round((opt.voteCount / totalPulseVotes) * 100) : 0;
                return (
                  <div key={opt.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">{opt.label}</span>
                      <span className="font-mono text-muted-foreground">
                        {opt.voteCount} votes ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Inbox Link Banner */}
        <div className="p-5 rounded-2xl bg-primary/5 border border-primary/15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Inbox className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">
                Responses stored in your encrypted Inbox
              </h4>
              <p className="text-xs text-muted-foreground">
                Decrypted only inside your browser. No server ever sees the plaintext message.
              </p>
            </div>
          </div>

          {activeSpace && (
            <Link href={`/app/${activeSpace.spaceId}/inbox?dropId=${drop.id}`}>
              <Button size="sm" className="rounded-full px-4 h-9 text-xs font-semibold gap-1.5 shrink-0">
                <span>Open in Inbox</span>
                <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
              </Button>
            </Link>
          )}
        </div>
      </main>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-xl space-y-4"
          >
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-foreground">Edit Drop</h3>
              <p className="text-xs text-muted-foreground">
                Update prompt title and description. Existing responses will preserve their original snapshot.
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Description</label>
                <textarea
                  value={editPrompt}
                  onChange={(e) => setEditPrompt(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowEditModal(false)}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => executeDropAction({ title: editTitle, prompt: editPrompt })}
                disabled={actionLoading || !editTitle.trim()}
                className="rounded-full font-semibold"
              >
                {actionLoading ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

export default function DropDetailPage({
  params,
}: {
  params: Promise<{ dropId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-xs font-mono text-muted-foreground animate-pulse">
            Loading Drop details...
          </div>
        </div>
      }
    >
      <DropDetailContent params={params} />
    </Suspense>
  );
}
