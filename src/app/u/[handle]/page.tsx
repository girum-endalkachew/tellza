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
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-6 md:p-8 max-w-xl mx-auto w-full">
      {/* Header */}
      <header className="flex items-center justify-between py-2.5 border-b border-border/40 mb-6">
        <Link href="/" className="flex items-center gap-2">
          <TellzaLogo size={42} showText textClassName="text-2xl font-bold tracking-tight" />
        </Link>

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

      {/* Main Content (Centered) */}
      <main className="flex-1 flex flex-col justify-center py-4 space-y-6">
        {/* Space Mascot, Badge & Info */}
        <div className="text-center space-y-3">
          <div className="flex justify-center transition-transform hover:scale-105 duration-200">
            <TellzaLogo size={68} priority />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-medium border border-emerald-500/25 shadow-2xs">
            <Lock className="w-3.5 h-3.5" />
            <span>100% Anonymous &amp; Private</span>
          </div>

          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Send a message to {space.displayName}
            </h1>
            <p className="text-xs sm:text-sm font-mono text-muted-foreground">
              @{space.handle}
            </p>
            {space.bio && (
              <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto pt-1 leading-relaxed">
                {space.bio}
              </p>
            )}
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

        {/* Message Composer Card (Cropped Card in the Middle) */}
        <div className="surface-card rounded-3xl p-6 sm:p-7 border border-border/80 shadow-xl backdrop-blur-xl space-y-4">
          {sentSuccessBanner && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Message delivered securely! {requestReply ? "Your private reply will appear right below." : ""}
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
            {/* Minimal Prompt Suggestions (clean subtle pills, no surprise me button) */}
            {space.acceptsMessages && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <span>Need inspiration? Pick a prompt:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "What song instantly reminds you of me?",
                    "What is my biggest green flag?",
                    "Rate my aesthetic from 1 to 10 honestly",
                    "What is something silly you remember about me?",
                  ].map((promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      onClick={() => setMessageText(promptText)}
                      className="text-xs px-3 py-1.5 rounded-xl bg-secondary/80 hover:bg-secondary text-secondary-foreground border border-border/80 transition-colors cursor-pointer text-left truncate max-w-[280px]"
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
                <span className="font-semibold text-foreground">Your message</span>
                <span className="font-mono text-[11px] text-muted-foreground">{messageText.length} / 1000</span>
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
                className="w-full p-4 rounded-2xl bg-input/40 border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none min-h-[130px] transition-all"
              />
            </div>

            {/* Checkbox Row */}
            <div className="flex items-center justify-between pt-1 pb-1">
              <label
                htmlFor="replyCheckbox"
                className="text-xs sm:text-sm font-medium text-foreground flex items-center gap-2 cursor-pointer select-none"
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
              <span className="text-xs text-muted-foreground">
                See reply right here
              </span>
            </div>

            {/* Royal Blue Submit Button */}
            <Button
              type="submit"
              disabled={!space.acceptsMessages || !messageText.trim() || isSubmitting}
              className="w-full py-4 h-auto rounded-2xl bg-[#2b66ff] hover:bg-[#2055dc] text-white font-semibold text-sm sm:text-base shadow-md shadow-blue-500/15 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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

        {/* Live Conversation Thread (Appears right below the composer card) */}
        {activeThread && (
          <div className="surface-card rounded-3xl p-6 sm:p-7 border border-border/80 shadow-xl backdrop-blur-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Your conversation
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Only you and {space.displayName} can see this.
                </p>
              </div>

              {activeThread.status === "replied" ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Replied</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 text-xs font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  <span>Waiting for reply</span>
                </div>
              )}
            </div>

            {/* User's asked question card */}
            <div className="bg-background/80 rounded-2xl p-4 border border-border/60 shadow-2xs space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                YOU ASKED ANONYMOUSLY
              </span>
              <p className="text-base font-semibold text-foreground">
                &ldquo;{activeThread.questionText}&rdquo;
              </p>
            </div>

            {/* Reply or Waiting status */}
            {activeThread.status === "replied" && activeThread.replyText ? (
              <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20 space-y-2">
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
              <div className="space-y-1 pt-1">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-foreground">
                  <MessageSquare className="w-4 h-4 text-muted-foreground shrink-0" />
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
              className="w-full bg-background/90 hover:bg-background border-border/80 rounded-2xl py-3 h-auto text-xs font-semibold text-foreground shadow-2xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? "Secret Link Copied!" : "Copy Secret Backup Link"}</span>
            </Button>

            {/* Live Sync Footer */}
            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/50">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3 h-3" /> No account needed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {isCheckingReply ? "Checking..." : "Checking..."}
              </span>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-8 pt-6 border-t border-border/40 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-3">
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
