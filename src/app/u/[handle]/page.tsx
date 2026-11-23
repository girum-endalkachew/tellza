"use client";

import React, { useEffect, useState, use, Suspense } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { encryptForSpace } from "@/lib/crypto/encryption";
import { generateSpaceIdentity } from "@/lib/crypto/keys";
import { LinkKitModal } from "@/components/signature/link-kit-modal";
import { QuestionPromptStudio } from "@/components/signature/question-prompt-studio";
import {
  ShieldCheck,
  Send,
  Lock,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ArrowRight,
  MessageSquare,
  Share2,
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
  const [submissionResult, setSubmissionResult] = useState<{
    messageId: string;
    conversation?: {
      conversationId: string;
      returnCredential: string;
    } | null;
  } | null>(null);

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

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!space || !messageText.trim()) return;

    setSubmitError(null);
    setIsSubmitting(true);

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

      // If reply channel was created, save ephemeral private key to sender's localStorage
      if (result.conversation && ephemeralKeypair) {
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

      setSubmissionResult(result);
      setMessageText("");
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyReplyUrl = () => {
    if (!submissionResult?.conversation) return;
    const url = `${window.location.origin}/reply/${submissionResult.conversation.conversationId}?key=${submissionResult.conversation.returnCredential}`;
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
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-6 md:p-8 max-w-2xl mx-auto w-full">
      {/* Header */}
      <header className="flex items-center justify-between py-2 border-b border-border/40 mb-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-[#0245EC] flex items-center justify-center shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#D9FF3A]" />
          </div>
          <span className="font-semibold text-lg text-foreground font-mono">tellza</span>
        </Link>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setShowShareModal(true)}
            variant="outline"
            size="sm"
            className="text-xs h-8 rounded-lg flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center py-4">
        <AnimatePresence mode="wait">
          {!submissionResult ? (
            <motion.div
              key="composer"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Space Badge & Info */}
              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-medium border border-border/60">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                  <span>End-to-End Encrypted Message</span>
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
                  Send a message to {space.displayName}
                </h1>
                <p className="text-xs font-mono text-muted-foreground">
                  @{space.handle} · Identity verified
                </p>
                {space.bio && (
                  <p className="text-sm text-muted-foreground max-w-md mx-auto pt-1">
                    {space.bio}
                  </p>
                )}
              </div>

              {/* Message Composer Card */}
              <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm">
                {submitError && (
                  <div className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <form onSubmit={handleSendMessage} className="space-y-4">
                  {space.acceptsMessages && (
                    <QuestionPromptStudio onSelectPrompt={(text) => setMessageText(text)} />
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Write honestly and respectfully</span>
                      <span className="font-mono text-[11px]">{messageText.length} / 1000</span>
                    </div>
                    <textarea
                      required
                      rows={5}
                      maxLength={1000}
                      disabled={!space.acceptsMessages || isSubmitting}
                      placeholder={
                        space.acceptsMessages
                          ? "What do you want to say? Say it. Stay unknown..."
                          : "This space is currently not accepting new messages."
                      }
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-input/40 border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none transition-all"
                    />
                  </div>

                  {/* Private Reply Option */}
                  <div className="flex items-center justify-between pt-1 pb-2 border-b border-border/40">
                    <label
                      htmlFor="replyCheckbox"
                      className="text-xs text-foreground font-medium flex items-center gap-2 cursor-pointer select-none"
                    >
                      <input
                        id="replyCheckbox"
                        type="checkbox"
                        checked={requestReply}
                        onChange={(e) => setRequestReply(e.target.checked)}
                        className="rounded border-border text-primary focus:ring-ring w-4 h-4 cursor-pointer"
                      />
                      <span>Allow {space.displayName} to reply to this message</span>
                    </label>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      Accountless reply
                    </span>
                  </div>

                  {/* Trust Footer inside Card */}
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                    <div className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-primary" />
                      <span>Encrypted in browser before sending</span>
                    </div>
                    <span className="font-mono">No IP logged</span>
                  </div>

                  <Button
                    type="submit"
                    disabled={!space.acceptsMessages || !messageText.trim() || isSubmitting}
                    size="lg"
                    className="w-full h-11 text-sm font-medium rounded-xl cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <span>Encrypting & Sending...</span>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Send Encrypted Message</span>
                      </>
                    )}
                  </Button>
                </form>
              </div>
            </motion.div>
          ) : (
            /* STATE 2: SUCCESS RECEIPT */
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm text-center space-y-6"
            >
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  Message Sent Securely
                </h2>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                  Your message was encrypted client-side and delivered to {space.displayName}’s
                  inbox.
                </p>
              </div>

              {/* Private Reply Link Card if enabled */}
              {submissionResult.conversation && (
                <div className="bg-secondary/40 border border-border rounded-xl p-4 text-left space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <MessageSquare className="w-4 h-4 text-primary" />
                      Save Your Private Reply Link
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/10 text-primary">
                      One-time key
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-normal">
                    Because you have no account, bookmark or copy this secret link to read{" "}
                    {space.displayName}’s response when they reply.
                  </p>

                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      onClick={copyReplyUrl}
                      variant="outline"
                      className="w-full text-xs font-medium h-9 rounded-lg border-border/80 text-foreground flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Copied secret link to clipboard!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Private Reply Link</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center justify-center gap-3">
                <Button
                  onClick={() => setSubmissionResult(null)}
                  variant="outline"
                  className="text-xs h-9 rounded-xl border-border/80 text-foreground cursor-pointer"
                >
                  Send another message
                </Button>
                <Link
                  href="/"
                  className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1"
                >
                  <span>Create your own Tellza space</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Link Kit Sharing Modal */}
      {space && (
        <LinkKitModal
          handle={space.handle}
          displayName={space.displayName}
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* Footer */}
      <footer className="py-4 text-center border-t border-border/30 mt-8">
        <p className="text-xs text-muted-foreground font-mono">
          Tellza · Say it. Stay unknown.
        </p>
      </footer>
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
