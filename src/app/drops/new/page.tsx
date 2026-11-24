"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useVault } from "@/lib/vault/vault-context";
import { TellzaLogo } from "@/components/tellza-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  HelpCircle,
  MessageSquare,
  Heart,
  Lightbulb,
  Vote,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Clock,
  Users,
  CheckCircle2,
  Copy,
  Check,
  Share2,
  ExternalLink,
  Plus,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Radio,
} from "lucide-react";

type DropFormat = "ama" | "feedback" | "impressions" | "suggestions" | "pulse";

const FORMAT_CONFIGS: Record<
  DropFormat,
  {
    title: string;
    description: string;
    icon: React.ElementType;
    badgeColor: string;
    remixes: Array<{ title: string; prompt: string }>;
  }
> = {
  ama: {
    title: "Ask Me Anything",
    description: "Open question session for anything your followers or friends want to ask anonymously.",
    icon: HelpCircle,
    badgeColor: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
    remixes: [
      {
        title: "Ask me anything about my work, hobbies, or life",
        prompt: "No filter. Ask whatever you've always wondered about me.",
      },
      {
        title: "What is one thing you've always wanted to ask me?",
        prompt: "Completely anonymous. I'll answer the most interesting ones publicly.",
      },
      {
        title: "Unfiltered AMA — tell me what you really think",
        prompt: "Ask advice, ask secrets, or ask about past decisions.",
      },
    ],
  },
  feedback: {
    title: "Honest Feedback",
    description: "Receive constructive, unfiltered feedback on a specific project, habit, or personality trait.",
    icon: MessageSquare,
    badgeColor: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
    remixes: [
      {
        title: "Give me constructive feedback on my latest work",
        prompt: "What is working well? What feels confusing or needs polish?",
      },
      {
        title: "What should I start, stop, and keep doing?",
        prompt: "Be brutally honest. Help me find blind spots I can't see myself.",
      },
      {
        title: "What is my biggest strength and biggest weakness?",
        prompt: "Honest perspectives help me grow. Zero judgments.",
      },
    ],
  },
  impressions: {
    title: "First Impressions",
    description: "Discover the aura, assumptions, and genuine first impressions people formed about you.",
    icon: Heart,
    badgeColor: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    remixes: [
      {
        title: "What was your first impression of me vs now?",
        prompt: "Did I seem intimidating, quiet, funny, or something completely different?",
      },
      {
        title: "Describe my vibe in three words",
        prompt: "Tell me the energy or aesthetic I give off.",
      },
      {
        title: "What assumption do people usually get wrong about me?",
        prompt: "What did you assume about me before you got to know me?",
      },
    ],
  },
  suggestions: {
    title: "Suggestion Box",
    description: "Gather recommendations, ideas, book/music tips, or improvement proposals.",
    icon: Lightbulb,
    badgeColor: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    remixes: [
      {
        title: "What should I create or build next?",
        prompt: "Drop ideas, content concepts, or side projects you'd love to see.",
      },
      {
        title: "Drop your favorite hidden gem recommendations",
        prompt: "Books, music, films, podcasts, or tools that changed your perspective.",
      },
      {
        title: "How can our team or community improve?",
        prompt: "Constructive ideas for making our space more welcoming and efficient.",
      },
    ],
  },
  pulse: {
    title: "Pulse Poll",
    description: "Collect structured votes on 2–8 choices with anonymous double-vote prevention.",
    icon: Vote,
    badgeColor: "bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/20",
    remixes: [
      {
        title: "Which project should I prioritize next?",
        prompt: "Vote for what you think will deliver the most value.",
      },
      {
        title: "What's the best time for our next community session?",
        prompt: "Cast your vote so we pick the ideal window.",
      },
      {
        title: "Which aesthetic do you prefer?",
        prompt: "Help me choose the final design direction.",
      },
    ],
  },
};

export default function NewDropPage() {
  const router = useRouter();
  const { activeSpace, spaces, status } = useVault();

  // Stepper state (1: Format, 2: Prompt, 3: Controls, 4: Preview/Publish)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Form values
  const [selectedFormat, setSelectedFormat] = useState<DropFormat>("ama");
  const [title, setTitle] = useState(FORMAT_CONFIGS.ama.remixes[0].title);
  const [prompt, setPrompt] = useState(FORMAT_CONFIGS.ama.remixes[0].prompt);
  const [durationHours, setDurationHours] = useState<number | null>(24);
  const [responseCap, setResponseCap] = useState<number | null>(null);
  const [customSlug, setCustomSlug] = useState("");

  // Pulse options (for pulse format)
  const [pulseOptions, setPulseOptions] = useState<string[]>([
    "Option 1",
    "Option 2",
    "Option 3",
  ]);

  // Suggestion categories
  const [categories, setCategories] = useState<string[]>(["General", "Ideas", "Feedback"]);
  const [newCatInput, setNewCatInput] = useState("");

  // Submitting / Created state
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedDrop, setPublishedDrop] = useState<{
    id: string;
    slug: string;
    shareUrl: string;
  } | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  // Handle format selection change
  const handleFormatChange = (fmt: DropFormat) => {
    setSelectedFormat(fmt);
    const defaultRemix = FORMAT_CONFIGS[fmt].remixes[0];
    setTitle(defaultRemix.title);
    setPrompt(defaultRemix.prompt);
  };

  // Add pulse option
  const addPulseOption = () => {
    if (pulseOptions.length < 8) {
      setPulseOptions([...pulseOptions, `Option ${pulseOptions.length + 1}`]);
    }
  };

  // Remove pulse option
  const removePulseOption = (idx: number) => {
    if (pulseOptions.length > 2) {
      setPulseOptions(pulseOptions.filter((_, i) => i !== idx));
    }
  };

  // Update pulse option label
  const updatePulseOption = (idx: number, val: string) => {
    const updated = [...pulseOptions];
    updated[idx] = val;
    setPulseOptions(updated);
  };

  // Cryptographic publish
  const handlePublish = async () => {
    if (!activeSpace) {
      setPublishError("No active cryptographic space found. Please unlock or create a space.");
      return;
    }

    if (!title.trim()) {
      setPublishError("Please provide a title for your Drop.");
      return;
    }

    if (selectedFormat === "pulse" && pulseOptions.some((o) => !o.trim())) {
      setPublishError("All poll options must have a text label.");
      return;
    }

    try {
      setIsPublishing(true);
      setPublishError(null);

      // 1. Request single-use challenge nonce from server
      const challengeRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId }),
      });
      if (!challengeRes.ok) {
        const errJson = await challengeRes.json().catch(() => ({}));
        throw new Error(errJson.error || "Failed to get challenge nonce from server");
      }
      const { nonce } = await challengeRes.json();

      // 2. Sign creation payload with owner's Ed25519 signing key
      const { signCanonicalRequest } = await import("@/lib/crypto/keys");

      const privateKey = activeSpace.signing.privateKey;
      if (!privateKey) {
        throw new Error("Private key not unlocked in local vault. Please unlock your space.");
      }

      const payload = {
        spaceId: activeSpace.spaceId,
        action: "CREATE_DROP" as const,
        nonce,
        timestamp: Date.now(),
        details: {
          format: selectedFormat,
          title: title.trim(),
          prompt: prompt.trim(),
          slug: customSlug.trim() || undefined,
          durationHours,
          responseCap,
          categories: selectedFormat === "suggestions" ? categories : undefined,
          pulseOptions: selectedFormat === "pulse" ? pulseOptions.map((o) => o.trim()) : undefined,
        },
      };

      const signature = signCanonicalRequest(privateKey, payload);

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
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to publish Drop");
      }

      const resData = await res.json();
      setPublishedDrop({
        id: resData.drop.id,
        slug: resData.drop.slug,
        shareUrl: resData.drop.shareUrl,
      });
    } catch (err: unknown) {
      setPublishError(err instanceof Error ? err.message : "Failed to publish Drop");
    } finally {
      setIsPublishing(false);
    }
  };

  const copyShareLink = () => {
    if (!publishedDrop) return;
    const url = `${window.location.origin}${publishedDrop.shareUrl}`;
    navigator.clipboard.writeText(url);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const formatCfg = FORMAT_CONFIGS[selectedFormat];
  const IconComponent = formatCfg.icon;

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
            <span className="hidden sm:inline">Back to Drops</span>
          </Link>
          <div className="h-4 w-px bg-border/60 hidden sm:block" />
          <TellzaLogo size={36} showText textClassName="text-xl font-bold tracking-tight" />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground font-mono">
            Step {currentStep} of 4
          </span>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-2xl w-full mx-auto p-4 sm:p-6 md:p-8 flex flex-col justify-center">
        {publishedDrop ? (
          /* SUCCESS / SHARE KIT SCREEN */
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-md text-center space-y-6"
          >
            <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-500 uppercase">
                <span>Drop is Live & Ready</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Your Drop is Published
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
                Share your unique link anywhere. Incoming anonymous responses will enter your Tellza inbox grouped under this Drop.
              </p>
            </div>

            {/* Share Kit Box */}
            <div className="p-4 rounded-2xl bg-secondary/50 border border-border/70 space-y-3 text-left">
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                Share Link
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={`${typeof window !== "undefined" ? window.location.origin : ""}${publishedDrop.shareUrl}`}
                  className="flex-1 bg-background border border-border/80 rounded-xl px-3 py-2 text-xs font-mono text-foreground focus:outline-none"
                />
                <Button
                  onClick={copyShareLink}
                  size="sm"
                  className="rounded-xl px-4 h-9 font-semibold text-xs gap-1.5 cursor-pointer"
                >
                  {linkCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link href={publishedDrop.shareUrl} target="_blank" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full rounded-full px-6 h-11 text-xs font-semibold gap-2 border-border cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4 text-muted-foreground" />
                  <span>View Public Drop</span>
                </Button>
              </Link>

              <Link href={`/app/drops/${publishedDrop.id}`} className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full rounded-full px-6 h-11 text-xs font-semibold gap-2 shadow-sm bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Manage Drop & Responses</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </motion.div>
        ) : (
          /* STEPPER FORM */
          <div className="space-y-6">
            {/* Step Progress Indicators */}
            <div className="grid grid-cols-4 gap-2 select-none">
              {[
                { step: 1, label: "Format" },
                { step: 2, label: "Prompt" },
                { step: 3, label: "Controls" },
                { step: 4, label: "Publish" },
              ].map((s) => (
                <div key={s.step} className="space-y-1">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      currentStep >= s.step ? "bg-primary" : "bg-secondary"
                    }`}
                  />
                  <span
                    className={`text-[10px] font-mono block text-center ${
                      currentStep === s.step
                        ? "text-primary font-bold"
                        : "text-muted-foreground"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              ))}
            </div>

            {publishError && (
              <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{publishError}</span>
              </div>
            )}

            {/* STEP 1: CHOOSE FORMAT */}
            {currentStep === 1 && (
              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-4"
              >
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    Choose Drop Format
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Select the interaction style that matches your goal.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {(Object.keys(FORMAT_CONFIGS) as DropFormat[]).map((fmt) => {
                    const cfg = FORMAT_CONFIGS[fmt];
                    const FIcon = cfg.icon;
                    const isSelected = selectedFormat === fmt;

                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => handleFormatChange(fmt)}
                        className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                          isSelected
                            ? "bg-primary/5 border-primary shadow-xs ring-1 ring-primary/20"
                            : "bg-card/70 border-border/70 hover:border-border hover:bg-card"
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${cfg.badgeColor}`}
                        >
                          <FIcon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-sm text-foreground">
                              {cfg.title}
                            </span>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-primary" />
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {cfg.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    onClick={() => setCurrentStep(2)}
                    className="rounded-full px-6 h-11 text-xs font-semibold gap-2 shadow-sm bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                  >
                    <span>Continue to Prompt</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: WRITE PROMPT & REMIX */}
            {currentStep === 2 && (
              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <IconComponent className="w-4 h-4 text-primary" />
                    <span className="text-xs font-semibold text-primary">{formatCfg.title}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    Set Your Prompt
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Customize the question or select a one-tap starter below.
                  </p>
                </div>

                {/* Prompt Remix Starters */}
                <div className="space-y-2">
                  <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    <span>Prompt Remix Starters</span>
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {formatCfg.remixes.map((remix, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setTitle(remix.title);
                          setPrompt(remix.prompt);
                        }}
                        className="text-left text-xs p-2.5 rounded-xl bg-secondary/50 hover:bg-secondary border border-border/50 text-foreground transition-colors cursor-pointer"
                      >
                        <span className="font-medium text-primary">“{remix.title}”</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Title & Detailed Prompt Input */}
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-foreground">
                      Title / Headline
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Ask me anything..."
                      maxLength={180}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-card border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-foreground">
                      Description / Instructions (Optional)
                    </label>
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Add extra guidance, boundaries, or topics you want to explore..."
                      rows={3}
                      maxLength={2000}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed"
                    />
                  </div>
                </div>

                {/* Pulse Format Options Builder */}
                {selectedFormat === "pulse" && (
                  <div className="space-y-2.5 pt-2 border-t border-border/50">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-foreground">
                        Poll Choices (2 to 8)
                      </label>
                      <button
                        type="button"
                        onClick={addPulseOption}
                        disabled={pulseOptions.length >= 8}
                        className="text-xs text-primary font-semibold hover:underline flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Option</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {pulseOptions.map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="text-xs font-mono text-muted-foreground w-5 text-center">
                            {idx + 1}.
                          </span>
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => updatePulseOption(idx, e.target.value)}
                            placeholder={`Choice ${idx + 1}`}
                            maxLength={120}
                            className="flex-1 px-3 py-2 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                          />
                          {pulseOptions.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removePulseOption(idx)}
                              className="p-2 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Stepper Navigation */}
                <div className="pt-3 flex items-center justify-between border-t border-border/50">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentStep(1)}
                    className="rounded-full px-5 h-10 text-xs font-medium cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </Button>

                  <Button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    disabled={!title.trim()}
                    className="rounded-full px-6 h-10 text-xs font-semibold gap-1.5 shadow-sm bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                  >
                    <span>Next: Controls</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* STEP 3: CONTROLS & DURATION */}
            {currentStep === 3 && (
              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    Duration & Response Limits
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Define how long your Drop remains active and how many responses to accept.
                  </p>
                </div>

                {/* Duration Pills */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-primary" />
                    <span>Active Duration</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { hours: 6, label: "6 Hours" },
                      { hours: 12, label: "12 Hours" },
                      { hours: 24, label: "24 Hours (1 Day)" },
                      { hours: 48, label: "48 Hours (2 Days)" },
                      { hours: 168, label: "7 Days (1 Week)" },
                      { hours: null, label: "No Expiration" },
                    ].map((opt) => (
                      <button
                        key={String(opt.hours)}
                        type="button"
                        onClick={() => setDurationHours(opt.hours)}
                        className={`p-2.5 rounded-xl border text-xs font-medium text-center transition-all cursor-pointer ${
                          durationHours === opt.hours
                            ? "bg-primary text-primary-foreground font-semibold border-primary shadow-xs"
                            : "bg-card/70 border-border/70 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Response Cap Pills */}
                <div className="space-y-2 pt-2">
                  <label className="block text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-primary" />
                    <span>Response Capacity Cap</span>
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { cap: 25, label: "25 Max" },
                      { cap: 50, label: "50 Max" },
                      { cap: 100, label: "100 Max" },
                      { cap: null, label: "Unlimited" },
                    ].map((opt) => (
                      <button
                        key={String(opt.cap)}
                        type="button"
                        onClick={() => setResponseCap(opt.cap)}
                        className={`p-2.5 rounded-xl border text-xs font-medium text-center transition-all cursor-pointer ${
                          responseCap === opt.cap
                            ? "bg-primary text-primary-foreground font-semibold border-primary shadow-xs"
                            : "bg-card/70 border-border/70 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Slug */}
                <div className="space-y-1 pt-2">
                  <label className="block text-xs font-semibold text-foreground">
                    Custom Link Slug (Optional)
                  </label>
                  <div className="flex items-center gap-1 text-xs font-mono bg-secondary/40 border border-border/70 rounded-xl px-3 py-2 text-muted-foreground">
                    <span>tellza.me/u/{activeSpace?.handle}/drops/</span>
                    <input
                      type="text"
                      value={customSlug}
                      onChange={(e) => setCustomSlug(e.target.value)}
                      placeholder="my-drop-slug"
                      maxLength={40}
                      className="flex-1 bg-transparent text-foreground focus:outline-none"
                    />
                  </div>
                </div>

                {/* Stepper Navigation */}
                <div className="pt-3 flex items-center justify-between border-t border-border/50">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentStep(2)}
                    className="rounded-full px-5 h-10 text-xs font-medium cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </Button>

                  <Button
                    type="button"
                    onClick={() => setCurrentStep(4)}
                    className="rounded-full px-6 h-10 text-xs font-semibold gap-1.5 shadow-sm bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                  >
                    <span>Next: Preview</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* STEP 4: PREVIEW & PUBLISH */}
            {currentStep === 4 && (
              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    Preview & Publish
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Here is exactly how your Drop will appear to anonymous visitors.
                  </p>
                </div>

                {/* Live Public Page Card Preview */}
                <div className="p-6 rounded-3xl bg-card border border-border shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <IconComponent className="w-4 h-4 text-primary" />
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${formatCfg.badgeColor}`}>
                        {formatCfg.title}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live Preview
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-foreground">
                      {title}
                    </h3>
                    {prompt && (
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {prompt}
                      </p>
                    )}
                  </div>

                  {selectedFormat === "pulse" && (
                    <div className="space-y-1.5 pt-1">
                      {pulseOptions.map((opt, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-secondary/50 border border-border/60 text-xs font-medium text-foreground flex items-center justify-between"
                        >
                          <span>{opt}</span>
                          <span className="w-3.5 h-3.5 rounded-full border border-border" />
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-secondary/40 border border-border/50 text-[11px] text-muted-foreground flex items-center justify-between font-mono">
                    <span>
                      {durationHours ? `Active for ${durationHours} hours` : "No expiration"}
                    </span>
                    <span>
                      {responseCap ? `Cap: ${responseCap} responses` : "Unlimited responses"}
                    </span>
                  </div>
                </div>

                {/* Trust & Cryptography Assurance */}
                <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/15 text-xs flex items-center gap-2.5 text-foreground">
                  <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                  <span>
                    Your Drop will be signed with your local Ed25519 identity key. Responses will be encrypted with your public X25519 key.
                  </span>
                </div>

                {/* Stepper Navigation */}
                <div className="pt-3 flex items-center justify-between border-t border-border/50">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentStep(3)}
                    className="rounded-full px-5 h-10 text-xs font-medium cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </Button>

                  <Button
                    type="button"
                    onClick={handlePublish}
                    disabled={isPublishing}
                    className="rounded-full px-8 h-11 text-xs font-semibold gap-2 shadow-md bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{isPublishing ? "Signing & Publishing..." : "Publish Drop"}</span>
                  </Button>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
