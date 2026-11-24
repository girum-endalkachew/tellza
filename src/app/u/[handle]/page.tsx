"use client";

import React, { useEffect, useState, use, Suspense, useCallback } from "react";
import Link from "next/link";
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
  Sparkles,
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
    <div className="min-h-screen bg-[#fbfbf9] dark:bg-neutral-950 flex flex-col justify-between p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full">
      {/* Header */}
      <header className="flex items-center justify-between py-3 border-b border-neutral-200/60 dark:border-neutral-800 mb-2">
        <div className="flex items-center">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white font-sans">
              tellza
            </span>
          </Link>
          <span className="hidden sm:inline-block text-xs text-neutral-400 font-normal ml-3.5 pl-3.5 border-l border-neutral-200 dark:border-neutral-800">
            A little honesty. A real connection.
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="h-8 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 text-xs px-3.5 shadow-2xs hover:bg-neutral-50 dark:hover:bg-neutral-750 flex items-center gap-1.5 cursor-pointer font-medium transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center py-4 space-y-6">
        {/* Space Badge & Info */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pt-4 pb-2">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
              Send a message to {space.displayName}
            </h1>
            <p className="text-sm font-mono text-neutral-400">
              @{space.handle}
            </p>
            {space.bio && (
              <p className="text-xs text-neutral-500 max-w-xl pt-1 leading-relaxed">
                {space.bio}
              </p>
            )}
          </div>

          <div className="shrink-0 self-start sm:self-center">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ebf5ed] dark:bg-emerald-950/40 text-[#256e30] dark:text-emerald-400 text-xs font-medium border border-[#d3ecd5] dark:border-emerald-900/50 shadow-2xs">
              <Lock className="w-3.5 h-3.5" />
              <span>100% Anonymous &amp; Private</span>
            </div>
          </div>
        </div>

        {/* Active Drops by Owner */}
        {space.activeDrops && space.activeDrops.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-primary/10 via-accent/10 to-transparent border border-primary/20 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Active Drops</span>
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">
                Join focused session
              </span>
            </div>
            <div className="flex flex-col sm:flex-row flex-wrap gap-2">
              {space.activeDrops.map((drop) => (
                <Link
                  key={drop.id}
                  href={`/u/${space.handle}/drops/${drop.slug}`}
                  className="flex-1 min-w-[200px] p-2.5 rounded-xl bg-card/80 hover:bg-card border border-border/80 hover:border-primary/50 transition-all text-left flex items-center justify-between gap-2 shadow-2xs group"
                >
                  <div className="space-y-0.5 truncate">
                    <span className="text-xs font-bold text-foreground block truncate group-hover:text-primary transition-colors">
                      {drop.title}
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground capitalize">
                      {drop.format} · {drop.responseCount} responses
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20 shrink-0">
                    Join
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Two-Column Grid: Composer Card (Left) & Conversation Card (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Composer Card (7 cols) */}
          <div className="lg:col-span-7 bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 sm:p-7 shadow-2xs space-y-4">
            {sentSuccessBanner && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Message delivered securely! {requestReply ? "Your private reply will appear right in the conversation card." : ""}
                </span>
              </div>
            )}

            {submitError && (
              <div className="p-3.5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSendMessage} className="space-y-4">
              {/* Minimal Inspiration Prompts (No surprise me button, clean subtle ideas) */}
              {space.acceptsMessages && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                    <span>Need inspiration? Pick a prompt:</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "What song instantly reminds you of me?",
                      "What is my biggest green flag?",
                      "If we were in a movie together, what would our plot be?",
                      "Rate my aesthetic from 1 to 10 honestly",
                      "What is something silly you remember about me?",
                    ].map((promptText) => (
                      <button
                        key={promptText}
                        type="button"
                        onClick={() => setMessageText(promptText)}
                        className="text-xs px-3 py-1.5 rounded-xl bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-750 text-neutral-600 dark:text-neutral-300 border border-neutral-200/70 dark:border-neutral-700/60 transition-colors cursor-pointer text-left truncate max-w-[280px]"
                      >
                        {promptText}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Textarea Area */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-neutral-800 dark:text-neutral-200">Your message</span>
                  <span className="font-mono text-[11px] text-neutral-400">{messageText.length} / 1000</span>
                </div>
                <textarea
                  required
                  rows={4}
                  maxLength={1000}
                  disabled={!space.acceptsMessages || isSubmitting}
                  placeholder={
                    space.acceptsMessages
                      ? "What do you want to say? Say it. Stay unknown..."
                      : "This space is currently not accepting new messages."
                  }
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  className="w-full p-4 rounded-2xl bg-neutral-50/80 dark:bg-neutral-950/60 border border-neutral-200/70 dark:border-neutral-800 text-neutral-900 dark:text-white placeholder:text-neutral-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none min-h-[140px] transition-all"
                />
              </div>

              {/* Checkbox Row */}
              <div className="flex items-center justify-between pt-1 pb-1">
                <label
                  htmlFor="replyCheckbox"
                  className="text-xs sm:text-sm font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-2 cursor-pointer select-none"
                >
                  <input
                    id="replyCheckbox"
                    type="checkbox"
                    checked={requestReply}
                    onChange={(e) => setRequestReply(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 text-blue-600 focus:ring-blue-500 cursor-pointer accent-[#2b66ff]"
                  />
                  <span>Allow {space.displayName} to reply to this message</span>
                </label>
                <span className="text-xs text-neutral-400">
                  See reply right here
                </span>
              </div>

              {/* Royal Blue Send Button */}
              <Button
                type="submit"
                disabled={!space.acceptsMessages || !messageText.trim() || isSubmitting}
                className="w-full py-4 h-auto rounded-2xl bg-[#2b66ff] hover:bg-[#2055dc] text-white font-semibold text-sm sm:text-base shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Sending secretly...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4 -rotate-45" />
                    <span>Send Anonymously</span>
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* RIGHT: Conversation Card (5 cols) */}
          <div className="lg:col-span-5 bg-[#f4f4f0] dark:bg-neutral-900/60 border border-neutral-200/70 dark:border-neutral-800 rounded-3xl p-6 sm:p-7 space-y-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                Your conversation
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Only you and {space.displayName} can see this.
              </p>
            </div>

            {activeThread ? (
              <div className="space-y-4">
                {/* Status pill */}
                <div>
                  {activeThread.status === "replied" ? (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Replied</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fef3c7] text-[#92400e] border border-[#fde68a] text-xs font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                      <span>Waiting for reply</span>
                    </div>
                  )}
                </div>

                {/* User's asked question card */}
                <div className="bg-white dark:bg-neutral-800 rounded-2xl p-4 border border-neutral-200/60 dark:border-neutral-700/60 shadow-2xs space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                    YOU ASKED ANONYMOUSLY
                  </span>
                  <p className="text-base font-semibold text-neutral-900 dark:text-white">
                    &ldquo;{activeThread.questionText}&rdquo;
                  </p>
                </div>

                {/* Reply or Waiting notice */}
                {activeThread.status === "replied" && activeThread.replyText ? (
                  <div className="p-4 rounded-2xl bg-white dark:bg-neutral-800 border border-emerald-200/80 dark:border-emerald-900/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        {space.displayName} replied:
                      </span>
                      {activeThread.replyAt && (
                        <span className="text-[10px] font-mono text-neutral-400">
                          {new Date(activeThread.replyAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-neutral-900 dark:text-white leading-relaxed whitespace-pre-wrap">
                      {activeThread.replyText}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                      <MessageSquare className="w-4 h-4 text-neutral-500 shrink-0" />
                      <span>A little patience, a real reply.</span>
                    </div>
                    <p className="text-xs text-neutral-500 leading-relaxed">
                      {space.displayName} hasn&apos;t replied yet. We&apos;ll automatically check and show their reply here.
                    </p>
                  </div>
                )}

                {/* Backup Button */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => copyReplyUrl(activeThread)}
                  className="w-full bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-750 border-neutral-200/80 dark:border-neutral-700 rounded-2xl py-3 h-auto text-xs font-semibold text-neutral-700 dark:text-neutral-200 shadow-2xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? "Secret Link Copied!" : "Copy Secret Backup Link"}</span>
                </Button>

                {/* Conversation Card Footer */}
                <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-2 border-t border-neutral-200/50 dark:border-neutral-800">
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3 h-3" /> No account needed
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {isCheckingReply ? "Checking..." : "Checking..."}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-white/70 dark:bg-neutral-800/60 rounded-2xl p-5 border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-2">
                  <MessageSquare className="w-6 h-6 text-neutral-400 mx-auto" />
                  <p className="text-xs text-neutral-700 dark:text-neutral-200 font-semibold">
                    Your private reply will appear right here
                  </p>
                  <p className="text-[11px] text-neutral-500 leading-relaxed">
                    Type your message on the left. Once sent, {space.displayName}&apos;s reply will appear and decrypt directly on this device.
                  </p>
                </div>
                <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-2 border-t border-neutral-200/50 dark:border-neutral-800">
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3 h-3" /> No account needed
                  </span>
                  <span>100% Anonymous</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 pt-6 border-t border-neutral-200/60 dark:border-neutral-800 flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-400 gap-3">
        <div>Your identity stays yours. Always.</div>
        <div>Be kind. Keep it honest.</div>
        <div className="flex items-center gap-2">
          <Link href="/privacy" className="hover:text-neutral-600 transition-colors">Privacy</Link>
          <span>·</span>
          <Link href="/terms" className="hover:text-neutral-600 transition-colors">Terms</Link>
          <span>·</span>
          <Link href="/" className="hover:text-neutral-600 transition-colors font-medium">tellza</Link>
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
