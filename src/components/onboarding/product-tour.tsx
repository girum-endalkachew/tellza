"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Link as LinkIcon,
  Copy,
  Check,
  ShieldCheck,
  Lock,
  Mail,
  Reply,
  Radio,
  Palette,
  Download,
  Key,
  ChevronRight,
  ChevronLeft,
  X,
  ExternalLink,
  PartyPopper,
  CheckCircle2,
  Share2,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVault } from "@/lib/vault/vault-context";

interface ProductTourProps {
  isOpen: boolean;
  onClose: () => void;
  spaceId: string;
  handle: string;
  displayName: string;
  onNavigateTab?: (tab: "inbox" | "drops" | "studio" | "settings") => void;
}

export function ProductTour({
  isOpen,
  onClose,
  spaceId,
  handle,
  displayName,
  onNavigateTab,
}: ProductTourProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [backupDownloaded, setBackupDownloaded] = useState(false);
  const [isDownloadingBackup, setIsDownloadingBackup] = useState(false);
  const { exportBackup } = useVault();

  const publicUrl = typeof window !== "undefined"
    ? `${window.location.origin}/u/${handle}`
    : `https://tellza.vercel.app/u/${handle}`;

  const copyPublicLink = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleDownloadBackup = async () => {
    try {
      setIsDownloadingBackup(true);
      const backupJson = await exportBackup("tellza-default-key");
      const blob = new Blob([backupJson], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tellza-backup-${handle}-${Date.now()}.tellza`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupDownloaded(true);
    } catch (err) {
      console.error("Failed to download backup in tour:", err);
    } finally {
      setIsDownloadingBackup(false);
    }
  };

  const steps = [
    {
      id: "welcome",
      badge: "Step 1 of 5",
      title: `Welcome to Tellza, @${handle}!`,
      subtitle: "Your private, cryptographic space is ready.",
      description:
        "Tellza gives you an anonymous inbox with zero accounts, zero passwords, and zero tracking. Anyone with your link can ask you questions or send honest feedback completely anonymously.",
      icon: Sparkles,
      iconColor: "text-primary",
      iconBg: "bg-primary/10 border-primary/20",
      content: (
        <div className="space-y-3 pt-1">
          <div className="p-3.5 rounded-2xl bg-secondary/50 border border-border/70 space-y-2">
            <span className="text-[11px] font-mono uppercase text-muted-foreground block font-bold">
              Your Public Ask Link
            </span>
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-background border border-border/60">
              <span className="text-xs font-mono text-foreground font-semibold truncate select-all">
                {publicUrl}
              </span>
              <button
                type="button"
                onClick={copyPublicLink}
                className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all shrink-0 flex items-center gap-1 text-xs font-sans font-medium cursor-pointer"
              >
                {copiedLink ? (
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
              </button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Share this link in your Instagram bio, TikTok, X, or Discord. Senders do not need an account to message you.
          </p>
        </div>
      ),
    },
    {
      id: "encryption",
      badge: "Step 2 of 5",
      title: "End-to-End Zero-Knowledge Inbox",
      subtitle: "Zero plaintext ever reaches our servers.",
      description:
        "Every incoming message is sealed on the sender's device using HPKE (hybrid public-key encryption: X25519 + AES-256-GCM). Only this browser holds your private decryption key.",
      icon: ShieldCheck,
      iconColor: "text-emerald-500",
      iconBg: "bg-emerald-500/10 border-emerald-500/20",
      content: (
        <div className="space-y-3 pt-1">
          {/* Animated visual of ciphertext turning into plaintext */}
          <div className="p-3.5 rounded-2xl bg-card border border-border/70 space-y-2 shadow-xs">
            <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground border-b border-border/50 pb-1.5">
              <span className="flex items-center gap-1.5 text-emerald-500 font-semibold">
                <Lock className="w-3 h-3" />
                HPKE Sealed Envelope
              </span>
              <span>Encrypted on Wire</span>
            </div>
            <div className="font-mono text-[11px] text-muted-foreground/70 bg-muted/40 p-2 rounded-lg truncate">
              ciphertext: 7f8a9e2d4c0b1a... [AES-256-GCM]
            </div>
            <div className="flex items-center justify-center py-0.5 text-primary text-[10px] font-mono font-bold">
              ↓ Decrypted locally in your browser
            </div>
            <div className="text-xs font-medium text-foreground bg-primary/5 border border-primary/20 p-2.5 rounded-xl">
              &ldquo;Hey! Really loving your latest project, keep it up!&rdquo;
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "replies",
      badge: "Step 3 of 5",
      title: "Private Two-Way Anonymous Replies",
      subtitle: "Keep the conversation going without revealing identities.",
      description:
        "Unlike other anonymous apps where messages are dead ends, Tellza lets you reply back! The anonymous sender receives your response privately via a secret cryptographic return nonce.",
      icon: Reply,
      iconColor: "text-blue-500",
      iconBg: "bg-blue-500/10 border-blue-500/20",
      content: (
        <div className="space-y-3 pt-1">
          <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/70 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold text-xs">
                A
              </div>
              <span className="text-xs font-semibold text-foreground">
                Anonymous Sender asked:
              </span>
            </div>
            <p className="text-xs text-muted-foreground italic pl-8">
              &ldquo;What book changed your perspective the most?&rdquo;
            </p>
            <div className="pl-8 pt-1">
              <div className="p-2.5 rounded-xl bg-background border border-border/60 text-xs text-foreground">
                <span className="text-[10px] font-mono uppercase text-primary font-bold block mb-0.5">
                  Your Encrypted Reply:
                </span>
                &ldquo;Thinking Fast and Slow by Daniel Kahneman!&rdquo;
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "drops_and_studio",
      badge: "Step 4 of 5",
      title: "Story Drops & Studio Social Cards",
      subtitle: "Engage your community and go viral on social media.",
      description:
        "Launch interactive Drops (timed AMAs, feedback requests, pulse polls) and turn your best Q&As into stunning branded 9:16 Story cards for Instagram, TikTok, and Snapchat.",
      icon: Radio,
      iconColor: "text-purple-500",
      iconBg: "bg-purple-500/10 border-purple-500/20",
      content: (
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="p-3 rounded-2xl bg-secondary/40 border border-border/70 space-y-1.5">
            <div className="flex items-center gap-1.5 text-purple-500 font-semibold text-xs">
              <Radio className="w-3.5 h-3.5" />
              <span>Interactive Drops</span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-snug">
              Time-bound AMAs, feedback drops, and live anonymous voting polls.
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-secondary/40 border border-border/70 space-y-1.5">
            <div className="flex items-center gap-1.5 text-accent font-semibold text-xs">
              <Palette className="w-3.5 h-3.5" />
              <span>Studio Cards</span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-snug">
              Export 9:16 and 1:1 glassmorphic cards ready for Instagram Stories.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "backup",
      badge: "Step 5 of 5 — Important",
      title: "No Passwords. Download Your Backup!",
      subtitle: "Your `.tellza` file is the only key to your space.",
      description:
        "Because Tellza has no email or password login, your cryptographic private key is stored right here in this browser. To access your inbox on your phone or a new device, download your backup file now.",
      icon: Key,
      iconColor: "text-amber-500",
      iconBg: "bg-amber-500/10 border-amber-500/20",
      content: (
        <div className="space-y-3 pt-1">
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2.5">
            <div className="flex items-center gap-2">
              <Key className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="text-xs font-bold text-foreground">
                Cryptographic Recovery File
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Click below to save your encrypted `.tellza` key to your device. You can also re-download it anytime in Settings.
            </p>
            <Button
              type="button"
              onClick={handleDownloadBackup}
              disabled={isDownloadingBackup}
              className={`w-full rounded-xl text-xs font-semibold gap-1.5 transition-all ${
                backupDownloaded
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-amber-500 hover:bg-amber-600 text-white"
              }`}
            >
              {isDownloadingBackup ? (
                <span>Generating file...</span>
              ) : backupDownloaded ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Backup File Downloaded!</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Backup Key (.tellza)</span>
                </>
              )}
            </Button>
          </div>
        </div>
      ),
    },
  ];

  const step = steps[currentStep];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, currentStep]);

  if (!isOpen) return null;

  const Icon = step.icon;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
        {/* Clickable Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0"
          onClick={onClose}
        />

        {/* Modal Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 15 }}
          transition={{ type: "spring", damping: 25, stiffness: 320 }}
          className="relative w-full max-w-lg bg-card border border-border/80 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 z-10 overflow-hidden"
        >
          {/* Top Header & Progress */}
          <div className="flex items-center justify-between pb-3 border-b border-border/50">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-secondary text-primary font-bold border border-border/60">
                {step.badge}
              </span>
              <span className="text-xs text-muted-foreground font-mono">
                Product Tour
              </span>
            </div>

            <button
              onClick={onClose}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              title="Skip Tour"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-muted/60 rounded-full h-1 overflow-hidden">
            <motion.div
              className="bg-primary h-full rounded-full transition-all duration-300"
              style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
            />
          </div>

          {/* Step Icon, Title & Description */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${step.iconBg} ${step.iconColor}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-foreground leading-tight">
                  {step.title}
                </h3>
                <p className="text-xs text-muted-foreground font-medium">
                  {step.subtitle}
                </p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed pt-1">
              {step.description}
            </p>
          </div>

          {/* Step Dynamic Content */}
          <div>{step.content}</div>

          {/* Bottom Controls */}
          <div className="pt-3 border-t border-border/50 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-muted-foreground hover:text-foreground font-medium transition-colors cursor-pointer"
            >
              Skip Tour
            </button>

            <div className="flex items-center gap-2">
              {currentStep > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrev}
                  className="rounded-xl text-xs gap-1 h-9 px-3 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </Button>
              )}

              <Button
                size="sm"
                onClick={handleNext}
                className="rounded-xl text-xs font-semibold gap-1.5 h-9 px-4 bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-xs"
              >
                <span>{currentStep === steps.length - 1 ? "Get Started" : "Next Step"}</span>
                {currentStep === steps.length - 1 ? (
                  <PartyPopper className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
