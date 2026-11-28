"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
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
  QrCode,
  Share2,
  HelpCircle,
  CheckCircle2,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVault } from "@/lib/vault/vault-context";

interface ProductTourProps {
  isOpen: boolean;
  onOpen?: () => void;
  onClose: () => void;
  spaceId: string;
  handle: string;
  displayName: string;
  onNavigateTab?: (tab: string) => void;
}

interface TargetRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function ProductTour({
  isOpen,
  onOpen,
  onClose,
  spaceId,
  handle,
  displayName,
  onNavigateTab,
}: ProductTourProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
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

  const steps = useMemo(
    () => [
      {
        id: "identity",
        target: "identity",
        title: `Your Handle: @${handle}`,
        subtitle: "Your public link and identity ownership",
        icon: Sparkles,
        description:
          "This is your cryptographic identity. Anyone with your link can ask you questions anonymously without creating an account or logging in.",
        action: (
          <div className="pt-2">
            <button
              type="button"
              onClick={copyPublicLink}
              className="w-full flex items-center justify-between p-2.5 rounded-xl bg-primary/10 border border-primary/25 hover:bg-primary/15 text-primary text-xs font-mono font-medium transition-colors cursor-pointer"
            >
              <span className="truncate mr-2">{publicUrl}</span>
              <span className="shrink-0 flex items-center gap-1 font-sans font-semibold">
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </span>
            </button>
          </div>
        ),
      },
      {
        id: "inbox-arena",
        target: "inbox-arena",
        title: "Zero-Knowledge Inbox",
        subtitle: "Sealed on the sender's device with HPKE",
        icon: ShieldCheck,
        description:
          "Incoming messages are encrypted end-to-end using X25519-AES256GCM. Only this browser holds your private key. Even Tellza servers have zero access to plaintext.",
        action: (
          <div className="p-3 rounded-xl bg-muted/40 border border-border/50 text-[11px] font-mono text-muted-foreground flex items-center justify-between">
            <span className="flex items-center gap-1 text-emerald-500 font-semibold">
              <Lock className="w-3.5 h-3.5" />
              End-to-End Encrypted
            </span>
            <span>Zero Plaintext Stored</span>
          </div>
        ),
      },
      {
        id: "drops",
        target: "drops",
        title: "Story Drops & Live Polls",
        subtitle: "Timed AMAs, feedback drops, and voting",
        icon: Radio,
        description:
          "Launch interactive Drops: time-bound Q&As with auto-expiry windows, topic suggestions, and real-time anonymous pulse polls.",
        action: (
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigateTab?.("drops")}
              className="text-xs text-primary hover:underline font-medium flex items-center gap-1"
            >
              <span>Explore Story Drops</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        ),
      },
      {
        id: "studio",
        target: "studio",
        title: "Studio Social Cards",
        subtitle: "Export directly to Instagram, TikTok, & X",
        icon: Palette,
        description:
          "Turn honest questions and your best replies into stunning 9:16 Story cards or 1:1 square posts with customizable glassmorphic gradients.",
        action: (
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigateTab?.("studio")}
              className="text-xs text-primary hover:underline font-medium flex items-center gap-1"
            >
              <span>Preview Studio Card Creator</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        ),
      },
      {
        id: "linkkit",
        target: "linkkit",
        title: "Tellza Link Kit",
        subtitle: "QR codes & stickers for your bio",
        icon: QrCode,
        description:
          "Generate customized share badges, QR codes, and bio links with 1 click to put on your Instagram Story, TikTok bio, or Twitter header.",
        action: null,
      },
      {
        id: "settings",
        target: "settings",
        title: "Crucial: Save Your Backup File",
        subtitle: "No passwords or emails — your key is local",
        icon: Key,
        description:
          "Because Tellza has no accounts or password recovery, your `.tellza` file is the only key to restore your inbox if you change browsers or devices.",
        action: (
          <div className="pt-2">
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
                  <span>Backup File Saved!</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Backup Key (.tellza)</span>
                </>
              )}
            </Button>
          </div>
        ),
      },
    ],
    [handle, publicUrl, copiedLink, isDownloadingBackup, backupDownloaded, onNavigateTab]
  );

  const measureTarget = useCallback(() => {
    if (!isOpen) return;
    const step = steps[currentStep];
    if (!step?.target) {
      setTargetRect(null);
      return;
    }

    // Try desktop element first, fallback to mobile dock element
    let el = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null;
    if (!el || el.offsetParent === null) {
      el = document.querySelector(`[data-tour="mobile-${step.target}"]`) as HTMLElement | null;
    }

    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      const rect = el.getBoundingClientRect();
      setTargetRect({
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
      });
    } else {
      setTargetRect(null);
    }
  }, [isOpen, currentStep, steps]);

  // Update measurement on step change, resize, and scroll
  useEffect(() => {
    if (!isOpen) return;
    measureTarget();

    const handleResizeOrScroll = () => {
      measureTarget();
    };

    window.addEventListener("resize", handleResizeOrScroll);
    window.addEventListener("scroll", handleResizeOrScroll, true);

    const timer = setTimeout(measureTarget, 200); // allow layout shift to settle

    return () => {
      window.removeEventListener("resize", handleResizeOrScroll);
      window.removeEventListener("scroll", handleResizeOrScroll, true);
      clearTimeout(timer);
    };
  }, [isOpen, currentStep, measureTarget]);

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

  const step = steps[currentStep];
  const StepIcon = step?.icon || Sparkles;

  // Compute smart popover positioning relative to target
  const popoverPosition = useMemo(() => {
    if (typeof window === "undefined" || !targetRect) {
      return { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };
    }

    const isMobile = window.innerWidth < 768;
    const padding = 16;
    const popoverWidth = Math.min(380, window.innerWidth - 32);

    if (isMobile) {
      // On mobile, position card in bottom third or above dock
      return {
        bottom: "80px",
        left: "50%",
        transform: "translateX(-50%)",
        width: `${popoverWidth}px`,
      };
    }

    // On Desktop:
    // If target is in the left sidebar (x < 300)
    if (targetRect.x < 320) {
      const top = Math.max(
        padding,
        Math.min(targetRect.y, window.innerHeight - 340)
      );
      return {
        top: `${top}px`,
        left: `${targetRect.x + targetRect.width + 20}px`,
        width: `${popoverWidth}px`,
      };
    }

    // If target is centered (inbox arena)
    const top = Math.max(padding, targetRect.y - 120);
    return {
      top: `${top}px`,
      left: "50%",
      transform: "translateX(-50%)",
      width: `${popoverWidth}px`,
    };
  }, [targetRect]);

  const paddingBox = 8;

  return (
    <>
      {/* 1. FLOATING QUESTION MARK BUTTON AT BOTTOM RIGHT (Crisp White, No Glow) */}
      <div className="fixed bottom-16 md:bottom-6 right-5 z-40">
        <motion.button
          whileHover={{ scale: 1.12, y: -2 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => {
            if (isOpen) {
              onClose();
            } else if (onOpen) {
              setCurrentStep(0);
              onOpen();
            }
          }}
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white text-zinc-900 shadow-xl border border-zinc-200 hover:bg-zinc-50 flex items-center justify-center font-bold text-lg cursor-pointer select-none transition-all"
          title="Interactive Tour"
          aria-label="Start Interactive Tour"
        >
          <span className="font-sans text-lg font-bold text-zinc-900 select-none leading-none">?</span>
        </motion.button>
      </div>

      {/* 2. FULLSCREEN SPOTLIGHT OVERLAY WITH CUTOUT MASK & SUBTLE BLUR */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden pointer-events-auto">
            {/* SVG Mask Cutout */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ filter: "drop-shadow(0 0 12px rgba(0,0,0,0.35))" }}
            >
              <defs>
                <mask id="spotlight-mask">
                  <rect width="100%" height="100%" fill="white" />
                  {targetRect && (
                    <motion.rect
                      initial={false}
                      animate={{
                        x: targetRect.x - paddingBox,
                        y: targetRect.y - paddingBox,
                        width: targetRect.width + paddingBox * 2,
                        height: targetRect.height + paddingBox * 2,
                      }}
                      transition={{ type: "spring", damping: 28, stiffness: 220 }}
                      rx="16"
                      fill="black"
                    />
                  )}
                </mask>
              </defs>

              {/* Gentle Dimming Layer (Not pitch black) */}
              <rect
                width="100%"
                height="100%"
                fill="rgba(0, 0, 0, 0.52)"
                mask="url(#spotlight-mask)"
                className="transition-colors duration-300"
              />
            </svg>

            {/* Subtle Backdrop Blur (Only 2px, soft focus instead of heavy blinding blur) */}
            <div
              className="absolute inset-0 backdrop-blur-[2px] pointer-events-none transition-all duration-300"
              style={{
                maskImage: targetRect
                  ? `radial-gradient(ellipse at ${targetRect.x + targetRect.width / 2}px ${
                      targetRect.y + targetRect.height / 2
                    }px, transparent ${Math.max(targetRect.width, targetRect.height) * 0.55}px, black ${
                      Math.max(targetRect.width, targetRect.height) * 0.85
                    }px)`
                  : undefined,
                WebkitMaskImage: targetRect
                  ? `radial-gradient(ellipse at ${targetRect.x + targetRect.width / 2}px ${
                      targetRect.y + targetRect.height / 2
                    }px, transparent ${Math.max(targetRect.width, targetRect.height) * 0.55}px, black ${
                      Math.max(targetRect.width, targetRect.height) * 0.85
                    }px)`
                  : undefined,
              }}
            />

            {/* Clean Crisp Highlight Border (No glow, no pulse, clean white outline) */}
            {targetRect && (
              <motion.div
                initial={false}
                animate={{
                  x: targetRect.x - paddingBox,
                  y: targetRect.y - paddingBox,
                  width: targetRect.width + paddingBox * 2,
                  height: targetRect.height + paddingBox * 2,
                }}
                transition={{ type: "spring", damping: 28, stiffness: 220 }}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                }}
                className="rounded-2xl border-2 border-white shadow-sm pointer-events-none z-10"
              />
            )}

            {/* Click backdrop anywhere else to close/advance */}
            <div
              className="absolute inset-0 cursor-default"
              onClick={onClose}
              title="Click outside to exit tour"
            />

            {/* 3. SMART FLOATING EXPLANATION CARD ANCHORED TO HIGHLIGHT */}
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: "spring", damping: 26, stiffness: 240 }}
              style={popoverPosition as React.CSSProperties}
              className="absolute z-50 bg-card/95 backdrop-blur-xl border border-border/80 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()} // prevent closing on card click
            >
              {/* Header: Step Badge & Close */}
              <div className="flex items-center justify-between pb-2 border-b border-border/40">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    Step {currentStep + 1} of {steps.length}
                  </span>
                  <span className="text-xs font-mono text-muted-foreground">
                    Spotlight Guide
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                  title="Close Tour"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Progress Line */}
              <div className="w-full bg-muted/60 rounded-full h-1 overflow-hidden">
                <motion.div
                  className="bg-primary h-full rounded-full transition-all duration-300"
                  style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
                />
              </div>

              {/* Animated Step Content (Slide and cross-fade between steps) */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="space-y-3.5"
                >
                  {/* Title & Description */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
                        <StepIcon className="w-4 h-4" />
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-foreground leading-tight">
                        {step.title}
                      </h3>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed pl-9">
                      {step.description}
                    </p>
                  </div>

                  {/* Step Action Component (e.g. Copy Link, Download Backup) */}
                  {step.action && <div>{step.action}</div>}
                </motion.div>
              </AnimatePresence>

              {/* Bottom Navigation Buttons */}
              <div className="pt-2 border-t border-border/40 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs text-muted-foreground hover:text-foreground font-medium transition-colors cursor-pointer"
                >
                  Skip Tour
                </button>

                <div className="flex items-center gap-1.5">
                  {currentStep > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handlePrev}
                      className="rounded-xl text-xs gap-1 h-8 px-2.5 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </Button>
                  )}

                  <Button
                    size="sm"
                    onClick={handleNext}
                    className="rounded-xl text-xs font-semibold gap-1 h-8 px-3.5 bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-xs"
                  >
                    <span>{currentStep === steps.length - 1 ? "Finish Tour 🎉" : "Next"}</span>
                    {currentStep < steps.length - 1 && (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
