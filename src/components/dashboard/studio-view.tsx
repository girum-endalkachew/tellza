"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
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
  Send,
  Edit3,
} from "lucide-react";

export type Preset =
  | "sunset_aura"
  | "cyber_chrome"
  | "acid_matrix"
  | "frosted_prism"
  | "infrared_thermal"
  | "editorial_noir"
  | "matcha_tokyo"
  | "clean_milk"
  | "onyx_matte";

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
  canvasBg: string;
  canvasGradient?: string[];
  canvasCardBg: string;
  canvasCardBorder: string;
  canvasText: string;
  canvasSubText: string;
  isDark: boolean;
}

export const PRESET_STYLES: Record<Preset, PresetConfig> = {
  sunset_aura: {
    name: "Sunset Aura",
    category: "Vibrant",
    bgClass: "bg-gradient-to-br from-[#2e1065] via-[#0f172a] to-[#431407]",
    cardBg: "bg-[#1e1338]/90 backdrop-blur-xl border-[#f43f5e]/40 shadow-2xl",
    textColor: "text-[#fff1f2]",
    subColor: "text-[#fda4af]",
    accentColor: "#fb7185",
    canvasBg: "#0f172a",
    canvasGradient: ["#2e1065", "#0f172a", "#431407"],
    canvasCardBg: "#1e1338",
    canvasCardBorder: "#f43f5e",
    canvasText: "#fff1f2",
    canvasSubText: "#fda4af",
    isDark: true,
  },
  cyber_chrome: {
    name: "Cyber Chrome",
    category: "Futurism",
    bgClass: "bg-gradient-to-br from-[#181924] via-[#0c0d12] to-[#1f2130]",
    cardBg: "bg-[#181a22]/90 backdrop-blur-xl border-[#38bdf8]/40 shadow-2xl",
    textColor: "text-[#f8fafc]",
    subColor: "text-[#94a3b8]",
    accentColor: "#38bdf8",
    canvasBg: "#0c0d12",
    canvasGradient: ["#181924", "#0c0d12", "#1f2130"],
    canvasCardBg: "#181a22",
    canvasCardBorder: "#38bdf8",
    canvasText: "#f8fafc",
    canvasSubText: "#94a3b8",
    isDark: true,
  },
  acid_matrix: {
    name: "Acid Matrix",
    category: "Cyberpunk",
    bgClass: "bg-[#09090b]",
    cardBg: "bg-[#121216] border-[#a3e635]/60 shadow-[0_0_35px_rgba(163,230,53,0.18)]",
    textColor: "text-white",
    subColor: "text-[#d4d4d8]",
    accentColor: "#a3e635",
    canvasBg: "#09090b",
    canvasGradient: ["#000000", "#09090b", "#141419"],
    canvasCardBg: "#121216",
    canvasCardBorder: "#a3e635",
    canvasText: "#ffffff",
    canvasSubText: "#d4d4d8",
    isDark: true,
  },
  frosted_prism: {
    name: "Frosted Prism",
    category: "Glass",
    bgClass: "bg-gradient-to-br from-[#042f2e] via-[#0a0e17] to-[#1e1b4b]",
    cardBg: "bg-white/[0.08] backdrop-blur-2xl border-white/30 shadow-2xl",
    textColor: "text-white",
    subColor: "text-slate-300",
    accentColor: "#38bdf8",
    canvasBg: "#0a0e17",
    canvasGradient: ["#042f2e", "#0a0e17", "#1e1b4b"],
    canvasCardBg: "#111827",
    canvasCardBorder: "#38bdf8",
    canvasText: "#ffffff",
    canvasSubText: "#cbd5e1",
    isDark: true,
  },
  infrared_thermal: {
    name: "Infrared Thermal",
    category: "Heatmap",
    bgClass: "bg-gradient-to-br from-[#3b0764] via-[#831843] to-[#7c2d12]",
    cardBg: "bg-[#1f0c29]/90 backdrop-blur-xl border-[#e11d48]/50 shadow-2xl",
    textColor: "text-white",
    subColor: "text-[#fecdd3]",
    accentColor: "#facc15",
    canvasBg: "#1f0c29",
    canvasGradient: ["#3b0764", "#831843", "#7c2d12"],
    canvasCardBg: "#1f0c29",
    canvasCardBorder: "#e11d48",
    canvasText: "#ffffff",
    canvasSubText: "#fecdd3",
    isDark: true,
  },
  editorial_noir: {
    name: "Editorial Noir",
    category: "Monochrome",
    bgClass: "bg-[#0a0a0a]",
    cardBg: "bg-[#141414] border-[#2e2e2e] shadow-2xl",
    textColor: "text-[#f8f8f8]",
    subColor: "text-[#a3a3a3]",
    accentColor: "#ffffff",
    canvasBg: "#0a0a0a",
    canvasGradient: ["#0a0a0a", "#141414", "#000000"],
    canvasCardBg: "#141414",
    canvasCardBorder: "#3f3f46",
    canvasText: "#f8f8f8",
    canvasSubText: "#a1a1aa",
    isDark: true,
  },
  matcha_tokyo: {
    name: "Matcha Tokyo",
    category: "Aesthetic",
    bgClass: "bg-gradient-to-br from-[#2b3a2e] via-[#1e2820] to-[#384d3c]",
    cardBg: "bg-[#354839]/90 backdrop-blur-xl border-[#4d6652] shadow-2xl",
    textColor: "text-[#fbfbf7]",
    subColor: "text-[#cbd5ca]",
    accentColor: "#e2d9c8",
    canvasBg: "#2b3a2e",
    canvasGradient: ["#2b3a2e", "#1e2820", "#384d3c"],
    canvasCardBg: "#354839",
    canvasCardBorder: "#4d6652",
    canvasText: "#fbfbf7",
    canvasSubText: "#cbd5ca",
    isDark: true,
  },
  clean_milk: {
    name: "Clean Milk",
    category: "Minimal",
    bgClass: "bg-[#f4f4f5]",
    cardBg: "bg-white border-zinc-200 shadow-xl",
    textColor: "text-zinc-900",
    subColor: "text-zinc-500",
    accentColor: "#18181b",
    canvasBg: "#f4f4f5",
    canvasCardBg: "#ffffff",
    canvasCardBorder: "#e4e4e7",
    canvasText: "#18181b",
    canvasSubText: "#71717a",
    isDark: false,
  },
  onyx_matte: {
    name: "Onyx Matte",
    category: "Minimal",
    bgClass: "bg-[#09090b]",
    cardBg: "bg-[#141416] border-zinc-800 shadow-2xl",
    textColor: "text-white",
    subColor: "text-zinc-400",
    accentColor: "#ffffff",
    canvasBg: "#09090b",
    canvasCardBg: "#141416",
    canvasCardBorder: "#27272a",
    canvasText: "#ffffff",
    canvasSubText: "#a1a1aa",
    isDark: true,
  },
};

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

  const [preset, setPreset] = useState<Preset>("sunset_aura");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("story");
  const [fontStyle, setFontStyle] = useState<FontStyle>("sans");
  const [frameShape, setFrameShape] = useState<FrameShape>("rounded");

  const [headline, setHeadline] = useState(
    initialHeadline || "Send me anonymous confessions"
  );
  const [bodyText, setBodyText] = useState(
    initialBody || "Drop your honest, unfiltered thoughts. No account needed and zero identity tracked."
  );

  const [isExporting, setIsExporting] = useState(false);
  const [exportedSuccess, setExportedSuccess] = useState(false);
  const [copiedImageSuccess, setCopiedImageSuccess] = useState(false);
  const [copiedLinkSuccess, setCopiedLinkSuccess] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      setCanShare(true);
    }
  }, []);

  useEffect(() => {
    if (initialHeadline) setHeadline(initialHeadline);
    if (initialBody) setBodyText(initialBody);
  }, [initialHeadline, initialBody]);

  const currentPreset = PRESET_STYLES[preset];
  const activeAccent = currentPreset.accentColor;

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
        return "rounded-none border-2 border-foreground shadow-[6px_6px_0px_0px_rgba(0,0,0,0.9)]";
      case "polaroid":
        return "rounded-xl pb-8 shadow-xl border border-border";
      default:
        return "rounded-2xl";
    }
  };

  // HIGH-RESOLUTION CANVAS EXPORT (1080p)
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

    // 1. Draw Background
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
    const cardY = (height - cardHeight) / 2 - 40;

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
      ctx.shadowColor = "rgba(0, 0, 0, 0.24)";
      ctx.shadowBlur = 50;
      ctx.shadowOffsetY = 24;

      ctx.fillStyle = currentPreset.canvasCardBg;
      ctx.beginPath();
      const radius = frameShape === "squircle" ? 64 : 40;
      ctx.roundRect(cardX, cardY, cardWidth, cardHeight, radius);
      ctx.fill();

      // Border outline
      ctx.strokeStyle = currentPreset.canvasCardBorder;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();

    // Inner Content Drawing
    const innerX = cardX + 70;

    // Card Header: Tellza Mascot Logo + Brand Name "tellza"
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

    let curY = headerY + (aspectRatio === "landscape" ? 75 : 95);

    // Headline Text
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
    ctx.strokeStyle = currentPreset.isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.08)";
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

    // Story Sticker Link Pill (Clean Footer)
    const stickerWidth = Math.min(cardWidth - 40, 580);
    const stickerHeight = 88;
    const stickerX = (width - stickerWidth) / 2;
    const stickerY = height - (aspectRatio === "landscape" ? 115 : 155);

    ctx.save();
    ctx.shadowColor = currentPreset.isDark ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.14)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(stickerX, stickerY, stickerWidth, stickerHeight, 44);
    ctx.fill();

    if (!currentPreset.isDark) {
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();

    ctx.font = `bold 28px ${getFontFamily()}`;
    ctx.fillStyle = "#09090b";
    ctx.textAlign = "center";
    const handleText = activeSpace?.handle ? `tellza.me/u/${activeSpace.handle}` : "tellza.me";
    ctx.fillText(`🔗  ${handleText}`, width / 2, stickerY + 54);

    ctx.font = `600 20px ${getFontFamily()}`;
    ctx.fillStyle = currentPreset.isDark ? "rgba(255, 255, 255, 0.85)" : "rgba(15, 23, 42, 0.65)";
    ctx.fillText("Tap link sticker to send anonymous message", width / 2, stickerY + 120);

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

  const handleNativeShare = async () => {
    try {
      const canvas = renderToCanvas();
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], `tellza-story-${Date.now()}.png`, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Tellza Anonymous Q&A",
            text: `Ask me anything anonymously: ${
              activeSpace ? `tellza.me/u/${activeSpace.handle}` : "tellza.me"
            }`,
          });
        } else {
          handleExportPNG();
        }
      });
    } catch (err) {
      console.error("Native share error:", err);
      handleExportPNG();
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
      {/* Top Header & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Social Card Studio</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Tellza Studio</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Export aesthetic cards and stories for Instagram, TikTok, and X.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyLink}
            className="rounded-xl text-xs gap-1.5 h-9 cursor-pointer"
          >
            {copiedLinkSuccess ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span>{copiedLinkSuccess ? "Link Copied" : "Copy Link"}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyImage}
            className="rounded-xl text-xs gap-1.5 h-9 cursor-pointer"
          >
            {copiedImageSuccess ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedImageSuccess ? "Image Copied!" : "Copy Image"}</span>
          </Button>

          {canShare && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleNativeShare}
              className="rounded-xl text-xs gap-1.5 h-9 cursor-pointer border-primary/30 text-primary hover:bg-primary/10"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Share to Story</span>
            </Button>
          )}

          <Button
            onClick={handleExportPNG}
            disabled={isExporting}
            className="rounded-xl px-4 h-9 font-semibold text-xs gap-1.5 shadow-sm cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90"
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
        {/* Left Clean Controls Column (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. New Visual Themes (7 Trending Aesthetics + Clean/Onyx) */}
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
                  "sunset_aura",
                  "cyber_chrome",
                  "acid_matrix",
                  "frosted_prism",
                  "infrared_thermal",
                  "editorial_noir",
                  "matcha_tokyo",
                  "clean_milk",
                  "onyx_matte",
                ] as const
              ).map((p) => {
                const cfg = PRESET_STYLES[p];
                const isSel = preset === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreset(p)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSel
                        ? "border-primary bg-primary/10 shadow-xs ring-2 ring-primary/25"
                        : "border-border/60 bg-card/60 hover:bg-secondary/40"
                    }`}
                  >
                    <div className="text-xs font-bold text-foreground leading-tight">{cfg.name}</div>
                    <div className="text-[10px] text-muted-foreground capitalize mt-0.5">
                      {cfg.category}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Canvas Format / Ratio */}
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

          {/* 3. Card Curvature & Typography */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-primary" />
                <span>Card Style</span>
              </label>
              <select
                value={frameShape}
                onChange={(e) => setFrameShape(e.target.value as FrameShape)}
                className="w-full px-3 py-2 rounded-xl bg-card border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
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
                className="w-full px-3 py-2 rounded-xl bg-card border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="sans">Modern Sans</option>
                <option value="serif">Editorial Serif</option>
                <option value="mono">Clean Mono</option>
              </select>
            </div>
          </div>

          {/* 4. Minimal Clean Text Inputs (No clutter, no fillers, no tags) */}
          <div className="space-y-3.5 p-4 rounded-2xl bg-card/70 border border-border/70 shadow-xs">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Edit3 className="w-3.5 h-3.5 text-primary" />
              <span>Card Content</span>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-muted-foreground">Title / Question</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                maxLength={120}
                placeholder="Type your question or prompt..."
                className="w-full px-3 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-muted-foreground">Description / Answer</label>
              <textarea
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                rows={3}
                maxLength={240}
                placeholder="Type your description or message..."
                className="w-full px-3 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary resize-none"
              />
            </div>
          </div>
        </div>

        {/* Right Live Preview Column (7 cols) */}
        <div className="lg:col-span-7 flex flex-col items-center lg:sticky lg:top-6">
          <div className="w-full flex items-center justify-between mb-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5 font-medium">
              <Eye className="w-3.5 h-3.5 text-primary" />
              <span>Live Card Preview</span>
            </span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-secondary border border-border/40">
              {aspectRatio === "story"
                ? "1080 × 1920 (9:16)"
                : aspectRatio === "square"
                ? "1080 × 1080 (1:1)"
                : "1920 × 1080 (16:9)"}
            </span>
          </div>

          {/* Interactive Card Canvas Preview Container */}
          <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className={`w-full transition-colors duration-300 flex flex-col justify-between shadow-2xl p-6 sm:p-8 cursor-default select-none ${
              currentPreset.bgClass
            } ${
              aspectRatio === "story"
                ? "max-w-[340px] sm:max-w-[390px] aspect-[9/16] rounded-3xl"
                : aspectRatio === "square"
                ? "max-w-[400px] aspect-square rounded-3xl"
                : "max-w-[520px] aspect-[16/9] rounded-2xl"
            }`}
            style={{
              fontFamily: getFontFamily(),
            }}
          >
            {/* Inner Styled Card */}
            <motion.div
              layout
              className={`p-6 transition-all duration-200 border my-auto ${
                currentPreset.cardBg
              } ${getFrameRadius()}`}
            >
              {/* Card Header: Mascot Logo + Brand Name */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 relative shrink-0">
                    <img
                      src="/logo.png"
                      alt="Tellza"
                      className={`w-full h-full object-contain ${
                        currentPreset.isDark ? "invert" : ""
                      }`}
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
              </div>

              {/* Headline */}
              <h3
                className={`text-base sm:text-lg font-extrabold leading-snug tracking-tight ${currentPreset.textColor}`}
              >
                {headline || "Prompt Title"}
              </h3>

              {/* Divider */}
              <div className="h-px bg-border/30 my-3" />

              {/* Body */}
              <p className={`text-xs sm:text-sm leading-relaxed ${currentPreset.subColor}`}>
                {bodyText || "Your card description here..."}
              </p>
            </motion.div>

            {/* Clean Story Sticker Link Pill (Footer) */}
            <div className="mt-auto pt-3 flex flex-col items-center gap-1 select-none">
              <button
                type="button"
                onClick={handleCopyLink}
                title="Click to copy your link"
                className={`px-4 py-2 rounded-full text-xs font-bold tracking-tight shadow-md flex items-center gap-1.5 transition-transform hover:scale-105 active:scale-95 cursor-pointer ${
                  currentPreset.isDark
                    ? "bg-white text-zinc-950 shadow-white/20"
                    : "bg-white text-zinc-900 border border-zinc-200/90 shadow-black/5"
                }`}
              >
                <span className="text-primary text-sm font-semibold">🔗</span>
                <span>
                  {copiedLinkSuccess ? "Link Copied!" : `tellza.me/u/${activeSpace?.handle || "username"}`}
                </span>
              </button>
              <div
                className={`text-[10px] font-medium tracking-tight ${
                  currentPreset.isDark ? "text-white/85" : "text-zinc-500"
                }`}
              >
                {copiedLinkSuccess ? "Ready to share with friends!" : "Tap link sticker to send anonymous message"}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
