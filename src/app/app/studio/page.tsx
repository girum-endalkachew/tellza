"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useVault } from "@/lib/vault/vault-context";
import { TellzaLogo } from "@/components/tellza-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Layers,
  Download,
  Share2,
  Copy,
  Check,
  Sparkles,
  ArrowLeft,
  Smartphone,
  Square,
  Palette,
  Eye,
  Type,
  CheckCircle2,
  Radio,
  ExternalLink,
} from "lucide-react";

type Preset = "clean" | "bold" | "midnight" | "aurora";
type AspectRatio = "story" | "square";
type CardType = "answer" | "drop" | "pulse";

const PRESET_STYLES: Record<
  Preset,
  {
    name: string;
    bgClass: string;
    cardBg: string;
    textColor: string;
    subColor: string;
    accentColor: string;
    badgeBg: string;
    canvasBg: string;
    canvasCardBg: string;
    canvasText: string;
    canvasSubText: string;
  }
> = {
  clean: {
    name: "Clean Minimal",
    bgClass: "bg-[#fbfbfd]",
    cardBg: "bg-white/95 border-black/10 shadow-lg",
    textColor: "text-zinc-900",
    subColor: "text-zinc-500",
    accentColor: "#2563eb",
    badgeBg: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    canvasBg: "#fbfbfd",
    canvasCardBg: "#ffffff",
    canvasText: "#09090b",
    canvasSubText: "#71717a",
  },
  bold: {
    name: "Bold Dark",
    bgClass: "bg-[#09090b]",
    cardBg: "bg-zinc-900/95 border-zinc-800 shadow-2xl",
    textColor: "text-white",
    subColor: "text-zinc-400",
    accentColor: "#38bdf8",
    badgeBg: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    canvasBg: "#09090b",
    canvasCardBg: "#18181b",
    canvasText: "#ffffff",
    canvasSubText: "#a1a1aa",
  },
  midnight: {
    name: "Midnight Sapphire",
    bgClass: "bg-gradient-to-br from-[#090c16] via-[#0f172a] to-[#1e1b4b]",
    cardBg: "bg-slate-900/90 border-slate-700/60 backdrop-blur-md shadow-2xl",
    textColor: "text-slate-100",
    subColor: "text-slate-400",
    accentColor: "#60a5fa",
    badgeBg: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
    canvasBg: "#090c16",
    canvasCardBg: "#0f172a",
    canvasText: "#f8fafc",
    canvasSubText: "#94a3b8",
  },
  aurora: {
    name: "Aurora Ambient",
    bgClass: "bg-gradient-to-tr from-orange-100/70 via-blue-100/70 to-purple-100/70",
    cardBg: "bg-white/85 border-white/60 backdrop-blur-xl shadow-xl",
    textColor: "text-zinc-900",
    subColor: "text-zinc-600",
    accentColor: "#7c3aed",
    badgeBg: "bg-purple-500/15 text-purple-700 border-purple-500/30",
    canvasBg: "#fed7aa",
    canvasCardBg: "#ffffff",
    canvasText: "#0f172a",
    canvasSubText: "#64748b",
  },
};

function StudioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { activeSpace } = useVault();

  useEffect(() => {
    if (activeSpace) {
      const q = searchParams.toString();
      router.replace(`/app/${activeSpace.spaceId}/inbox?tab=studio${q ? `&${q}` : ""}`);
    }
  }, [activeSpace, router, searchParams]);

  // Form / Card state
  const [cardType, setCardType] = useState<CardType>("answer");
  const [preset, setPreset] = useState<Preset>("clean");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("story");
  const [headline, setHeadline] = useState("Anonymous Question");
  const [bodyText, setBodyText] = useState(
    "What's the best piece of advice you've ever received that actually changed how you live?"
  );
  const [subText, setSubText] = useState("Answered on Tellza");
  const [showWatermark, setShowWatermark] = useState(true);

  const [isExporting, setIsExporting] = useState(false);
  const [exportedSuccess, setExportedSuccess] = useState(false);

  // Hidden canvas reference
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Load URL query params if provided
  useEffect(() => {
    const qHeadline = searchParams.get("headline");
    const qBody = searchParams.get("body");
    const qType = searchParams.get("type") as CardType | null;

    if (qHeadline) setHeadline(qHeadline);
    if (qBody) setBodyText(qBody);
    if (qType && ["answer", "drop", "pulse"].includes(qType)) {
      setCardType(qType);
    }
  }, [searchParams]);

  const currentPreset = PRESET_STYLES[preset];
  const isStory = aspectRatio === "story";

  // Canvas Image Rendering and Download
  const handleExportPNG = async () => {
    try {
      setIsExporting(true);
      const canvas = canvasRef.current;
      if (!canvas) return;

      const width = 1080;
      const height = isStory ? 1920 : 1080;
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // 1. Draw Canvas Background
      if (preset === "aurora") {
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, "#fed7aa"); // Warm peach
        grad.addColorStop(0.5, "#93c5fd"); // Sky blue
        grad.addColorStop(1, "#e9d5ff"); // Lilac
        ctx.fillStyle = grad;
      } else if (preset === "midnight") {
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, "#090c16");
        grad.addColorStop(0.5, "#0f172a");
        grad.addColorStop(1, "#1e1b4b");
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = currentPreset.canvasBg;
      }
      ctx.fillRect(0, 0, width, height);

      // 2. Draw Center Content Box
      const cardPadding = 80;
      const cardX = cardPadding;
      const cardWidth = width - cardPadding * 2;
      const cardHeight = isStory ? height * 0.65 : height * 0.75;
      const cardY = (height - cardHeight) / 2;
      const radius = 48;

      // Card rounded rectangle
      ctx.save();
      ctx.fillStyle = currentPreset.canvasCardBg;
      ctx.shadowColor = "rgba(0, 0, 0, 0.12)";
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 16;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardWidth, cardHeight, radius);
      ctx.fill();
      ctx.restore();

      // Card Inner Content
      const innerX = cardX + 70;
      let curY = cardY + 90;

      // Badge
      ctx.font = "bold 28px sans-serif";
      ctx.fillStyle = currentPreset.accentColor;
      const badgeText = cardType === "answer" ? "Q&A ANSWER" : cardType === "drop" ? "TELLZA DROP" : "PULSE RESULT";
      ctx.fillText(badgeText, innerX, curY);

      curY += 60;

      // Headline
      ctx.font = "bold 52px sans-serif";
      ctx.fillStyle = currentPreset.canvasText;
      const headlineWords = headline.split(" ");
      let line = "";
      for (const word of headlineWords) {
        const testLine = line + word + " ";
        const metrics = ctx.measureText(testLine);
        if (metrics.width > cardWidth - 140 && line !== "") {
          ctx.fillText(line, innerX, curY);
          line = word + " ";
          curY += 65;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, innerX, curY);

      curY += 70;

      // Divider
      ctx.strokeStyle = preset === "bold" ? "#27272a" : "#e4e4e7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(innerX, curY);
      ctx.lineTo(cardX + cardWidth - 70, curY);
      ctx.stroke();

      curY += 70;

      // Body text
      ctx.font = "40px sans-serif";
      ctx.fillStyle = currentPreset.canvasSubText;
      const bodyWords = bodyText.split(" ");
      let bLine = "";
      for (const word of bodyWords) {
        const testLine = bLine + word + " ";
        const metrics = ctx.measureText(testLine);
        if (metrics.width > cardWidth - 140 && bLine !== "") {
          ctx.fillText(bLine, innerX, curY);
          bLine = word + " ";
          curY += 56;
        } else {
          bLine = testLine;
        }
      }
      ctx.fillText(bLine, innerX, curY);

      // Footer branding outside card
      if (showWatermark) {
        const footerY = height - 100;
        ctx.font = "bold 34px sans-serif";
        ctx.fillStyle = preset === "bold" || preset === "midnight" ? "#ffffff" : "#09090b";
        ctx.textAlign = "center";
        const handleText = activeSpace ? `tellza.me/u/${activeSpace.handle}` : "tellza.me";
        ctx.fillText(`tellza · ${handleText}`, width / 2, footerY);
      }

      // 3. Trigger Download
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `tellza-${cardType}-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        setExportedSuccess(true);
        setTimeout(() => setExportedSuccess(false), 2500);
      }, "image/png");
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setIsExporting(false);
    }
  };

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
            <span className="hidden sm:inline">Back</span>
          </Link>
          <div className="h-4 w-px bg-border/60 hidden sm:block" />
          <TellzaLogo size={36} showText textClassName="text-xl font-bold tracking-tight" />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-primary font-mono hidden sm:inline">
            Tellza Studio
          </span>
          <ThemeToggle />
          <Button
            onClick={handleExportPNG}
            disabled={isExporting}
            size="sm"
            className="rounded-full px-5 h-9 font-semibold text-xs gap-1.5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 shadow-sm cursor-pointer"
          >
            {exportedSuccess ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-500">Downloaded!</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>{isExporting ? "Exporting..." : "Export PNG"}</span>
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Controls & Presets (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight">Studio Cards</h1>
            <p className="text-xs text-muted-foreground">
              Turn owner-approved answers, poll results, or drop prompts into shareable social graphics.
            </p>
          </div>

          {/* Preset Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-primary" />
              <span>Visual Theme Preset</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(PRESET_STYLES) as Preset[]).map((p) => {
                const s = PRESET_STYLES[p];
                const isSelected = preset === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreset(p)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/20 shadow-xs"
                        : "border-border/70 hover:border-border bg-card/60"
                    }`}
                  >
                    <span className="block text-xs font-bold text-foreground truncate">
                      {s.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground capitalize">
                      {p}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Aspect Ratio Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-primary" />
              <span>Aspect Ratio</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAspectRatio("story")}
                className={`p-3 rounded-2xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                  aspectRatio === "story"
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20 font-semibold"
                    : "border-border/70 text-muted-foreground hover:text-foreground"
                }`}
              >
                <Smartphone className="w-4 h-4 text-primary" />
                <div className="text-left">
                  <span className="block text-xs text-foreground">9:16 Story</span>
                  <span className="text-[10px] text-muted-foreground">Instagram / TikTok</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAspectRatio("square")}
                className={`p-3 rounded-2xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                  aspectRatio === "square"
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20 font-semibold"
                    : "border-border/70 text-muted-foreground hover:text-foreground"
                }`}
              >
                <Square className="w-4 h-4 text-primary" />
                <div className="text-left">
                  <span className="block text-xs text-foreground">1:1 Square</span>
                  <span className="text-[10px] text-muted-foreground">Feed / Twitter / LinkedIn</span>
                </div>
              </button>
            </div>
          </div>

          {/* Text Inputs */}
          <div className="space-y-3 p-4 rounded-2xl bg-card border border-border/70">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Headline / Question</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                maxLength={180}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Body Content / Answer</label>
              <textarea
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                rows={3}
                maxLength={600}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none resize-none leading-relaxed"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={showWatermark}
                onChange={(e) => setShowWatermark(e.target.checked)}
                className="rounded text-primary focus:ring-primary"
              />
              <span>Include Tellza brand tag</span>
            </label>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Interactive Preview (7 cols) */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center p-4 sm:p-8 rounded-3xl bg-secondary/30 border border-border/50 min-h-[500px]">
          {/* Card Frame */}
          <div
            className={`w-full max-w-sm rounded-3xl p-6 transition-all duration-300 flex flex-col justify-between ${
              currentPreset.bgClass
            } ${isStory ? "aspect-[9/16]" : "aspect-square"}`}
          >
            {/* Inner Content Card */}
            <div
              className={`p-6 rounded-2xl border flex flex-col justify-between space-y-4 ${currentPreset.cardBg}`}
            >
              <div className="space-y-3">
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase border ${currentPreset.badgeBg}`}
                >
                  {cardType === "answer" ? "Q&A ANSWER" : cardType === "drop" ? "TELLZA DROP" : "PULSE RESULT"}
                </span>

                <h3 className={`text-lg font-extrabold tracking-tight leading-snug ${currentPreset.textColor}`}>
                  {headline}
                </h3>
              </div>

              <div className="pt-2 border-t border-border/30">
                <p className={`text-xs leading-relaxed line-clamp-6 ${currentPreset.subColor}`}>
                  {bodyText}
                </p>
              </div>
            </div>

            {/* Bottom Footer Watermark */}
            {showWatermark && (
              <div className="flex items-center justify-center gap-2 pt-4 select-none opacity-90">
                <TellzaLogo size={24} />
                <span className={`text-xs font-bold tracking-tight ${preset === "bold" || preset === "midnight" ? "text-white" : "text-zinc-900"}`}>
                  tellza.me{activeSpace ? `/u/${activeSpace.handle}` : ""}
                </span>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Hidden Canvas for High-Resolution 1080p Image Export */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs font-mono">Loading Studio...</div>}>
      <StudioContent />
    </Suspense>
  );
}
