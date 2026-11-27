"use client";

import React, { useState, useEffect, use, Suspense, useCallback, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { TellzaLogo } from "@/components/tellza-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { encryptForSpace } from "@/lib/crypto/encryption";
import { generateSpaceIdentity } from "@/lib/crypto/keys";
import { getRandomBytes, bytesToHex } from "@/lib/crypto/utils";
import {
  Sparkles,
  Lock,
  Send,
  CheckCircle2,
  AlertCircle,
  Clock,
  Users,
  Vote,
  Flag,
  ArrowLeft,
  Pause,
  XCircle,
  HelpCircle,
  MessageSquare,
  Heart,
  Lightbulb,
  Radio,
  Tag,
  History,
} from "lucide-react";
import {
  type SentMessageItem,
  getSentMessages,
  addSentMessage,
  checkAllPendingReplies,
  onSentMessagesUpdated,
} from "@/lib/sender-history";
import { SenderOutboxModal } from "@/components/sender/sender-outbox-modal";

interface PublicDropData {
  drop: {
    id: string;
    slug: string;
    format: "ama" | "feedback" | "impressions" | "suggestions" | "pulse";
    title: string;
    prompt: string;
    status: "live" | "paused" | "closed" | "expired" | "cap_reached";
    expiresAt: string | null;
    responseCap: number | null;
    responseCount: number;
    categories: string[];
    pulseOptions?: Array<{
      id: string;
      label: string;
      order: number;
      voteCount: number;
    }>;
  };
  space: {
    spaceId: string;
    handle: string;
    displayName: string;
    bio: string;
    theme: string;
    publicEncryptionKey: string;
  };
}

function PublicDropContent({
  params,
}: {
  params: Promise<{ handle: string; slug: string }>;
}) {
  const resolvedParams = use(params);
  const handle = resolvedParams.handle;
  const slug = resolvedParams.slug;

  const [data, setData] = useState<PublicDropData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Text format input state
  const [inputText, setInputText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [requestReply, setRequestReply] = useState(false);

  // Pulse format voting state
  const [selectedOptionId, setSelectedOptionId] = useState<string>("");
  const [voteExplanation, setVoteExplanation] = useState("");
  const [pulseResults, setPulseResults] = useState<
    Array<{ id: string; label: string; voteCount: number; percentage: number }> | null
  >(null);

  // Submitting / Result state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  // Sent messages & outbox modal state
  const [sentMessages, setSentMessages] = useState<SentMessageItem[]>([]);
  const [showOutboxModal, setShowOutboxModal] = useState(false);
  const [isPollingReplies, setIsPollingReplies] = useState(false);

  useEffect(() => {
    setSentMessages(getSentMessages());
    const unsub = onSentMessagesUpdated(() => {
      setSentMessages(getSentMessages());
    });
    return unsub;
  }, []);

  const isPollingRef = useRef(false);
  const handleRefreshReplies = useCallback(async () => {
    if (isPollingRef.current) return;
    isPollingRef.current = true;
    setIsPollingReplies(true);
    try {
      const updated = await checkAllPendingReplies(handle);
      setSentMessages(updated);
    } catch (err) {
      console.warn("Polling drop replies notice:", err);
    } finally {
      setIsPollingReplies(false);
      isPollingRef.current = false;
    }
  }, [handle]);

  // Auto-check for replies while waiting (every 3.5 seconds)
  useEffect(() => {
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
    }, 3500);

    return () => clearInterval(interval);
  }, [handleRefreshReplies]);

  // Load public drop details
  useEffect(() => {
    async function loadPublicDrop() {
      try {
        setLoading(true);
        setLoadError(null);
        const res = await fetch(`/api/u/${handle}/drops/${slug}`);
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Drop not found");
        }
        const json = await res.json();
        setData(json);
        if (json.drop.categories && json.drop.categories.length > 0) {
          setSelectedCategory(json.drop.categories[0]);
        }
      } catch (err: unknown) {
        setLoadError(err instanceof Error ? err.message : "Failed to load Drop");
      } finally {
        setLoading(false);
      }
    }

    if (handle && slug) {
      loadPublicDrop();
    }
  }, [handle, slug]);

  // Handle Text Submission (AMA, Feedback, Impressions, Suggestions)
  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !inputText.trim()) return;

    try {
      setIsSubmitting(true);
      setSubmitError(null);

      // Prepend category if chosen
      const finalPlaintext = selectedCategory
        ? `[${selectedCategory}] ${inputText.trim()}`
        : inputText.trim();

      // Client-side encryption: encrypt with space public encryption key
      const envelope = encryptForSpace(
        data.space.publicEncryptionKey,
        finalPlaintext,
        data.space.spaceId
      );

      // Optional ephemeral conversation keypair for private reply
      let conversationPayload = undefined;
      let ephemeralKeypair: ReturnType<typeof generateSpaceIdentity> | null = null;
      if (requestReply) {
        ephemeralKeypair = generateSpaceIdentity("sender", "Anonymous");
        conversationPayload = {
          senderPublicEncryptionKey: ephemeralKeypair.encryption.publicKey,
          senderPublicSigningKey: ephemeralKeypair.signing.publicKey,
        };
      }

      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: data.space.spaceId,
          dropId: data.drop.id,
          envelope,
          conversation: conversationPayload,
        }),
      });

      if (!res.ok) {
        const resErr = await res.json().catch(() => ({}));
        throw new Error(resErr.error || "Failed to submit response");
      }

      const resJson = await res.json();

      // Save sent message to local outbox
      addSentMessage({
        recipientHandle: handle,
        recipientName: data.space.displayName,
        recipientSpaceId: data.space.spaceId,
        text: finalPlaintext,
        sentAt: Date.now(),
        dropId: data.drop.id,
        dropTitle: data.drop.title,
        requestReply: Boolean(requestReply && ephemeralKeypair),
        conversationId: resJson.conversation?.conversationId || null,
        returnCredential: resJson.conversation?.returnCredential || null,
        senderEncryptionPrivateKey: ephemeralKeypair?.encryption.privateKey || null,
        status: resJson.conversation ? "waiting" : "sent",
      });

      setIsSuccess(true);
      setInputText("");
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Pulse Vote
  const handlePulseVote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !selectedOptionId) return;

    try {
      setIsSubmitting(true);
      setSubmitError(null);

      // Client anonymous session token from localStorage to prevent duplicate votes
      let visitorToken = localStorage.getItem("tellza_visitor_token");
      if (!visitorToken) {
        visitorToken = bytesToHex(getRandomBytes(16));
        localStorage.setItem("tellza_visitor_token", visitorToken);
      }

      const res = await fetch(`/api/drops/${data.drop.id}/pulse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          optionId: selectedOptionId,
          token: visitorToken,
          explanation: voteExplanation.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const resErr = await res.json().catch(() => ({}));
        throw new Error(resErr.error || "Failed to record vote");
      }

      const resData = await res.json();
      setPulseResults(resData.results || []);
      setIsSuccess(true);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Failed to vote");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="text-xs font-mono text-muted-foreground animate-pulse">
          Loading Drop...
        </div>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-4 space-y-4">
        <AlertCircle className="w-8 h-8 text-destructive" />
        <h2 className="text-lg font-bold">Drop Unavailable</h2>
        <p className="text-xs text-muted-foreground max-w-sm text-center">
          {loadError || "This Drop could not be found or has expired."}
        </p>
        <Link href={`/u/${handle}`}>
          <Button variant="outline" size="sm" className="rounded-full">
            Visit @{handle}&apos;s Space
          </Button>
        </Link>
      </div>
    );
  }

  const { drop, space } = data;
  const isPulse = drop.format === "pulse";
  const isDropOpen = drop.status === "live";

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

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background text-foreground p-4 sm:p-6 md:p-8 max-w-2xl mx-auto w-full">
      {/* Top Header */}
      <header className="flex items-center justify-between py-2 border-b border-border/40 mb-6">
        <Link href={`/u/${handle}`} className="flex items-center gap-2 group">
          <TellzaLogo size={36} showText textClassName="text-xl font-bold tracking-tight" />
        </Link>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setShowOutboxModal(true)}
            variant="outline"
            size="sm"
            className="text-xs h-8 rounded-full border-border/80 bg-card/80 hover:bg-card text-foreground shadow-2xs flex items-center gap-1.5 cursor-pointer font-medium transition-colors"
          >
            <History className="w-3.5 h-3.5" />
            <span>Sent {sentMessages.length > 0 && `(${sentMessages.length})`}</span>
          </Button>
          <Link
            href={`/u/${handle}`}
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 p-1 rounded-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">@{handle}&apos;s Space</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 flex flex-col justify-center space-y-6">
        {/* Drop Headline Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border/70 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {getFormatIcon(drop.format)}
              <span className="text-xs font-semibold text-primary capitalize font-mono">
                {drop.format} Drop
              </span>
            </div>

            {/* Status indicator */}
            {drop.status === "live" ? (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Active
              </span>
            ) : drop.status === "paused" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                <Pause className="w-3 h-3" />
                Paused
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-500/10 text-zinc-500 border border-zinc-500/20">
                <XCircle className="w-3 h-3" />
                Closed
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="text-xs text-muted-foreground font-mono">
              From @{space.handle} ({space.displayName})
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {drop.title}
            </h1>
            {drop.prompt && (
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed pt-1">
                {drop.prompt}
              </p>
            )}
          </div>

          {/* Expiry / Cap Notice */}
          <div className="pt-2 flex items-center justify-between text-[11px] font-mono text-muted-foreground border-t border-border/40">
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>
                {drop.responseCount} {drop.responseCount === 1 ? "response" : "responses"}
                {drop.responseCap && ` (Cap: ${drop.responseCap})`}
              </span>
            </div>
            {drop.expiresAt && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {new Date(drop.expiresAt) > new Date()
                    ? `Ends ${new Date(drop.expiresAt).toLocaleDateString([], { month: "short", day: "numeric", hour: "numeric" })}`
                    : "Concluded"}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* CLOSED / PAUSED NOTICE */}
        {!isDropOpen && (
          <div className="p-6 rounded-2xl bg-secondary/50 border border-border/60 text-center space-y-2">
            <div className="w-10 h-10 rounded-xl bg-secondary mx-auto flex items-center justify-center text-muted-foreground">
              {drop.status === "paused" ? <Pause className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            </div>
            <h3 className="text-sm font-bold text-foreground">
              {drop.status === "paused"
                ? "This Drop is temporarily paused"
                : "This Drop has ended"}
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {drop.status === "paused"
                ? "The owner has paused submissions. Please check back shortly."
                : "This session has reached its conclusion or capacity limit. You can still visit their profile."}
            </p>
            <div className="pt-2">
              <Link href={`/u/${handle}`}>
                <Button variant="outline" size="sm" className="rounded-full text-xs">
                  Visit @{handle}&apos;s Profile
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* INTERACTION FORM (WHEN LIVE) */}
        {isDropOpen && (
          <div>
            {isSuccess ? (
              /* SUCCESS STATE */
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-6 sm:p-8 rounded-3xl bg-card border border-border shadow-xs text-center space-y-5"
              >
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>

                <div className="space-y-1">
                  <h3 className="text-xl font-extrabold text-foreground">
                    {isPulse ? "Vote Recorded" : "Response Delivered"}
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    {isPulse
                      ? "Thank you for voting. Your choice was securely counted with anonymous deduplication."
                      : "Your message was encrypted client-side and delivered to the owner's private inbox."}
                  </p>
                </div>

                {/* Pulse Results Breakdown if Pulse */}
                {isPulse && pulseResults && (
                  <div className="p-4 rounded-2xl bg-secondary/40 border border-border/50 text-left space-y-3 pt-3">
                    <span className="text-[11px] font-mono font-semibold uppercase text-muted-foreground block">
                      Live Results
                    </span>
                    {pulseResults.map((res) => (
                      <div key={res.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-foreground">{res.label}</span>
                          <span className="font-mono text-muted-foreground">
                            {res.percentage}% ({res.voteCount} votes)
                          </span>
                        </div>
                        <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-primary h-full rounded-full transition-all duration-300"
                            style={{ width: `${res.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-center gap-3 pt-2">
                  <Button
                    onClick={() => {
                      setIsSuccess(false);
                      setPulseResults(null);
                    }}
                    variant="outline"
                    size="sm"
                    className="rounded-full text-xs"
                  >
                    Send Another Response
                  </Button>
                  <Link href={`/u/${handle}`}>
                    <Button size="sm" className="rounded-full text-xs bg-zinc-950 text-white dark:bg-white dark:text-zinc-950">
                      Visit @{handle}
                    </Button>
                  </Link>
                </div>
              </motion.div>
            ) : isPulse ? (
              /* PULSE POLL VOTING FORM */
              <form onSubmit={handlePulseVote} className="p-6 rounded-3xl bg-card border border-border space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">
                    Select your choice:
                  </label>
                  <p className="text-[11px] text-muted-foreground">
                    One vote per anonymous session. Completely confidential.
                  </p>
                </div>

                {submitError && (
                  <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs">
                    {submitError}
                  </div>
                )}

                <div className="space-y-2">
                  {drop.pulseOptions?.map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        selectedOptionId === opt.id
                          ? "bg-primary/10 border-primary ring-1 ring-primary/20"
                          : "bg-secondary/40 border-border/70 hover:border-border hover:bg-secondary/70"
                      }`}
                    >
                      <span className="text-xs font-semibold text-foreground">
                        {opt.label}
                      </span>
                      <input
                        type="radio"
                        name="pulseOption"
                        value={opt.id}
                        checked={selectedOptionId === opt.id}
                        onChange={() => setSelectedOptionId(opt.id)}
                        className="w-4 h-4 text-primary focus:ring-primary cursor-pointer"
                      />
                    </label>
                  ))}
                </div>

                <div className="space-y-1 pt-1">
                  <label className="text-xs font-semibold text-foreground">
                    Add optional thought or explanation:
                  </label>
                  <input
                    type="text"
                    value={voteExplanation}
                    onChange={(e) => setVoteExplanation(e.target.value)}
                    placeholder="Why did you choose this? (Optional)"
                    maxLength={300}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting || !selectedOptionId}
                  className="w-full h-11 rounded-full font-semibold text-xs gap-2 shadow-sm bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                >
                  <Vote className="w-4 h-4" />
                  <span>{isSubmitting ? "Recording Vote..." : "Cast Anonymous Vote"}</span>
                </Button>
              </form>
            ) : (
              /* TEXT SUBMISSION FORM */
              <form onSubmit={handleTextSubmit} className="p-6 rounded-3xl bg-card border border-border space-y-4">
                {submitError && (
                  <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs">
                    {submitError}
                  </div>
                )}

                {/* Category selector for Suggestion format */}
                {drop.format === "suggestions" && drop.categories.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono font-semibold uppercase text-muted-foreground flex items-center gap-1">
                      <Tag className="w-3 h-3" />
                      <span>Category</span>
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {drop.categories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                            selectedCategory === cat
                              ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                              : "bg-secondary text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Text area */}
                <div className="space-y-1.5">
                  <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={
                      drop.format === "ama"
                        ? "Ask anything you've always wanted to know..."
                        : drop.format === "feedback"
                        ? "Share honest, constructive feedback..."
                        : drop.format === "impressions"
                        ? "Share your true first impression..."
                        : "Drop your suggestion or idea..."
                    }
                    rows={4}
                    maxLength={4000}
                    className="w-full p-4 rounded-2xl bg-background border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed"
                  />
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono">
                    <span className="flex items-center gap-1 text-emerald-500 font-medium">
                      <Lock className="w-3 h-3" />
                      100% Anonymous & Private
                    </span>
                    <span>{inputText.length}/4000</span>
                  </div>
                </div>

                {/* Private reply toggle */}
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-secondary/40 border border-border/50 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={requestReply}
                    onChange={(e) => setRequestReply(e.target.checked)}
                    className="w-4 h-4 rounded text-primary focus:ring-primary"
                  />
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-foreground block">
                      Allow @{handle} to reply privately
                    </span>
                    <span className="text-[11px] text-muted-foreground block">
                      Generates a client key so they can answer you without knowing who you are.
                    </span>
                  </div>
                </label>

                <Button
                  type="submit"
                  disabled={isSubmitting || !inputText.trim()}
                  className="w-full h-11 rounded-full font-semibold text-xs gap-2 shadow-sm bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? "Encrypting & Delivering..." : "Send Anonymous Response"}</span>
                </Button>
              </form>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="pt-6 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground font-sans">
          Powered by <span className="font-bold text-foreground">Tellza</span>
        </Link>
        <Link
          href={`/report?type=drop&id=${drop.id}`}
          className="flex items-center gap-1 hover:text-destructive transition-colors"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Report Drop</span>
        </Link>
      </footer>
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

export default function PublicDropPage({
  params,
}: {
  params: Promise<{ handle: string; slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-xs font-mono text-muted-foreground animate-pulse">
            Loading Drop...
          </div>
        </div>
      }
    >
      <PublicDropContent params={params} />
    </Suspense>
  );
}
