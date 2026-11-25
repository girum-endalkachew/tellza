"use client";

import React, { useState, useEffect, useRef } from "react";
import { useVault } from "@/lib/vault/vault-context";
import { Button } from "@/components/ui/button";
import {
  Download,
  Check,
  Smartphone,
  Square,
  Palette,
  Eye,
  Type,
  Copy,
  Sparkles,
  Share2,
  Sliders,
  Layers,
  Wand2,
  Flame,
  MessageCircle,
  HelpCircle,
  CheckCircle2,
} from "lucide-react";

export type Preset =
  | "clean"
  | "bold"
  | "crimson"
  | "midnight"
  | "sunset"
  | "emerald"
  | "aurora"
  | "bubblegum"
  | "cyber"
  | "editorial"
  | "glass"
  | "nordic";

export type AspectRatio = "story" | "square" | "landscape";
export type FontStyle = "sans" | "serif" | "mono";
export type FrameShape = "rounded" | "squircle" | "brutalist" | "polaroid";

export interface PresetConfig {
  name: string;
  category: string;
  bgClass: string;
  cardBg: string;
  textColor: string;
  subColor: string;
  accentColor: string;
  badgeBg: string;
  canvasBg: string;
  canvasGradient?: string[];
  canvasCardBg: string;
  canvasCardBorder: string;
  canvasText: string;
  canvasSubText: string;
  isDark: boolean;
}

export const PRESET_STYLES: Record<Preset, PresetConfig> = {
  clean: {
    name: "Clean Milk",
    category: "Minimal",
    bgClass: "bg-[#f8fafc]",
    cardBg: "bg-white/95 border-slate-200/80 shadow-xl",
    textColor: "text-slate-900",
    subColor: "text-slate-500",
    accentColor: "#2563eb",
    badgeBg: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    canvasBg: "#f8fafc",
    canvasCardBg: "#ffffff",
    canvasCardBorder: "#e2e8f0",
    canvasText: "#0f172a",
    canvasSubText: "#64748b",
    isDark: false,
  },
  bold: {
    name: "Onyx Stealth",
    category: "Dark",
    bgClass: "bg-[#09090b]",
    cardBg: "bg-zinc-900/95 border-zinc-800 shadow-2xl",
    textColor: "text-white",
    subColor: "text-zinc-400",
    accentColor: "#38bdf8",
    badgeBg: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    canvasBg: "#09090b",
    canvasCardBg: "#18181b",
    canvasCardBorder: "#27272a",
    canvasText: "#ffffff",
    canvasSubText: "#a1a1aa",
    isDark: true,
  },
  crimson: {
    name: "Tellza Red",
    category: "Brand",
    bgClass: "bg-gradient-to-br from-[#1c0404] via-[#5c0808] to-[#991b1b]",
    cardBg: "bg-zinc-950/95 border-red-500/35 shadow-2xl backdrop-blur-xl",
    textColor: "text-white",
    subColor: "text-red-100/80",
    accentColor: "#ef4444",
    badgeBg: "bg-red-500/20 text-red-300 border-red-500/30",
    canvasBg: "#1c0404",
    canvasGradient: ["#1c0404", "#5c0808", "#991b1b"],
    canvasCardBg: "#0f0202",
    canvasCardBorder: "#7f1d1d",
    canvasText: "#ffffff",
    canvasSubText: "#fca5a5",
    isDark: true,
  },
  midnight: {
    name: "Midnight Nebula",
    category: "Gradient",
    bgClass: "bg-gradient-to-br from-[#090d16] via-[#1e1b4b] to-[#020617]",
    cardBg: "bg-slate-900/90 border-indigo-500/30 shadow-2xl backdrop-blur-xl",
    textColor: "text-slate-100",
    subColor: "text-slate-400",
    accentColor: "#818cf8",
    badgeBg: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
    canvasBg: "#090d16",
    canvasGradient: ["#090d16", "#1e1b4b", "#020617"],
    canvasCardBg: "#0f172a",
    canvasCardBorder: "#312e81",
    canvasText: "#f8fafc",
    canvasSubText: "#94a3b8",
    isDark: true,
  },
  sunset: {
    name: "Miami Sunset",
    category: "Vibrant",
    bgClass: "bg-gradient-to-tr from-[#3b0764] via-[#be185d] to-[#fb923c]",
    cardBg: "bg-purple-950/90 border-pink-500/30 shadow-2xl backdrop-blur-xl",
    textColor: "text-white",
    subColor: "text-pink-100/80",
    accentColor: "#fb923c",
    badgeBg: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    canvasBg: "#3b0764",
    canvasGradient: ["#3b0764", "#be185d", "#fb923c"],
    canvasCardBg: "#1e0b36",
    canvasCardBorder: "#831843",
    canvasText: "#ffffff",
    canvasSubText: "#fed7aa",
    isDark: true,
  },
  emerald: {
    name: "Royal Forest",
    category: "Luxury",
    bgClass: "bg-gradient-to-br from-[#022c22] via-[#064e3b] to-[#047857]",
    cardBg: "bg-emerald-950/90 border-emerald-500/30 shadow-2xl backdrop-blur-xl",
    textColor: "text-emerald-50",
    subColor: "text-emerald-200/80",
    accentColor: "#34d399",
    badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    canvasBg: "#022c22",
    canvasGradient: ["#022c22", "#064e3b", "#047857"],
    canvasCardBg: "#031e17",
    canvasCardBorder: "#065f46",
    canvasText: "#ecfdf5",
    canvasSubText: "#a7f3d0",
    isDark: true,
  },
  aurora: {
    name: "Sunset Radiant",
    category: "Gradient",
    bgClass: "bg-gradient-to-tr from-[#ffe4e6] via-[#fed7aa] to-[#e0f2fe]",
    cardBg: "bg-white/90 border-pink-300/40 shadow-xl backdrop-blur-xl",
    textColor: "text-zinc-900",
    subColor: "text-zinc-600",
    accentColor: "#f43f5e",
    badgeBg: "bg-pink-500/15 text-pink-600 border-pink-500/25",
    canvasBg: "#ffe4e6",
    canvasGradient: ["#ffe4e6", "#fed7aa", "#e0f2fe"],
    canvasCardBg: "#ffffff",
    canvasCardBorder: "#fbcfe8",
    canvasText: "#18181b",
    canvasSubText: "#52525b",
    isDark: false,
  },
  bubblegum: {
    name: "Pastel Pop",
    category: "Fun",
    bgClass: "bg-[#fdf4ff]",
    cardBg: "bg-white border-2 border-zinc-950 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]",
    textColor: "text-zinc-950",
    subColor: "text-zinc-700",
    accentColor: "#ec4899",
    badgeBg: "bg-fuchsia-500/15 text-fuchsia-700 border-fuchsia-500/30",
    canvasBg: "#fdf4ff",
    canvasCardBg: "#ffffff",
    canvasCardBorder: "#09090b",
    canvasText: "#09090b",
    canvasSubText: "#3f3f46",
    isDark: false,
  },
  cyber: {
    name: "Matrix Emerald",
    category: "Dark",
    bgClass: "bg-[#050e0a]",
    cardBg: "bg-zinc-950/95 border-emerald-500/30 shadow-2xl",
    textColor: "text-emerald-50",
    subColor: "text-emerald-400/70",
    accentColor: "#10b981",
    badgeBg: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    canvasBg: "#050e0a",
    canvasCardBg: "#09140f",
    canvasCardBorder: "#065f46",
    canvasText: "#ecfdf5",
    canvasSubText: "#6ee7b7",
    isDark: true,
  },
  editorial: {
    name: "Monochrome Vogue",
    category: "Minimal",
    bgClass: "bg-[#18181b]",
    cardBg: "bg-[#09090b] border border-zinc-800 shadow-2xl",
    textColor: "text-zinc-50",
    subColor: "text-zinc-400",
    accentColor: "#ffffff",
    badgeBg: "bg-zinc-800 text-zinc-300 border-zinc-700",
    canvasBg: "#18181b",
    canvasCardBg: "#09090b",
    canvasCardBorder: "#27272a",
    canvasText: "#ffffff",
    canvasSubText: "#a1a1aa",
    isDark: true,
  },
  glass: {
    name: "Prism Crystal",
    category: "Modern",
    bgClass: "bg-gradient-to-tr from-sky-400/30 via-purple-400/30 to-amber-300/30",
    cardBg: "bg-white/70 dark:bg-zinc-900/70 border-white/40 dark:border-white/10 shadow-2xl backdrop-blur-2xl",
    textColor: "text-foreground",
    subColor: "text-muted-foreground",
    accentColor: "#8b5cf6",
    badgeBg: "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/25",
    canvasBg: "#e0e7ff",
    canvasGradient: ["#bae6fd", "#e9d5ff", "#fef08a"],
    canvasCardBg: "#ffffff",
    canvasCardBorder: "#e0e7ff",
    canvasText: "#0f172a",
    canvasSubText: "#475569",
    isDark: false,
  },
  nordic: {
    name: "Nordic Frost",
    category: "Minimal",
    bgClass: "bg-gradient-to-tr from-[#e0f2fe] via-[#ede9fe] to-[#fce7f3]",
    cardBg: "bg-white/90 border-indigo-200/60 shadow-xl backdrop-blur-xl",
    textColor: "text-slate-900",
    subColor: "text-slate-600",
    accentColor: "#6366f1",
    badgeBg: "bg-indigo-500/15 text-indigo-600 border-indigo-500/25",
    canvasBg: "#e0e7fe",
    canvasGradient: ["#e0f2fe", "#ede9fe", "#fce7f3"],
    canvasCardBg: "#ffffff",
    canvasCardBorder: "#c7d2fe",
    canvasText: "#0f172a",
    canvasSubText: "#475569",
    isDark: false,
  },
};

const PROMPT_INSPIRATIONS = [
  "Send me anonymous confessions",
  "What is an honest thought you've never told me?",
  "Tell me what you really think of my vibe",
  "Spill the tea. I won't know it's you",
  "Ask me anything you're too shy to ask in person",
  "Give me your unfiltered first impression",
  "What song reminds you of me?",
  "Rate my aesthetic from 1 to 10",
];

const VIBE_TAGS = [
  "Anonymous Q&A",
  "Secret Confession",
  "Hot Take",
  "First Impression",
  "Real Talk",
  "Rate Me",
  "Ask Me Anything",
];

const ACCENT_SWATCHES = [
  { name: "Blue", color: "#2563eb" },
  { name: "Violet", color: "#8b5cf6" },
  { name: "Pink", color: "#ec4899" },
  { name: "Coral", color: "#f97316" },
  { name: "Emerald", color: "#10b981" },
  { name: "Sky", color: "#0ea5e9" },
  { name: "Amber", color: "#eab308" },
];

interface StudioViewProps {
  initialHeadline?: string;
  initialBody?: string;
}

export function StudioView({ initialHeadline, initialBody }: StudioViewProps) {
  const { activeSpace } = useVault();

  const logoImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const img = new Image();
      img.src = "/logo.png";
      img.onload = () => {
        logoImgRef.current = img;
      };
    }
  }, []);

  const [preset, setPreset] = useState<Preset>("clean");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("story");
  const [fontStyle, setFontStyle] = useState<FontStyle>("sans");
  const [frameShape, setFrameShape] = useState<FrameShape>("rounded");

  const [headline, setHeadline] = useState(
    initialHeadline || "Send me anonymous confessions"
  );
  const [bodyText, setBodyText] = useState(
    initialBody || "Drop your honest, unfiltered thoughts. No account needed and zero identity tracked."
  );
  const [vibeTag, setVibeTag] = useState("Anonymous Q&A");
  const [showWatermark, setShowWatermark] = useState(true);
  const [customAccent, setCustomAccent] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportedSuccess, setExportedSuccess] = useState(false);
  const [copiedImageSuccess, setCopiedImageSuccess] = useState(false);
  const [copiedLinkSuccess, setCopiedLinkSuccess] = useState(false);

  useEffect(() => {
    if (initialHeadline) setHeadline(initialHeadline);
    if (initialBody) setBodyText(initialBody);
  }, [initialHeadline, initialBody]);

  const currentPreset = PRESET_STYLES[preset];
  const activeAccent = customAccent || currentPreset.accentColor;

  const getFontFamily = () => {
    switch (fontStyle) {
      case "serif":
        return "Georgia, 'Times New Roman', serif";
      case "mono":
        return "'Courier New', Courier, monospace";
      default:
        return "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    }
  };

  const getFrameRadius = () => {
    switch (frameShape) {
      case "squircle":
        return "rounded-[2.25rem]";
      case "brutalist":
        return "rounded-sm border-2 border-foreground shadow-[6px_6px_0px_0px_rgba(0,0,0,0.9)]";
      case "polaroid":
        return "rounded-lg pb-10 shadow-xl border-t border-x border-border";
      default:
        return "rounded-2xl";
    }
  };

  const renderToCanvas = (): HTMLCanvasElement => {
    const width = 1080;
    let height = 1920;
    if (aspectRatio === "square") height = 1080;
    if (aspectRatio === "landscape") height = 608;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context not available");

    // Draw Background
    if (currentPreset.canvasGradient) {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, currentPreset.canvasGradient[0]);
      grad.addColorStop(0.5, currentPreset.canvasGradient[1]);
      grad.addColorStop(1, currentPreset.canvasGradient[2]);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = currentPreset.canvasBg;
    }
    ctx.fillRect(0, 0, width, height);

    // Card dimensions
    let cardWidth = 880;
    let cardHeight = aspectRatio === "story" ? 1160 : aspectRatio === "square" ? 760 : 440;
    if (aspectRatio === "landscape") {
      cardWidth = 960;
    }

    const cardX = (width - cardWidth) / 2;
    const cardY = (height - cardHeight) / 2 - (showWatermark ? 40 : 0);

    // Draw Card Shadow & Shape
    ctx.save();
    if (frameShape === "brutalist") {
      ctx.fillStyle = "#000000";
      ctx.fillRect(cardX + 16, cardY + 16, cardWidth, cardHeight);
      ctx.fillStyle = currentPreset.canvasCardBg;
      ctx.fillRect(cardX, cardY, cardWidth, cardHeight);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 6;
      ctx.strokeRect(cardX, cardY, cardWidth, cardHeight);
    } else {
      ctx.shadowColor = "rgba(0, 0, 0, 0.18)";
      ctx.shadowBlur = 50;
      ctx.shadowOffsetY = 24;

      ctx.fillStyle = currentPreset.canvasCardBg;
      ctx.beginPath();
      const radius = frameShape === "squircle" ? 64 : 40;
      ctx.roundRect(cardX, cardY, cardWidth, cardHeight, radius);
      ctx.fill();

      // Border outline
      ctx.strokeStyle = currentPreset.canvasCardBorder;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    // Inner Content Drawing
    const innerX = cardX + 70;

    // Card Header: Tellza Logo + Brand Name "tellza"
    const headerY = cardY + (aspectRatio === "landscape" ? 45 : 75);
    if (logoImgRef.current && logoImgRef.current.complete) {
      try {
        if (currentPreset.isDark) {
          const off = document.createElement("canvas");
          off.width = 92;
          off.height = 92;
          const octx = off.getContext("2d");
          if (octx) {
            octx.drawImage(logoImgRef.current, 0, 0, 92, 92);
            octx.globalCompositeOperation = "source-in";
            octx.fillStyle = "#ffffff";
            octx.fillRect(0, 0, 92, 92);
            ctx.drawImage(off, innerX, headerY, 46, 46);
          } else {
            ctx.drawImage(logoImgRef.current, innerX, headerY, 46, 46);
          }
        } else {
          ctx.drawImage(logoImgRef.current, innerX, headerY, 46, 46);
        }
      } catch {}
    }
    ctx.font = `900 34px ${getFontFamily()}`;
    ctx.fillStyle = currentPreset.isDark ? "#ffffff" : "#09090b";
    ctx.textAlign = "left";
    ctx.fillText("tellza", innerX + 56, headerY + 34);

    // Vibe Tag / Category Badge (Top Right of Card)
    ctx.font = `bold 22px ${getFontFamily()}`;
    ctx.fillStyle = activeAccent;
    ctx.textAlign = "right";
    ctx.fillText(vibeTag.toUpperCase(), cardX + cardWidth - 70, headerY + 34);
    ctx.textAlign = "left"; // reset alignment

    let curY = headerY + (aspectRatio === "landscape" ? 75 : 95);

    // Headline
    const headlineFontSize = aspectRatio === "landscape" ? 42 : 54;
    ctx.font = `bold ${headlineFontSize}px ${getFontFamily()}`;
    ctx.fillStyle = currentPreset.canvasText;

    const words = (headline || "Ask Me Anything").split(" ");
    let line = "";
    for (const word of words) {
      const testLine = line + word + " ";
      const metrics = ctx.measureText(testLine);
      if (metrics.width > cardWidth - 140 && line !== "") {
        ctx.fillText(line, innerX, curY);
        line = word + " ";
        curY += headlineFontSize + 14;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, innerX, curY);

    curY += aspectRatio === "landscape" ? 35 : 55;

    // Divider Line
    ctx.strokeStyle = currentPreset.isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(innerX, curY);
    ctx.lineTo(cardX + cardWidth - 70, curY);
    ctx.stroke();

    curY += aspectRatio === "landscape" ? 45 : 65;

    // Body text
    const bodyFontSize = aspectRatio === "landscape" ? 30 : 38;
    ctx.font = `${bodyFontSize}px ${getFontFamily()}`;
    ctx.fillStyle = currentPreset.canvasSubText;

    const bodyWords = (bodyText || "").split(" ");
    let bLine = "";
    for (const word of bodyWords) {
      const testLine = bLine + word + " ";
      const metrics = ctx.measureText(testLine);
      if (metrics.width > cardWidth - 140 && bLine !== "") {
        ctx.fillText(bLine, innerX, curY);
        bLine = word + " ";
        curY += bodyFontSize + 16;
      } else {
        bLine = testLine;
      }
    }
    ctx.fillText(bLine, innerX, curY);

    // Instagram-Style Story Sticker Link Pill
    if (showWatermark) {
      const stickerWidth = Math.min(cardWidth - 40, 560);
      const stickerHeight = 88;
      const stickerX = (width - stickerWidth) / 2;
      const stickerY = height - (aspectRatio === "landscape" ? 120 : 160);

      ctx.save();
      // On dark cards, draw bright luminous white sticker pill
      ctx.shadowColor = currentPreset.isDark ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.12)";
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(stickerX, stickerY, stickerWidth, stickerHeight, 44);
      ctx.fill();

      if (!currentPreset.isDark) {
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();

      // Sticker text
      ctx.font = `bold 30px ${getFontFamily()}`;
      ctx.fillStyle = "#09090b";
      ctx.textAlign = "center";
      const handleText = activeSpace ? `tellza.me/u/${activeSpace.handle}` : "tellza.me";
      ctx.fillText(`🔗 ${handleText}`, width / 2, stickerY + 55);

      // Subtitle below sticker
      ctx.font = `600 22px ${getFontFamily()}`;
      ctx.fillStyle = currentPreset.isDark ? "rgba(255, 255, 255, 0.85)" : "rgba(15, 23, 42, 0.65)";
      ctx.fillText("Tap to send anonymous message", width / 2, stickerY + 124);
    }

    return canvas;
  };

  const handleExportPNG = async () => {
    try {
      setIsExporting(true);
      const canvas = renderToCanvas();

      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `tellza-${preset}-${aspectRatio}-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        setExportedSuccess(true);
        setTimeout(() => setExportedSuccess(false), 3000);
      });
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyImage = async () => {
    try {
      const canvas = renderToCanvas();
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": blob }),
          ]);
          setCopiedImageSuccess(true);
          setTimeout(() => setCopiedImageSuccess(false), 2500);
        } catch {
          handleExportPNG();
        }
      });
    } catch (err) {
      console.error("Copy image error:", err);
    }
  };

  const handleCopyLink = () => {
    if (!activeSpace) return;
    const link = `${window.location.origin}/u/${activeSpace.handle}`;
    navigator.clipboard.writeText(link);
    setCopiedLinkSuccess(true);
    setTimeout(() => setCopiedLinkSuccess(false), 2000);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl w-full mx-auto font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Social Card Studio</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Tellza Studio</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Design high-resolution 1080p cards for Instagram Stories, Snapchat, and Twitter feeds.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyLink}
            className="rounded-xl text-xs gap-1.5 h-9"
          >
            {copiedLinkSuccess ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span>{copiedLinkSuccess ? "Link Copied" : "Copy Profile Link"}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyImage}
            className="rounded-xl text-xs gap-1.5 h-9"
          >
            {copiedImageSuccess ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedImageSuccess ? "Image Copied!" : "Copy Card"}</span>
          </Button>

          <Button
            onClick={handleExportPNG}
            disabled={isExporting}
            className="rounded-xl px-4 h-9 font-semibold text-xs gap-1.5 shadow-sm"
          >
            {exportedSuccess ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Saved PNG!</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>{isExporting ? "Rendering..." : "Download PNG"}</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Controls Column (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. Theme Presets */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-primary" />
                <span>Visual Theme</span>
              </span>
              <span className="text-[10px] text-muted-foreground uppercase">{currentPreset.category}</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                [
                  "clean",
                  "bold",
                  "crimson",
                  "midnight",
                  "sunset",
                  "emerald",
                  "aurora",
                  "bubblegum",
                  "cyber",
                  "editorial",
                  "glass",
                  "nordic",
                ] as const
              ).map((p) => {
                const cfg = PRESET_STYLES[p];
                const isSel = preset === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPreset(p);
                      setCustomAccent(null);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSel
                        ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary/30"
                        : "border-border/60 bg-card/60 hover:bg-secondary/40"
                    }`}
                  >
                    <div className="text-xs font-bold text-foreground">{cfg.name}</div>
                    <div className="text-[10px] text-muted-foreground capitalize mt-0.5">
                      {cfg.category}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Format & Layout */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-primary" />
              <span>Canvas Format</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setAspectRatio("story")}
                className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                  aspectRatio === "story"
                    ? "border-primary bg-primary/10 font-semibold"
                    : "border-border/60 bg-card/60 hover:bg-secondary/40"
                }`}
              >
                <Smartphone className="w-4 h-4 mx-auto mb-1 text-primary" />
                <div className="text-xs text-foreground font-medium">Story</div>
                <div className="text-[10px] text-muted-foreground">9:16</div>
              </button>

              <button
                type="button"
                onClick={() => setAspectRatio("square")}
                className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                  aspectRatio === "square"
                    ? "border-primary bg-primary/10 font-semibold"
                    : "border-border/60 bg-card/60 hover:bg-secondary/40"
                }`}
              >
                <Square className="w-4 h-4 mx-auto mb-1 text-primary" />
                <div className="text-xs text-foreground font-medium">Square</div>
                <div className="text-[10px] text-muted-foreground">1:1</div>
              </button>

              <button
                type="button"
                onClick={() => setAspectRatio("landscape")}
                className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                  aspectRatio === "landscape"
                    ? "border-primary bg-primary/10 font-semibold"
                    : "border-border/60 bg-card/60 hover:bg-secondary/40"
                }`}
              >
                <Layers className="w-4 h-4 mx-auto mb-1 text-primary" />
                <div className="text-xs text-foreground font-medium">Banner</div>
                <div className="text-[10px] text-muted-foreground">16:9</div>
              </button>
            </div>
          </div>

          {/* 3. Card Frame & Typography */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-primary" />
                <span>Card Style</span>
              </label>
              <select
                value={frameShape}
                onChange={(e) => setFrameShape(e.target.value as FrameShape)}
                className="w-full px-3 py-2 rounded-xl bg-card border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="rounded">Smooth Rounded</option>
                <option value="squircle">Deep Curvature</option>
                <option value="brutalist">Neo-Brutalist</option>
                <option value="polaroid">Classic Polaroid</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-primary" />
                <span>Typography</span>
              </label>
              <select
                value={fontStyle}
                onChange={(e) => setFontStyle(e.target.value as FontStyle)}
                className="w-full px-3 py-2 rounded-xl bg-card border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="sans">Modern Sans</option>
                <option value="serif">Editorial Serif</option>
                <option value="mono">Clean Mono</option>
              </select>
            </div>
          </div>

          {/* 4. Accent Color Swatches */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground">Accent Highlight</label>
            <div className="flex items-center gap-2 flex-wrap">
              {ACCENT_SWATCHES.map((swatch) => (
                <button
                  key={swatch.color}
                  type="button"
                  onClick={() => setCustomAccent(swatch.color)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                    activeAccent === swatch.color
                      ? "scale-110 border-foreground shadow-xs"
                      : "border-transparent hover:scale-105"
                  }`}
                  style={{ backgroundColor: swatch.color }}
                  title={swatch.name}
                />
              ))}
            </div>
          </div>

          {/* 5. Prompt Inspiration Quick Fillers */}
          <div className="space-y-2 p-3.5 rounded-2xl bg-secondary/30 border border-border/50">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Wand2 className="w-3.5 h-3.5 text-primary" />
              <span>Quick Prompt Fillers</span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {PROMPT_INSPIRATIONS.map((promptText, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setHeadline(promptText)}
                  className="px-2.5 py-1 rounded-lg bg-card border border-border/60 text-[11px] text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>

          {/* 6. Text Editor */}
          <div className="space-y-3 p-4 rounded-2xl bg-card/60 border border-border/60">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Category Tag</label>
              <div className="flex gap-1.5 overflow-x-auto pb-1 mb-2 scrollbar-none">
                {VIBE_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setVibeTag(tag)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors shrink-0 ${
                      vibeTag === tag
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={vibeTag}
                onChange={(e) => setVibeTag(e.target.value)}
                maxLength={30}
                className="w-full px-3 py-1.5 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Headline Title</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                maxLength={90}
                className="w-full px-3 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary font-medium"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Body Context</label>
              <textarea
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                rows={3}
                maxLength={240}
                className="w-full px-3 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary resize-none"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-muted-foreground">Show Profile Watermark</span>
              <input
                type="checkbox"
                checked={showWatermark}
                onChange={(e) => setShowWatermark(e.target.checked)}
                className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Live Preview Column (7 cols) */}
        <div className="lg:col-span-7 flex flex-col items-center sticky top-6">
          <div className="w-full flex items-center justify-between mb-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5 font-medium">
              <Eye className="w-3.5 h-3.5 text-primary" />
              <span>Live Card Preview</span>
            </span>
            <span className="font-mono text-[10px]">
              {aspectRatio === "story"
                ? "1080 × 1920 (9:16)"
                : aspectRatio === "square"
                ? "1080 × 1080 (1:1)"
                : "1920 × 1080 (16:9)"}
            </span>
          </div>

          {/* Interactive Card Canvas Container */}
          <div
            className={`w-full transition-all duration-300 flex flex-col justify-between shadow-2xl p-6 sm:p-8 ${
              currentPreset.bgClass
            } ${
              aspectRatio === "story"
                ? "max-w-[340px] sm:max-w-[380px] aspect-[9/16] rounded-3xl"
                : aspectRatio === "square"
                ? "max-w-[400px] aspect-square rounded-3xl"
                : "max-w-[500px] aspect-[16/9] rounded-2xl"
            }`}
            style={{
              fontFamily: getFontFamily(),
            }}
          >
            {/* Inner Styled Card */}
            <div
              className={`p-6 transition-all duration-200 border my-auto ${
                currentPreset.cardBg
              } ${getFrameRadius()}`}
            >
              {/* Card Header: Mascot Logo + Brand Name + Vibe Tag */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 relative shrink-0">
                    <img
                      src="/logo.png"
                      alt="Tellza"
                      className={`w-full h-full object-contain ${currentPreset.isDark ? "invert" : ""}`}
                    />
                  </div>
                  <span
                    className={`text-xs font-black tracking-tight ${
                      currentPreset.isDark ? "text-white" : "text-zinc-900"
                    }`}
                  >
                    tellza
                  </span>
                </div>

                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border inline-block"
                  style={{
                    backgroundColor: `${activeAccent}18`,
                    color: activeAccent,
                    borderColor: `${activeAccent}35`,
                  }}
                >
                  {vibeTag}
                </span>
              </div>

              {/* Headline */}
              <h3
                className={`text-base sm:text-lg font-extrabold leading-snug ${currentPreset.textColor}`}
              >
                {headline || "Prompt Title"}
              </h3>

              {/* Divider */}
              <div className="h-px bg-border/40 my-3" />

              {/* Body */}
              <p className={`text-xs sm:text-sm leading-relaxed ${currentPreset.subColor}`}>
                {bodyText || "Your card body description here..."}
              </p>
            </div>

            {/* Instagram-Style Story Sticker Link Pill */}
            {showWatermark && (
              <div className="mt-auto pt-3 flex flex-col items-center gap-1.5 select-none">
                <div
                  className={`px-4 py-2 rounded-full text-xs font-bold tracking-tight shadow-md flex items-center gap-1.5 transition-transform hover:scale-105 ${
                    currentPreset.isDark
                      ? "bg-white text-zinc-950 shadow-white/20"
                      : "bg-white text-zinc-900 border border-zinc-200/90 shadow-black/5"
                  }`}
                >
                  <span className="text-primary text-sm font-semibold">🔗</span>
                  <span>tellza.me/u/{activeSpace?.handle || "username"}</span>
                </div>
                <div
                  className={`text-[10px] font-medium tracking-tight ${
                    currentPreset.isDark ? "text-white/85" : "text-zinc-500"
                  }`}
                >
                  Tap to send anonymous message
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
