"use client";

import React, { useEffect, useState, use, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useVault } from "@/lib/vault/vault-context";
import { signCanonicalRequest } from "@/lib/crypto/keys";
import { decryptWithSpace, encryptForSpace } from "@/lib/crypto/encryption";
import type { EncryptedEnvelope } from "@/lib/crypto/types";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Inbox,
  Star,
  Archive,
  Trash2,
  Reply,
  Lock,
  Mail,
  MailOpen,
  Search,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Send,
  Sparkles,
  ArrowLeft,
  X,
} from "lucide-react";

interface InboxMessageItem {
  id: string;
  envelope: EncryptedEnvelope;
  state: {
    isRead: boolean;
    isStarred: boolean;
    isArchived: boolean;
    readAt: string | null;
  };
  createdAt: string;
  conversation?: {
    conversationId: string;
    senderPublicEncryptionKey: string;
    hasReply: boolean;
  } | null;
  decryptedText?: string;
  decryptionError?: string;
}

function InboxContent({
  params,
}: {
  params: Promise<{ spaceId: string }>;
}) {
  const resolvedParams = use(params);
  const spaceId = resolvedParams.spaceId;
  const router = useRouter();

  const { status, spaces, activeSpace, unlockVault, switchSpace } = useVault();

  const [loading, setLoading] = useState(true);
  const [messagesList, setMessagesList] = useState<InboxMessageItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Filter & Search
  const [activeTab, setActiveTab] = useState<"all" | "unread" | "starred" | "archived">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Reply Modal State
  const [replyingTo, setReplyingTo] = useState<InboxMessageItem | null>(null);
  const [replyText, setReplyText] = useState("");
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [replySuccess, setReplySuccess] = useState(false);

  // Vault Unlock State (if device locked)
  const [unlockPass, setUnlockPass] = useState("");
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  // Find the target space identity in local vault
  const currentIdentity = spaces.find((s) => s.spaceId === spaceId) || activeSpace;

  const fetchAndDecryptInbox = useCallback(async () => {
    if (!currentIdentity || !currentIdentity.signing.privateKey) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Step 1: Request fresh short-lived nonce challenge from server
      const chalRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId }),
      });

      if (!chalRes.ok) {
        throw new Error("Failed to receive authentication challenge from server");
      }
      const { nonce, timestamp } = await chalRes.json();

      // Step 2: Sign canonical request with private signing key (SEC-02 Proof of Possession)
      const payload = {
        spaceId,
        action: "READ_INBOX" as const,
        nonce,
        timestamp,
      };
      const signature = signCanonicalRequest(currentIdentity.signing.privateKey, payload);

      // Step 3: Retrieve encrypted messages from database
      const inboxRes = await fetch("/api/inbox/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId, signature, payload }),
      });

      if (!inboxRes.ok) {
        const errData = await inboxRes.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to authenticate inbox access");
      }

      const { messages } = (await inboxRes.json()) as { messages: InboxMessageItem[] };

      // Step 4: Client-Side Decryption using owner's private encryption key
      const decrypted = messages.map((msg) => {
        try {
          const text = decryptWithSpace(currentIdentity.encryption.privateKey, msg.envelope);
          return { ...msg, decryptedText: text };
        } catch (decErr) {
          return {
            ...msg,
            decryptionError: "Failed to authenticate or decrypt this message payload.",
          };
        }
      });

      setMessagesList(decrypted);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load inbox");
    } finally {
      setLoading(false);
    }
  }, [currentIdentity, spaceId]);

  useEffect(() => {
    if (status === "unlocked" && currentIdentity?.signing.privateKey) {
      fetchAndDecryptInbox();
    } else if (status !== "loading") {
      setLoading(false);
    }
  }, [status, currentIdentity, fetchAndDecryptInbox]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUnlocking(true);
    setUnlockError(null);
    try {
      const ok = await unlockVault(unlockPass);
      if (!ok) {
        setUnlockError("Incorrect local passphrase");
      }
    } catch (err: unknown) {
      setUnlockError(err instanceof Error ? err.message : "Failed to unlock");
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleUpdateMessageState = async (
    messageId: string,
    action: "MARK_READ" | "MARK_UNREAD" | "STAR" | "UNSTAR" | "ARCHIVE" | "RESTORE" | "DELETE"
  ) => {
    if (!currentIdentity?.signing.privateKey) return;

    try {
      // 1. Request challenge
      const chalRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId }),
      });
      const { nonce, timestamp } = await chalRes.json();

      // 2. Sign canonical state mutation
      const payload = {
        spaceId,
        action,
        nonce,
        timestamp,
        details: { messageId },
      };
      const signature = signCanonicalRequest(currentIdentity.signing.privateKey, payload);

      // 3. Post to state endpoint
      const res = await fetch("/api/inbox/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId, signature, payload }),
      });

      if (!res.ok) throw new Error("Failed to update message state");

      // Optimistic state update in local view
      if (action === "DELETE") {
        setMessagesList((prev) => prev.filter((m) => m.id !== messageId));
      } else {
        setMessagesList((prev) =>
          prev.map((m) => {
            if (m.id !== messageId) return m;
            const updated = { ...m.state };
            if (action === "MARK_READ") updated.isRead = true;
            if (action === "MARK_UNREAD") updated.isRead = false;
            if (action === "STAR") updated.isStarred = true;
            if (action === "UNSTAR") updated.isStarred = false;
            if (action === "ARCHIVE") updated.isArchived = true;
            if (action === "RESTORE") updated.isArchived = false;
            return { ...m, state: updated };
          })
        );
      }
    } catch (err: unknown) {
      console.error("Action error:", err);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !replyingTo ||
      !replyingTo.conversation ||
      !currentIdentity?.signing.privateKey ||
      !replyText.trim()
    )
      return;

    setIsSendingReply(true);
    try {
      // 1. Encrypt reply for the sender's ephemeral public key
      const envelope = encryptForSpace(
        replyingTo.conversation.senderPublicEncryptionKey,
        replyText.trim(),
        replyingTo.conversation.conversationId
      );

      // 2. Owner signs the ciphertext
      const ownerSignature = signCanonicalRequest(currentIdentity.signing.privateKey, {
        spaceId,
        action: "REPLY_SIGNED",
        nonce: envelope.ciphertext.slice(0, 16),
        timestamp: Date.now(),
      });

      // 3. Get server challenge
      const chalRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId }),
      });
      const { nonce, timestamp } = await chalRes.json();

      // 4. Submit signed reply
      const payload = {
        spaceId,
        action: "REPLY_MESSAGE" as const,
        nonce,
        timestamp,
        details: {
          conversationId: replyingTo.conversation.conversationId,
          envelope,
          ownerSignature,
        },
      };
      const signature = signCanonicalRequest(currentIdentity.signing.privateKey, payload);

      const res = await fetch("/api/inbox/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId, signature, payload }),
      });

      if (!res.ok) throw new Error("Failed to deliver reply");

      setReplySuccess(true);
      setTimeout(() => {
        setReplySuccess(false);
        setReplyingTo(null);
        setReplyText("");
        fetchAndDecryptInbox();
      }, 1500);
    } catch (err: unknown) {
      console.error("Reply error:", err);
    } finally {
      setIsSendingReply(false);
    }
  };

  // Filter messages
  const filteredMessages = messagesList.filter((m) => {
    // Tab filter
    if (activeTab === "unread" && (m.state.isRead || m.state.isArchived)) return false;
    if (activeTab === "starred" && (!m.state.isStarred || m.state.isArchived)) return false;
    if (activeTab === "archived" && !m.state.isArchived) return false;
    if (activeTab === "all" && m.state.isArchived) return false;

    // Search filter
    if (searchQuery.trim() && m.decryptedText) {
      return m.decryptedText.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const unreadCount = messagesList.filter((m) => !m.state.isRead && !m.state.isArchived).length;

  // View state: Vault Locked on device
  if (status === "locked") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-sm text-center">
          <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 text-primary mx-auto flex items-center justify-center mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground mb-1">
            Unlock Vault to View Messages
          </h2>
          <p className="text-xs text-muted-foreground mb-6">
            Your private decryption keys are locked on this browser. Enter your passphrase to decrypt
            your inbox.
          </p>

          {unlockError && (
            <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-xs flex items-center justify-center gap-1.5">
              <AlertCircle className="w-4 h-4" />
              <span>{unlockError}</span>
            </div>
          )}

          <form onSubmit={handleUnlock} className="space-y-4">
            <input
              type="password"
              required
              placeholder="Enter local passphrase"
              value={unlockPass}
              onChange={(e) => setUnlockPass(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <Button
              type="submit"
              disabled={isUnlocking}
              className="w-full h-11 text-sm font-medium rounded-xl cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isUnlocking ? "Unlocking..." : "Unlock Vault"}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // View state: No identity on this machine
  if (!currentIdentity || !currentIdentity.signing.privateKey) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 text-center">
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-destructive/10 text-destructive mx-auto flex items-center justify-center mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-foreground mb-1">
            Identity Key Not Found
          </h2>
          <p className="text-xs text-muted-foreground mb-6 leading-relaxed">
            Tellza does not use passwords or accounts. Access to this inbox requires the private
            signing key generated on your device.
          </p>
          <div className="space-y-2">
            <Link href="/" className="block">
              <Button className="w-full h-10 text-xs font-medium rounded-xl bg-primary text-primary-foreground">
                Restore from Encrypted Backup
              </Button>
            </Link>
            <Link href="/" className="text-xs text-muted-foreground hover:underline block pt-2">
              Back to Tellza Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-6 md:p-8 max-w-5xl mx-auto w-full">
      {/* Inbox Header */}
      <header className="flex items-center justify-between py-3 border-b border-border/40 mb-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-[#0245EC] flex items-center justify-center shadow-xs">
              <span className="w-2 h-2 rounded-full bg-[#D9FF3A]" />
            </div>
            <span className="font-semibold text-lg text-foreground font-mono">tellza</span>
          </Link>
          <span className="text-muted-foreground/40">/</span>
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-foreground">
              {currentIdentity.displayName}
            </span>
            <span className="text-xs font-mono text-muted-foreground hidden sm:inline">
              (@{currentIdentity.handle})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href={`/u/${currentIdentity.handle}`}
            target="_blank"
            className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border/60 bg-secondary/30 transition-colors"
          >
            <span>Public Page</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Inbox Stage */}
      <main className="flex-1 space-y-6">
        {/* Navigation & Controls Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border rounded-xl p-3 shadow-xs">
          {/* Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "all"
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              }`}
            >
              All Messages
            </button>
            <button
              onClick={() => setActiveTab("unread")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === "unread"
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              }`}
            >
              <span>Unread</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500 text-white font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("starred")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                activeTab === "starred"
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Starred</span>
            </button>
            <button
              onClick={() => setActiveTab("archived")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                activeTab === "archived"
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Archived</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search decrypted text..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>

        {/* Messages Content */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-mono text-muted-foreground">
              Authenticating challenge & decrypting inbox messages...
            </span>
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-center space-y-3">
            <AlertCircle className="w-6 h-6 mx-auto" />
            <p className="text-sm font-semibold">{error}</p>
            <Button
              onClick={fetchAndDecryptInbox}
              variant="outline"
              size="sm"
              className="text-xs border-destructive/30"
            >
              Retry Authentication
            </Button>
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="py-20 text-center space-y-3 bg-card/40 border border-dashed border-border rounded-2xl">
            <div className="w-12 h-12 rounded-xl bg-secondary text-muted-foreground mx-auto flex items-center justify-center">
              <Inbox className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-foreground">No messages found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Share your public link to receive honest anonymous messages.
            </p>
            <Link
              href={`/u/${currentIdentity.handle}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:underline pt-2"
            >
              <span>View your public messaging page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMessages.map((msg) => (
              <div
                key={msg.id}
                className={`bg-card border rounded-xl p-4 sm:p-5 transition-all shadow-xs ${
                  !msg.state.isRead
                    ? "border-primary/40 bg-primary/2"
                    : "border-border/80"
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    {!msg.state.isRead ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary font-mono">
                        <span className="w-2 h-2 rounded-full bg-primary" />
                        Unread
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono text-muted-foreground">Read</span>
                    )}
                    <span className="text-muted-foreground/30">·</span>
                    <span className="text-[11px] font-mono text-muted-foreground">
                      {new Date(msg.createdAt).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title={msg.state.isStarred ? "Unstar" : "Star"}
                      onClick={() =>
                        handleUpdateMessageState(msg.id, msg.state.isStarred ? "UNSTAR" : "STAR")
                      }
                      className={`p-1.5 rounded-md hover:bg-secondary transition-colors cursor-pointer ${
                        msg.state.isStarred ? "text-amber-500" : "text-muted-foreground"
                      }`}
                    >
                      <Star className="w-3.5 h-3.5 fill-current" />
                    </button>

                    <button
                      type="button"
                      title={msg.state.isRead ? "Mark unread" : "Mark read"}
                      onClick={() =>
                        handleUpdateMessageState(
                          msg.id,
                          msg.state.isRead ? "MARK_UNREAD" : "MARK_READ"
                        )
                      }
                      className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                    >
                      {msg.state.isRead ? (
                        <Mail className="w-3.5 h-3.5" />
                      ) : (
                        <MailOpen className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      title={msg.state.isArchived ? "Restore to active" : "Archive"}
                      onClick={() =>
                        handleUpdateMessageState(
                          msg.id,
                          msg.state.isArchived ? "RESTORE" : "ARCHIVE"
                        )
                      }
                      className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      title="Delete message"
                      onClick={() => handleUpdateMessageState(msg.id, "DELETE")}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Message Plaintext */}
                <div className="py-2 text-foreground text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
                  {msg.decryptedText || (
                    <span className="text-destructive text-xs font-mono">
                      {msg.decryptionError}
                    </span>
                  )}
                </div>

                {/* Footer Reply & Capabilities */}
                <div className="flex items-center justify-between pt-3 mt-2 border-t border-border/40 text-xs">
                  {msg.conversation ? (
                    <Button
                      onClick={() => setReplyingTo(msg)}
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs font-medium rounded-lg border-border text-foreground hover:bg-secondary flex items-center gap-1.5 cursor-pointer"
                    >
                      <Reply className="w-3.5 h-3.5" />
                      <span>{msg.conversation.hasReply ? "View / Update Reply" : "Reply Privately"}</span>
                    </Button>
                  ) : (
                    <span className="text-[11px] text-muted-foreground font-mono">
                      Sender opted out of replies
                    </span>
                  )}

                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                    <span>Verified Authenticated Ciphertext</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Reply Modal */}
      {replyingTo && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-lg w-full shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <span className="text-sm font-bold text-foreground flex items-center gap-2">
                <Reply className="w-4 h-4 text-primary" />
                Reply Privately to Sender
              </span>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-secondary/40 text-xs text-muted-foreground border border-border/50">
              <span className="font-semibold text-foreground block mb-1">Original Question:</span>
              <p className="line-clamp-2 italic">"{replyingTo.decryptedText}"</p>
            </div>

            {replySuccess ? (
              <div className="p-6 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-sm font-semibold text-foreground">Reply Sent Successfully!</p>
                <p className="text-xs text-muted-foreground">
                  Encrypted with the sender’s temporary public key.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSendReply} className="space-y-4">
                <div className="space-y-1.5">
                  <textarea
                    required
                    rows={4}
                    placeholder="Write your private response..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="w-full p-3 rounded-xl bg-input/40 border border-border text-foreground text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    The sender will access this reply using their secret return key.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setReplyingTo(null)}
                    className="h-9 text-xs rounded-xl"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSendingReply || !replyText.trim()}
                    className="h-9 text-xs rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5"
                  >
                    {isSendingReply ? (
                      "Encrypting & Sending..."
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Encrypted Reply</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-4 text-center border-t border-border/30 mt-8">
        <p className="text-xs text-muted-foreground font-mono">
          Tellza Private Inbox · Zero-knowledge encrypted storage
        </p>
      </footer>
    </div>
  );
}

export default function InboxPage(props: {
  params: Promise<{ spaceId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <InboxContent {...props} />
    </Suspense>
  );
}
