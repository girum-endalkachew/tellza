"use client";

import React, { useEffect, useState, use, Suspense, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { encryptForSpace, decryptWithSpace } from "@/lib/crypto/encryption";
import { generateSpaceIdentity } from "@/lib/crypto/keys";
import { LinkKitModal } from "@/components/signature/link-kit-modal";
import { QuestionPromptStudio } from "@/components/signature/question-prompt-studio";
import { TellzaLogo } from "@/components/tellza-logo";
import {
  ShieldCheck,
  Send,
  Lock,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  MessageSquare,
  Share2,
  RefreshCw,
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

  // Live in-page reply thread state (no need to open another page)
  const [activeThread, setActiveThread] = useState<ActiveThread | null>(null);
  const [isCheckingReply, setIsCheckingReply] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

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

  // Load existing conversation thread with this space from local device storage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`tellza_thread_${handle}`);
      if (stored) {
        const parsed = JSON.parse(stored) as ActiveThread;
        setActiveThread(parsed);
      }
    } catch {}
  }, [handle]);

  // Function to poll and decrypt private reply from space owner
  const checkReply = useCallback(
    async (thread: ActiveThread) => {
      if (thread.status === "replied" && thread.replyText) return;
      setIsCheckingReply(true);
      try {
        const res = await fetch(`/api/reply/${thread.conversationId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ returnCredential: thread.returnCredential }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.status === "replied" && data.envelope) {
          const decrypted = decryptWithSpace(
            thread.senderEncryptionPrivateKey,
            data.envelope
          );
          const updated: ActiveThread = {
            ...thread,
            status: "replied",
            replyText: decrypted,
            replyAt: data.createdAt,
          };
          setActiveThread(updated);
          localStorage.setItem(`tellza_thread_${handle}`, JSON.stringify(updated));
        }
      } catch (err) {
        console.error("Failed to check reply:", err);
      } finally {
        setIsCheckingReply(false);
      }
    },
    [handle]
  );

  // Auto-check for replies while waiting (every 4 seconds)
  useEffect(() => {
    if (!activeThread || activeThread.status === "replied") return;
    checkReply(activeThread);
    const interval = setInterval(() => {
      checkReply(activeThread);
    }, 4000);
    return () => clearInterval(interval);
  }, [activeThread, checkReply]);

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

      // If reply channel was created, save active thread to localStorage
      if (result.conversation && ephemeralKeypair) {
        const newThread: ActiveThread = {
          conversationId: result.conversation.conversationId,
          returnCredential: result.conversation.returnCredential,
          senderEncryptionPrivateKey: ephemeralKeypair.encryption.privateKey,
          questionText: messageText.trim(),
          sentAt: Date.now(),
          status: "waiting",
          replyText: null,
        };

        setActiveThread(newThread);
        localStorage.setItem(`tellza_thread_${handle}`, JSON.stringify(newThread));
        localStorage.setItem(
          `tellza_reply_${result.conversation.conversationId}`,
          JSON.stringify({
            conversationId: result.conversation.conversationId,
            returnCredential: result.conversation.returnCredential,
            senderEncryptionPrivateKey: ephemeralKeypair.encryption.privateKey,
            createdAt: Date.now(),
          })
        );
      }

      setMessageText("");
      setSentSuccessBanner(true);
      setTimeout(() => setSentSuccessBanner(false), 6000);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyReplyUrl = (thread: ActiveThread) => {
    const url = `${window.location.origin}/reply/${thread.conversationId}?key=${thread.returnCredential}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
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
    <div className="min-h-screen lg:h-screen lg:max-h-screen flex flex-col justify-between p-4 sm:p-5 lg:px-8 lg:py-5 max-w-6xl mx-auto w-full lg:overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between py-2 border-b border-border/40 shrink-0">
        <div className="flex items-center">
          <Link href="/" className="flex items-center gap-2">
            <TellzaLogo size={38} showText textClassName="text-2xl font-bold tracking-tight" />
          </Link>
          <span className="hidden md:inline-block text-xs text-muted-foreground font-normal ml-3.5 pl-3.5 border-l border-border/60">
            A little honesty. A real connection.
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            onClick={() => setShowShareModal(true)}
            variant="outline"
            size="sm"
            className="text-xs h-8 rounded-full border-border/80 bg-card/80 hover:bg-card text-foreground shadow-2xs flex items-center gap-1.5 cursor-pointer font-medium transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      {/* Hero / Space Info */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="pt-3 pb-1 shrink-0"
      >
        <div className="space-y-0.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Send a message to {space.displayName}
          </h1>
          <p className="text-xs sm:text-sm font-mono text-muted-foreground">
            @{space.handle}
            {space.bio && <span className="font-sans ml-2 text-foreground/80">· {space.bio}</span>}
          </p>
        </div>
      </motion.div>

      {/* Active Drops by Owner (Interactive in-page selector, no navigation away) */}
      {space.activeDrops && space.activeDrops.length > 0 && (
        <div className="p-2 rounded-2xl bg-secondary/40 border border-border/60 shrink-0">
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
        {/* LEFT CARD: Message Composer (7 cols) */}
        <motion.div
          initial={{ opacity: 0, x: -15 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35 }}
          className="lg:col-span-7 flex flex-col justify-between surface-card rounded-3xl p-5 sm:p-6 border border-border/80 shadow-xl backdrop-blur-xl overflow-hidden"
        >
          {sentSuccessBanner && (
            <div className="mb-3 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2 shrink-0">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {selectedDropId
                  ? "Response delivered securely to Drop!"
                  : `Message delivered securely! ${requestReply ? "Your private reply will appear right on the right card." : ""}`}
              </span>
            </div>
          )}

          {submitError && (
            <div className="mb-3 p-3 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2 shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleSendMessage} className="flex-1 flex flex-col justify-between space-y-3 min-h-0">
            {/* Drop Active Indicator OR Minimal Prompt Suggestions */}
            {selectedDrop ? (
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
            ) : (
              space.acceptsMessages && (
                <div className="space-y-1.5 shrink-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <span>Need inspiration? Pick a prompt:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "What song instantly reminds you of me?",
                      "What is my biggest green flag?",
                      "Rate my aesthetic from 1 to 10 honestly",
                    ].map((promptText) => (
                      <button
                        key={promptText}
                        type="button"
                        onClick={() => setMessageText(promptText)}
                        className="text-xs px-2.5 py-1 rounded-xl bg-secondary/80 hover:bg-secondary text-secondary-foreground border border-border/80 transition-colors cursor-pointer text-left truncate max-w-[260px]"
                      >
                        {promptText}
                      </button>
                    ))}
                  </div>
                </div>
              )
            )}

            {/* Textarea Area */}
            <div className="space-y-1 flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between text-xs shrink-0">
                <span className="font-semibold text-foreground">Your message</span>
                <span className="font-mono text-[11px] text-muted-foreground">{messageText.length} / 1000</span>
              </div>
              <textarea
                required
                rows={3}
                maxLength={1000}
                disabled={!space.acceptsMessages || isSubmitting}
                placeholder={
                  selectedDrop
                    ? `Reply to "${selectedDrop.title}" anonymously...`
                    : space.acceptsMessages
                    ? "What do you want to say? Say it. Stay unknown..."
                    : "This space is currently not accepting new messages."
                }
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="w-full flex-1 min-h-[90px] max-h-[140px] p-3.5 rounded-2xl bg-input/40 border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none transition-all"
              />
            </div>

            {/* Checkbox Row */}
            <div className="flex items-center justify-between pt-1 shrink-0">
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
                <span>Allow {space.displayName} to reply to this message</span>
              </label>
              <span className="text-[11px] text-muted-foreground">
                See reply on right
              </span>
            </div>

            {/* Royal Blue Submit Button */}
            <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
              <Button
                type="submit"
                disabled={!space.acceptsMessages || !messageText.trim() || isSubmitting}
                className="w-full py-3.5 h-auto rounded-2xl bg-[#2b66ff] hover:bg-[#2055dc] text-white font-semibold text-sm shadow-md shadow-blue-500/15 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
              >
                {isSubmitting ? (
                  <span>Sending secretly...</span>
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

        {/* RIGHT CARD: Live Conversation Card (5 cols) */}
        <motion.div
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.1 }}
          className="lg:col-span-5 flex flex-col justify-between surface-card rounded-3xl p-5 sm:p-6 border border-border/80 shadow-xl backdrop-blur-xl overflow-hidden"
        >
          <div className="border-b border-border/50 pb-2.5 shrink-0 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Your conversation
              </h2>
              <p className="text-xs text-muted-foreground">
                Only you and {space.displayName} can see this.
              </p>
            </div>

            {activeThread && activeThread.status === "replied" && (
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[11px] font-medium">
                <CheckCircle2 className="w-3 h-3" />
                <span>Replied</span>
              </div>
            )}
          </div>

          {/* Conversation Body */}
          <div className="flex-1 my-3 flex flex-col justify-center min-h-0 overflow-y-auto space-y-3">
            {activeThread ? (
              <div className="space-y-3 my-auto">
                {/* User's asked question card */}
                <div className="bg-background/80 rounded-2xl p-3.5 border border-border/60 shadow-2xs space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                    YOU ASKED ANONYMOUSLY
                  </span>
                  <p className="text-sm font-semibold text-foreground">
                    &ldquo;{activeThread.questionText}&rdquo;
                  </p>
                </div>

                {/* Reply or Waiting status */}
                {activeThread.status === "replied" && activeThread.replyText ? (
                  <div className="p-3.5 rounded-2xl bg-primary/10 border border-primary/20 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-primary">
                        {space.displayName} replied:
                      </span>
                      {activeThread.replyAt && (
                        <span className="text-[10px] font-mono text-muted-foreground">
                          {new Date(activeThread.replyAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-foreground leading-relaxed whitespace-pre-wrap">
                      {activeThread.replyText}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                      <MessageSquare className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span>A little patience, a real reply.</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {space.displayName} hasn&apos;t replied yet. We&apos;ll automatically check and show their reply here.
                    </p>
                  </div>
                )}

                {/* Backup Button */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => copyReplyUrl(activeThread)}
                  className="w-full bg-background/90 hover:bg-background border-border/80 rounded-2xl py-2.5 h-auto text-xs font-semibold text-foreground shadow-2xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? "Secret Link Copied!" : "Copy Secret Backup Link"}</span>
                </Button>
              </div>
            ) : (
              <div className="bg-background/60 rounded-2xl p-4 border border-dashed border-border/80 text-center space-y-2 my-auto">
                <MessageSquare className="w-6 h-6 text-muted-foreground mx-auto" />
                <p className="text-xs text-foreground font-semibold">
                  Your private reply appears here
                </p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Type your message on the left. When {space.displayName} replies, their response automatically decrypts right here in real time.
                </p>
              </div>
            )}
          </div>

          {/* Card Footer */}
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/50 shrink-0">
            <span className="flex items-center gap-1.5">
              <Lock className="w-3 h-3" /> No account needed
            </span>
            {isCheckingReply && (
              <span className="font-mono">Checking...</span>
            )}
          </div>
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
