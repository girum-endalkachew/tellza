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
  Radio,
  ExternalLink,
  Sparkles,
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
    canvasText: "#fafafa",
    canvasSubText: "#a1a1aa",
  },
  midnight: {
    name: "Midnight Indigo",
    bgClass: "bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#020617]",
    cardBg: "bg-slate-900/90 border-indigo-500/20 shadow-2xl backdrop-blur-xl",
    textColor: "text-slate-100",
    subColor: "text-slate-400",
    accentColor: "#818cf8",
    badgeBg: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
    canvasBg: "#0f172a",
    canvasCardBg: "#1e1b4b",
    canvasText: "#f8fafc",
    canvasSubText: "#94a3b8",
  },
  aurora: {
    name: "Aurora Sunset",
    bgClass: "bg-gradient-to-tr from-[#ffe4e6] via-[#f1f5f9] to-[#e0f2fe]",
    cardBg: "bg-white/90 border-pink-300/30 shadow-xl backdrop-blur-xl",
    textColor: "text-zinc-900",
    subColor: "text-zinc-600",
    accentColor: "#f43f5e",
    badgeBg: "bg-pink-500/10 text-pink-600 border-pink-500/20",
    canvasBg: "#ffe4e6",
    canvasCardBg: "#ffffff",
    canvasText: "#18181b",
    canvasSubText: "#52525b",
  },
};

interface StudioViewProps {
  initialHeadline?: string;
  initialBody?: string;
}

export function StudioView({ initialHeadline, initialBody }: StudioViewProps) {
  const { activeSpace } = useVault();

  const [preset, setPreset] = useState<Preset>("clean");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("story");
  const [cardType, setCardType] = useState<CardType>("drop");

  const [headline, setHeadline] = useState(initialHeadline || "Ask Me Anything");
  const [bodyText, setBodyText] = useState(
    initialBody || "Send your unfiltered, anonymous thoughts. Zero sender identity recorded."
  );
  const [showWatermark, setShowWatermark] = useState(true);

  const [isExporting, setIsExporting] = useState(false);
  const [exportedSuccess, setExportedSuccess] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
  const currentPreset = PRESET_STYLES[preset];

  useEffect(() => {
    if (initialHeadline) setHeadline(initialHeadline);
    if (initialBody) setBodyText(initialBody);
  }, [initialHeadline, initialBody]);

  const handleExportPNG = async () => {
    try {
      setIsExporting(true);

      const width = 1080;
      const height = aspectRatio === "story" ? 1920 : 1080;

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context not available");

      ctx.fillStyle = currentPreset.canvasBg;
      ctx.fillRect(0, 0, width, height);

      const cardWidth = 880;
      const cardHeight = aspectRatio === "story" ? 1100 : 700;
      const cardX = (width - cardWidth) / 2;
      const cardY = (height - cardHeight) / 2;

      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.15)";
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 20;

      ctx.fillStyle = currentPreset.canvasCardBg;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardWidth, cardHeight, 48);
      ctx.fill();
      ctx.restore();

      const innerX = cardX + 70;
      let curY = cardY + 100;

      ctx.font = "bold 26px sans-serif";
      ctx.fillStyle = currentPreset.accentColor;
      ctx.fillText(cardType.toUpperCase() + " · TELLZA DROP", innerX, curY);

      curY += 70;

      ctx.font = "bold 56px sans-serif";
      ctx.fillStyle = currentPreset.canvasText;
      const words = headline.split(" ");
      let line = "";
      for (const word of words) {
        const testLine = line + word + " ";
        const metrics = ctx.measureText(testLine);
        if (metrics.width > cardWidth - 140 && line !== "") {
          ctx.fillText(line, innerX, curY);
          line = word + " ";
          curY += 68;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, innerX, curY);

      curY += 70;

      ctx.strokeStyle = preset === "bold" ? "#27272a" : "#e4e4e7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(innerX, curY);
      ctx.lineTo(cardX + cardWidth - 70, curY);
      ctx.stroke();

      curY += 70;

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

      if (showWatermark) {
        const footerY = height - 100;
        ctx.font = "bold 34px sans-serif";
        ctx.fillStyle = preset === "bold" || preset === "midnight" ? "#ffffff" : "#09090b";
        ctx.textAlign = "center";
        const handleText = activeSpace ? `tellza.me/u/${activeSpace.handle}` : "tellza.me";
        ctx.fillText(`tellza · ${handleText}`, width / 2, footerY);
      }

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
        setTimeout(() => setExportedSuccess(false), 3000);
      });
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl w-full mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-primary uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Social Share Engine</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Tellza Studio</h1>
          <p className="text-xs text-muted-foreground">
            Generate high-res 1080p social cards for Instagram Stories, Snapchat, and Twitter.
          </p>
        </div>

        <Button
          onClick={handleExportPNG}
          disabled={isExporting}
          className="rounded-full px-5 h-9 font-semibold text-xs gap-1.5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 shadow-sm cursor-pointer self-start sm:self-auto"
        >
          {exportedSuccess ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-emerald-500">Downloaded PNG!</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? "Rendering..." : "Download 1080p Card"}</span>
            </>
          )}
        </Button>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Controls Column (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Preset Styles */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-primary" />
              <span>Theme Preset</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["clean", "bold", "midnight", "aurora"] as const).map((p) => {
                const cfg = PRESET_STYLES[p];
                const isSel = preset === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreset(p)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSel
                        ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary/30"
                        : "border-border/60 bg-card/60 hover:bg-secondary/40"
                    }`}
                  >
                    <div className="text-xs font-bold text-foreground">{cfg.name}</div>
                    <div className="text-[10px] text-muted-foreground capitalize mt-0.5">
                      {p} aesthetic
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Aspect Ratio */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-primary" />
              <span>Aspect Ratio</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAspectRatio("story")}
                className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                  aspectRatio === "story"
                    ? "border-primary bg-primary/10 font-semibold"
                    : "border-border/60 bg-card/60 hover:bg-secondary/40"
                }`}
              >
                <Smartphone className="w-4 h-4 text-primary" />
                <div className="text-left">
                  <div className="text-xs text-foreground">Story (9:16)</div>
                  <div className="text-[10px] text-muted-foreground">IG, Snapchat, TikTok</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAspectRatio("square")}
                className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                  aspectRatio === "square"
                    ? "border-primary bg-primary/10 font-semibold"
                    : "border-border/60 bg-card/60 hover:bg-secondary/40"
                }`}
              >
                <Square className="w-4 h-4 text-primary" />
                <div className="text-left">
                  <div className="text-xs text-foreground">Square (1:1)</div>
                  <div className="text-[10px] text-muted-foreground">Twitter / X, Feed</div>
                </div>
              </button>
            </div>
          </div>

          {/* Text Content */}
          <div className="space-y-3 p-4 rounded-2xl bg-card/60 border border-border/60 backdrop-blur-xs">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-primary" />
                <span>Headline / Prompt</span>
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                maxLength={90}
                className="w-full px-3.5 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Body / Details</label>
              <textarea
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                rows={4}
                maxLength={280}
                className="w-full px-3.5 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-ring resize-none"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-muted-foreground">Show Tellza Watermark</span>
              <input
                type="checkbox"
                checked={showWatermark}
                onChange={(e) => setShowWatermark(e.target.checked)}
                className="w-4 h-4 rounded text-primary focus:ring-ring cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Live Preview Column (7 cols) */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-primary" />
              <span>Interactive Live Preview</span>
            </span>
            <span className="font-mono text-[10px]">
              {aspectRatio === "story" ? "1080 × 1920 (9:16)" : "1080 × 1080 (1:1)"}
            </span>
          </div>

          {/* Device Frame */}
          <div
            className={`w-full max-w-[340px] sm:max-w-[380px] rounded-3xl p-4 sm:p-6 transition-all duration-300 flex flex-col justify-between shadow-2xl border border-black/10 dark:border-white/10 ${
              currentPreset.bgClass
            } ${aspectRatio === "story" ? "aspect-[9/16]" : "aspect-square"}`}
          >
            {/* Top Badge */}
            <div className="flex items-center justify-between">
              <span
                className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase border ${currentPreset.badgeBg}`}
              >
                {cardType} drop
              </span>
              <Radio className="w-3.5 h-3.5 text-primary animate-pulse" />
            </div>

            {/* Inner Frosted Card */}
            <div className={`p-5 sm:p-6 rounded-2xl border my-auto ${currentPreset.cardBg}`}>
              <h3 className={`text-base sm:text-lg font-extrabold leading-snug ${currentPreset.textColor}`}>
                {headline || "Prompt Title"}
              </h3>
              <div className="h-px bg-border/40 my-3" />
              <p className={`text-xs sm:text-sm leading-relaxed ${currentPreset.subColor}`}>
                {bodyText || "Your card body description here..."}
              </p>
            </div>

            {/* Footer Watermark */}
            {showWatermark && (
              <div className="text-center font-mono text-[11px] font-bold text-foreground/80 tracking-tight">
                tellza · tellza.me/u/{activeSpace?.handle || "username"}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
