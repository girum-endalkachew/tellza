"use client";

import React, { useEffect, useState, use, Suspense, useCallback, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { encryptForSpace, decryptWithSpace } from "@/lib/crypto/encryption";
import { generateSpaceIdentity } from "@/lib/crypto/keys";
import { LinkKitModal } from "@/components/signature/link-kit-modal";
import { TellzaLogo } from "@/components/tellza-logo";
import {
  type SentMessageItem,
  getSentMessages,
  addSentMessage,
  checkAllPendingReplies,
  onSentMessagesUpdated,
} from "@/lib/sender-history";
import { SenderOutboxModal } from "@/components/sender/sender-outbox-modal";
import { SentMessagesList } from "@/components/sender/sent-messages-list";
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Share2,
  History,
} from "lucide-react";

interface PublicSpaceData {
  spaceId: string;
  handle: string;
  displayName: string;
  bio?: string;
  acceptsMessages: boolean;
  publicEncryptionKey: string;
  publishedAnswers?: Array<{
    id: string;
    questionExcerpt: string;
    answerText: string;
    publishedAt: string;
  }>;
  activeDrops?: Array<{
    id: string;
    slug: string;
    format: string;
    title: string;
    prompt?: string;
    responseCount: number;
    expiresAt?: string | null;
  }>;
}

interface ActiveThread {
  conversationId: string;
  returnCredential: string;
  senderEncryptionPrivateKey: string;
  questionText: string;
  sentAt: number;
  status: "waiting" | "replied";
  replyText?: string | null;
  replyAt?: string | null;
}

function PublicSpaceContent({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const resolvedParams = use(params);
  const handle = resolvedParams.handle;

  const [loading, setLoading] = useState(true);
  const [space, setSpace] = useState<PublicSpaceData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Message form state
  const [messageText, setMessageText] = useState("");
  const [selectedDropId, setSelectedDropId] = useState<string | null>(null);
  const selectedDrop = space?.activeDrops?.find((d) => d.id === selectedDropId) || null;
  const [requestReply, setRequestReply] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sentSuccessBanner, setSentSuccessBanner] = useState(false);

  // Live sent messages state & outbox modal
  const [sentMessages, setSentMessages] = useState<SentMessageItem[]>([]);
  const [isPollingReplies, setIsPollingReplies] = useState(false);
  const [showOutboxModal, setShowOutboxModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const sentCardRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        const res = await fetch(`/api/u/${handle}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Space not found");
        }
        const data = await res.json();
        setSpace(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load profile");
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [handle]);

  // Load sent messages and subscribe to updates
  useEffect(() => {
    setSentMessages(getSentMessages());
    const unsub = onSentMessagesUpdated(() => {
      setSentMessages(getSentMessages());
    });
    return unsub;
  }, []);

  // Poll for replies safely without re-render thrashing
  const isPollingRef = useRef(false);
  const handleRefreshReplies = useCallback(async () => {
    if (isPollingRef.current) return;
    isPollingRef.current = true;
    setIsPollingReplies(true);
    try {
      const updated = await checkAllPendingReplies(handle);
      setSentMessages(updated);
    } catch (err) {
      console.warn("Polling replies notice:", err);
    } finally {
      setIsPollingReplies(false);
      isPollingRef.current = false;
    }
  }, [handle]);

  // Auto-check for replies while waiting (every 3 seconds)
  useEffect(() => {
    // Initial silent check on mount
    handleRefreshReplies();

    const interval = setInterval(() => {
      const currentList = getSentMessages();
      const hasWaiting = currentList.some(
        (m) =>
          m.status === "waiting" &&
          m.conversationId &&
          m.returnCredential &&
          m.senderEncryptionPrivateKey
      );
      if (hasWaiting) {
        handleRefreshReplies();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [handleRefreshReplies]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!space || !messageText.trim()) return;

    setSubmitError(null);
    setIsSubmitting(true);
    setSentSuccessBanner(false);

    try {
      // 1. Client-Side Encryption: Encrypt plaintext message with owner's public encryption key
      const envelope = encryptForSpace(
        space.publicEncryptionKey,
        messageText.trim(),
        space.spaceId
      );

      // 2. Optional: Generate ephemeral conversation keypair for private accountless reply
      let conversationPayload: {
        senderPublicEncryptionKey: string;
        senderPublicSigningKey: string;
      } | undefined = undefined;

      let ephemeralKeypair: ReturnType<typeof generateSpaceIdentity> | null = null;
      if (requestReply) {
        ephemeralKeypair = generateSpaceIdentity("sender", "Anonymous");
        conversationPayload = {
          senderPublicEncryptionKey: ephemeralKeypair.encryption.publicKey,
          senderPublicSigningKey: ephemeralKeypair.signing.publicKey,
        };
      }

      // 3. Submit encrypted payload to server
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: space.spaceId,
          dropId: selectedDropId || undefined,
          envelope,
          conversation: conversationPayload,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to submit message");
      }

      const result = await res.json();

      // Save sent message to local storage outbox
      addSentMessage({
        recipientHandle: space.handle,
        recipientName: space.displayName,
        recipientSpaceId: space.spaceId,
        text: messageText.trim(),
        sentAt: Date.now(),
        dropId: selectedDropId || undefined,
        dropTitle: selectedDrop?.title || undefined,
        requestReply: Boolean(result.conversation && ephemeralKeypair),
        conversationId: result.conversation?.conversationId || null,
        returnCredential: result.conversation?.returnCredential || null,
        senderEncryptionPrivateKey: ephemeralKeypair?.encryption.privateKey || null,
        status: result.conversation ? "waiting" : "sent",
      });

      setMessageText("");
      setSentSuccessBanner(true);
      setTimeout(() => setSentSuccessBanner(false), 6000);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-2">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono text-muted-foreground">Verifying space...</span>
        </div>
      </div>
    );
  }

  if (error || !space) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
        <div className="w-12 h-12 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center mb-3">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-foreground mb-1">Space Not Available</h1>
        <p className="text-xs text-muted-foreground max-w-sm mb-6">
          {error || "The space you are looking for does not exist or has been paused."}
        </p>
        <Link href="/" className="text-xs text-primary font-medium hover:underline">
          Return to Tellza
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen lg:max-h-screen flex flex-col justify-between p-3.5 sm:p-5 lg:px-8 lg:py-5 max-w-6xl mx-auto w-full lg:overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between py-2 border-b border-border/40 shrink-0 gap-2">
        <div className="flex items-center min-w-0">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <TellzaLogo size={36} showText textClassName="text-xl sm:text-2xl font-bold tracking-tight" />
          </Link>
          <span className="hidden md:inline-block text-xs text-muted-foreground font-normal ml-3.5 pl-3.5 border-l border-border/60 truncate">
            A little honesty. A real connection.
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <Button
            onClick={() => setShowOutboxModal(true)}
            variant="outline"
            size="sm"
            className="text-xs h-8 px-2.5 sm:px-3 rounded-full border-border/80 bg-card/80 hover:bg-card text-foreground shadow-2xs flex items-center gap-1.5 cursor-pointer font-medium transition-colors"
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Sent</span>
            {sentMessages.length > 0 && <span className="font-mono text-[10px]">({sentMessages.length})</span>}
          </Button>

          <Button
            onClick={() => setShowShareModal(true)}
            variant="outline"
            size="sm"
            className="text-xs h-8 px-2.5 sm:px-3 rounded-full border-border/80 bg-card/80 hover:bg-card text-foreground shadow-2xs flex items-center gap-1.5 cursor-pointer font-medium transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Share</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      {/* Hero / Space Info */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="pt-2 sm:pt-3 pb-1 shrink-0"
      >
        <div className="space-y-0.5">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            Send a message to {space.displayName}
          </h1>
          <p className="text-xs sm:text-sm font-mono text-muted-foreground truncate">
            @{space.handle}
            {space.bio && <span className="font-sans ml-2 text-foreground/80">· {space.bio}</span>}
          </p>
        </div>
      </motion.div>

      {/* Active Drops by Owner (Interactive in-page selector, no navigation away) */}
      {space.activeDrops && space.activeDrops.length > 0 && (
        <div className="p-2 rounded-2xl bg-secondary/40 border border-border/60 shrink-0 mb-1">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedDropId(null)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                !selectedDropId
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "bg-card/80 hover:bg-card border border-border/80 text-muted-foreground hover:text-foreground"
              }`}
            >
              Direct Message
            </button>
            {space.activeDrops.map((drop) => {
              const isSelected = selectedDropId === drop.id;
              return (
                <button
                  key={drop.id}
                  type="button"
                  onClick={() => setSelectedDropId(drop.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "bg-card/80 hover:bg-card border border-border/80 text-foreground"
                  }`}
                >
                  <span>{drop.title}</span>
                  <span className={`text-[10px] font-mono ${isSelected ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                    ({drop.responseCount})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content: Side-by-Side Zero-Scroll Layout */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch flex-1 my-2 min-h-0">
        {/* LEFT CARD: Message Composer (7 cols) - Simple, no prompt chips */}
        <motion.div
          initial={{ opacity: 0, x: -15 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35 }}
          className="lg:col-span-7 flex flex-col justify-between surface-card rounded-3xl p-5 sm:p-6 border border-border/80 shadow-xl backdrop-blur-xl overflow-hidden"
        >
          {sentSuccessBanner && (
            <div className="mb-3 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {selectedDropId
                    ? "Response delivered securely to Drop!"
                    : `Message delivered securely! ${requestReply ? "Your private reply will appear in Sent Messages." : ""}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => sentCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className="lg:hidden px-2.5 py-1 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 font-semibold text-[11px] shrink-0 cursor-pointer"
              >
                View ↓
              </button>
            </div>
          )}

          {!space.acceptsMessages && (
            <div className="mb-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-xs flex items-center gap-2 shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{space.displayName} has paused new messages for now.</span>
            </div>
          )}

          {submitError && (
            <div className="mb-3 p-3 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
              <button
                type="button"
                onClick={(e) => handleSendMessage(e as unknown as React.FormEvent)}
                disabled={isSubmitting || !messageText.trim()}
                className="px-2.5 py-1 rounded-lg bg-destructive/15 hover:bg-destructive/25 font-semibold text-[11px] shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          <form onSubmit={handleSendMessage} className="flex-1 flex flex-col justify-between space-y-3 min-h-0">
            {/* Drop Active Indicator */}
            {selectedDrop && (
              <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20 space-y-1 shrink-0">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
                    Drop: {selectedDrop.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedDropId(null)}
                    className="text-[10px] text-muted-foreground hover:text-foreground underline cursor-pointer"
                  >
                    Back to Direct Message
                  </button>
                </div>
                {selectedDrop.prompt && (
                  <p className="text-xs font-medium text-foreground">
                    &ldquo;{selectedDrop.prompt}&rdquo;
                  </p>
                )}
              </div>
            )}

            {/* Textarea Area */}
            <div className="space-y-1 flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between text-xs shrink-0">
                <span className="font-semibold text-foreground">Your message</span>
                <span
                  className={`font-mono text-[11px] ${
                    messageText.length >= 960
                      ? "text-destructive font-semibold"
                      : messageText.length >= 850
                        ? "text-amber-500 font-semibold"
                        : "text-muted-foreground"
                  }`}
                >
                  {messageText.length} / 1000
                </span>
              </div>
              <textarea
                required
                rows={4}
                maxLength={1000}
                disabled={!space.acceptsMessages || isSubmitting}
                placeholder={
                  selectedDrop
                    ? `Reply to "${selectedDrop.title}" anonymously...`
                    : space.acceptsMessages
                    ? "What do you want to say? Say it. Stay unknown... (Ctrl+Enter to send)"
                    : "This space is currently not accepting new messages."
                }
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && messageText.trim() && space.acceptsMessages && !isSubmitting) {
                    e.preventDefault();
                    handleSendMessage(e as unknown as React.FormEvent);
                  }
                }}
                className="w-full flex-1 min-h-[95px] sm:min-h-[110px] max-h-[170px] p-3 sm:p-3.5 rounded-2xl bg-input/40 border border-border text-foreground placeholder:text-muted-foreground text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none transition-all leading-relaxed"
              />
            </div>

            {/* Checkbox Row */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 shrink-0">
              <label
                htmlFor="replyCheckbox"
                className="text-xs font-medium text-foreground flex items-center gap-2 cursor-pointer select-none"
              >
                <input
                  id="replyCheckbox"
                  type="checkbox"
                  checked={requestReply}
                  onChange={(e) => setRequestReply(e.target.checked)}
                  className="w-4 h-4 rounded border-border text-primary focus:ring-ring cursor-pointer accent-[#2b66ff]"
                />
                <span className="text-[11px] sm:text-xs">Allow {space.displayName} to reply secretly</span>
              </label>
              <span className="text-[10px] sm:text-[11px] text-muted-foreground hidden xs:inline">
                Live reply on right
              </span>
            </div>

            {/* Royal Blue Submit Button */}
            <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.97 }}>
              <Button
                type="submit"
                disabled={!space.acceptsMessages || !messageText.trim() || isSubmitting}
                className="w-full py-3 sm:py-3.5 h-auto rounded-2xl bg-[#2b66ff] hover:bg-[#2055dc] text-white font-semibold text-xs sm:text-sm shadow-md shadow-blue-500/15 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0 overflow-hidden"
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2">
                    <motion.span
                      animate={{ x: [0, 16], y: [0, -14], opacity: [1, 0] }}
                      transition={{ duration: 0.55, repeat: Infinity }}
                      className="inline-flex"
                    >
                      <Send className="w-4 h-4 -rotate-45" />
                    </motion.span>
                    <span>Sending secretly...</span>
                  </span>
                ) : sentSuccessBanner ? (
                  <motion.span
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="inline-flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>Delivered!</span>
                  </motion.span>
                ) : (
                  <>
                    <Send className="w-4 h-4 -rotate-45" />
                    <span>{selectedDrop ? "Send Drop Response" : "Send Anonymously"}</span>
                  </>
                )}
              </Button>
            </motion.div>
          </form>
        </motion.div>

        {/* RIGHT CARD: Live Sent Messages & Conversation Card (5 cols) */}
        <motion.div
          ref={sentCardRef}
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.1 }}
          className="lg:col-span-5 flex flex-col surface-card rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-border/80 shadow-xl backdrop-blur-xl overflow-hidden min-h-[340px] sm:min-h-[400px] lg:min-h-0"
        >
          <SentMessagesList
            messages={sentMessages}
            currentHandle={handle}
            isPolling={isPollingReplies}
            onRefresh={handleRefreshReplies}
            className="flex-1"
          />
          {sentMessages.length > 0 && (
            <p className="mt-2 pt-2 border-t border-border/40 text-[10px] text-muted-foreground text-center">
              Tip: Copy a Secret Backup Link to check replies from any device.
            </p>
          )}
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="py-2 border-t border-border/40 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-2 shrink-0">
        <div>Your identity stays yours. Always.</div>
        <div>Be kind. Keep it honest.</div>
        <div className="flex items-center gap-2">
          <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
          <span>·</span>
          <Link href="/terms" className="hover:text-foreground transition-colors">Terms</Link>
          <span>·</span>
          <Link href="/" className="hover:text-foreground transition-colors font-medium">tellza</Link>
        </div>
      </footer>

      {/* Link Kit Sharing Modal */}
      {space && (
        <LinkKitModal
          handle={space.handle}
          displayName={space.displayName}
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* Sender Outbox Modal */}
      <SenderOutboxModal
        isOpen={showOutboxModal}
        onClose={() => setShowOutboxModal(false)}
        messages={sentMessages}
        currentHandle={handle}
        isPolling={isPollingReplies}
        onRefresh={handleRefreshReplies}
      />
    </div>
  );
}

export default function PublicSpacePage(props: {
  params: Promise<{ handle: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PublicSpaceContent {...props} />
    </Suspense>
  );
}
