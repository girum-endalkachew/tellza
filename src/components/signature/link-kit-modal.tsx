"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Copy,
  Check,
  Share2,
  X,
  Download,
  QrCode,
  Sparkles,
  Link2,
  ExternalLink,
  Flame,
  MessageCircle,
  Lock,
  ArrowUpRight,
  Palette,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TellzaLogo } from "@/components/tellza-logo";

interface LinkKitModalProps {
  handle: string;
  displayName: string;
  isOpen: boolean;
  onClose: () => void;
}

type StoryTheme = "aurora" | "midnight" | "sunset" | "pastel" | "onyx";

interface ThemeConfig {
  name: string;
  bgClass: string;
  cardBg: string;
  textColor: string;
  subColor: string;
  accentColor: string;
  linkPillBg: string;
  linkPillText: string;
  canvasBg: string[];
  canvasCardBg: string;
  canvasCardBorder: string;
  canvasText: string;
  canvasSubText: string;
  canvasPillBg: string;
  canvasPillText: string;
  isDark: boolean;
}

const STORY_THEMES: Record<StoryTheme, ThemeConfig> = {
  aurora: {
    name: "Aurora Glow",
    bgClass: "bg-gradient-to-tr from-[#ffe4e6] via-[#f1f5f9] to-[#dbeafe]",
    cardBg: "bg-white/95 border-pink-200/60 shadow-2xl",
    textColor: "text-zinc-950",
    subColor: "text-zinc-600",
    accentColor: "#f43f5e",
    linkPillBg: "bg-pink-500/10 border-pink-500/25",
    linkPillText: "text-pink-600",
    canvasBg: ["#ffe4e6", "#f1f5f9", "#dbeafe"],
    canvasCardBg: "#ffffff",
    canvasCardBorder: "#fbcfe8",
    canvasText: "#09090b",
    canvasSubText: "#52525b",
    canvasPillBg: "#fff1f2",
    canvasPillText: "#e11d48",
    isDark: false,
  },
  midnight: {
    name: "Midnight Indigo",
    bgClass: "bg-gradient-to-br from-[#090d16] via-[#1e1b4b] to-[#020617]",
    cardBg: "bg-slate-900/95 border-indigo-500/30 shadow-2xl",
    textColor: "text-white",
    subColor: "text-slate-400",
    accentColor: "#818cf8",
    linkPillBg: "bg-indigo-500/20 border-indigo-500/30",
    linkPillText: "text-indigo-300",
    canvasBg: ["#090d16", "#1e1b4b", "#020617"],
    canvasCardBg: "#0f172a",
    canvasCardBorder: "#3730a3",
    canvasText: "#ffffff",
    canvasSubText: "#94a3b8",
    canvasPillBg: "#1e1b4b",
    canvasPillText: "#a5b4fc",
    isDark: true,
  },
  sunset: {
    name: "Peach Horizon",
    bgClass: "bg-gradient-to-tr from-[#ffedd5] via-[#fef08a] to-[#fed7aa]",
    cardBg: "bg-white/95 border-orange-200/60 shadow-2xl",
    textColor: "text-zinc-950",
    subColor: "text-zinc-600",
    accentColor: "#ea580c",
    linkPillBg: "bg-orange-500/10 border-orange-500/25",
    linkPillText: "text-orange-600",
    canvasBg: ["#ffedd5", "#fef08a", "#fed7aa"],
    canvasCardBg: "#ffffff",
    canvasCardBorder: "#fed7aa",
    canvasText: "#09090b",
    canvasSubText: "#52525b",
    canvasPillBg: "#fff7ed",
    canvasPillText: "#c2410c",
    isDark: false,
  },
  pastel: {
    name: "Bubblegum Pop",
    bgClass: "bg-gradient-to-tr from-[#fdf4ff] via-[#fae8ff] to-[#f5d0fe]",
    cardBg: "bg-white border-2 border-zinc-950 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]",
    textColor: "text-zinc-950",
    subColor: "text-zinc-700",
    accentColor: "#ec4899",
    linkPillBg: "bg-fuchsia-500/15 border-2 border-zinc-950",
    linkPillText: "text-zinc-950 font-bold",
    canvasBg: ["#fdf4ff", "#fae8ff", "#f5d0fe"],
    canvasCardBg: "#ffffff",
    canvasCardBorder: "#09090b",
    canvasText: "#09090b",
    canvasSubText: "#3f3f46",
    canvasPillBg: "#fdf4ff",
    canvasPillText: "#09090b",
    isDark: false,
  },
  onyx: {
    name: "Stealth Dark",
    bgClass: "bg-[#09090b]",
    cardBg: "bg-zinc-900/95 border-zinc-800 shadow-2xl",
    textColor: "text-white",
    subColor: "text-zinc-400",
    accentColor: "#38bdf8",
    linkPillBg: "bg-sky-500/15 border-sky-500/30",
    linkPillText: "text-sky-400",
    canvasBg: ["#09090b", "#18181b", "#09090b"],
    canvasCardBg: "#18181b",
    canvasCardBorder: "#27272a",
    canvasText: "#ffffff",
    canvasSubText: "#a1a1aa",
    canvasPillBg: "#0c4a6e",
    canvasPillText: "#7dd3fc",
    isDark: true,
  },
};

const PROMPT_PRESETS = [
  "send me anonymous messages",
  "be completely honest with me",
  "drop your hottest take about me",
  "what is one thing you never told me?",
  "ask me anything (100% unknown)",
];

export function LinkKitModal({ handle, displayName, isOpen, onClose }: LinkKitModalProps) {
  const [copied, setCopied] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState<"link" | "qr" | "story">("story");
  const [selectedTheme, setSelectedTheme] = useState<StoryTheme>("aurora");
  const [selectedPrompt, setSelectedPrompt] = useState(PROMPT_PRESETS[0]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "https://tellza.vercel.app";
  const publicUrl = `${origin}/u/${handle}`;
  const shortUrl = `tellza.me/u/${handle}`;
  const currentTheme = STORY_THEMES[selectedTheme];

  const handleCopy = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Send ${displayName} an anonymous message on Tellza`,
          text: `Say it. Stay unknown. Send me an honest, anonymous message:`,
          url: publicUrl,
        });
      } catch {
        // User cancelled share
      }
    } else {
      handleCopy();
    }
  };

  // High-Resolution 1080x1920 Story Canvas Generator
  const renderStoryCanvas = (): HTMLCanvasElement => {
    const width = 1080;
    const height = 1920;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");

    // Draw Background Gradient
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, currentTheme.canvasBg[0]);
    grad.addColorStop(0.5, currentTheme.canvasBg[1]);
    grad.addColorStop(1, currentTheme.canvasBg[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Card Dimensions
    const cardWidth = 880;
    const cardHeight = 1120;
    const cardX = (width - cardWidth) / 2;
    const cardY = (height - cardHeight) / 2 - 30;

    // Draw Card Background & Shadow
    ctx.save();
    if (selectedTheme === "pastel") {
      ctx.fillStyle = "#000000";
      ctx.fillRect(cardX + 20, cardY + 20, cardWidth, cardHeight);
      ctx.fillStyle = currentTheme.canvasCardBg;
      ctx.fillRect(cardX, cardY, cardWidth, cardHeight);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 6;
      ctx.strokeRect(cardX, cardY, cardWidth, cardHeight);
    } else {
      ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
      ctx.shadowBlur = 60;
      ctx.shadowOffsetY = 30;
      ctx.fillStyle = currentTheme.canvasCardBg;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardWidth, cardHeight, 52);
      ctx.fill();

      // Border outline
      ctx.strokeStyle = currentTheme.canvasCardBorder;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();

    // Inner Content Drawing
    const centerX = width / 2;
    let curY = cardY + 110;

    // 1. Tellza Top Header Tag
    ctx.font = "bold 26px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = currentTheme.accentColor;
    ctx.textAlign = "center";
    ctx.fillText("TELLZA · ANONYMOUS INBOX", centerX, curY);

    curY += 60;

    // 2. User Avatar Badge / Handle
    ctx.font = "600 32px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = currentTheme.canvasSubText;
    ctx.fillText(`@${handle}`, centerX, curY);

    curY += 90;

    // 3. Prompt Headline (multi-line wrapping)
    ctx.font = "bold 58px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = currentTheme.canvasText;

    const words = selectedPrompt.split(" ");
    let line = "";
    for (const word of words) {
      const testLine = line + word + " ";
      const metrics = ctx.measureText(testLine);
      if (metrics.width > cardWidth - 140 && line !== "") {
        ctx.fillText(line.trim(), centerX, curY);
        line = word + " ";
        curY += 74;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), centerX, curY);

    curY += 60;

    // 4. Subtitle
    ctx.font = "32px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = currentTheme.canvasSubText;
    ctx.fillText("I won't know who sent it · 100% private", centerX, curY);

    curY += 120;

    // 5. Instagram Story Link Sticker (Floating pill)
    const pillWidth = 640;
    const pillHeight = 110;
    const pillX = (width - pillWidth) / 2;
    const pillY = curY;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.12)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;

    ctx.fillStyle = currentTheme.canvasPillBg;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillWidth, pillHeight, 55);
    ctx.fill();

    if (selectedTheme === "pastel") {
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore();

    // Link Text & Arrow
    ctx.font = "bold 34px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = currentTheme.canvasPillText;
    ctx.textAlign = "center";
    ctx.fillText(`${shortUrl}  ↗`, centerX, pillY + 68);

    // 6. Bottom Story Footer Hint
    ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = currentTheme.isDark ? "#ffffff" : "#09090b";
    ctx.textAlign = "center";
    ctx.fillText("TAP LINK TO SEND ANONYMOUSLY", centerX, height - 100);

    return canvas;
  };

  const handleDownloadStory = async () => {
    try {
      setDownloading(true);
      const canvas = renderStoryCanvas();
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `tellza-story-@${handle}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    } catch (err) {
      console.error("Story render failed:", err);
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyStoryImage = async () => {
    try {
      const canvas = renderStoryCanvas();
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": blob }),
          ]);
          setCopiedImage(true);
          setTimeout(() => setCopiedImage(false), 2500);
        } catch {
          handleDownloadStory();
        }
      });
    } catch (err) {
      console.error("Copy story image failed:", err);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-card border border-border/80 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150 my-8"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/50 pb-3.5">
          <div className="flex items-center gap-2.5">
            <TellzaLogo size={28} />
            <div>
              <span className="font-bold text-sm text-foreground block leading-none">
                Tellza Link Kit
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">
                Share & Viral Cards
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-muted-foreground hover:text-foreground cursor-pointer rounded-xl hover:bg-secondary transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex rounded-xl bg-secondary/60 p-1 text-xs font-medium">
          <button
            onClick={() => setActiveTab("story")}
            className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 ${
              activeTab === "story"
                ? "bg-background text-foreground shadow-xs font-semibold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>Story Card</span>
          </button>
          <button
            onClick={() => setActiveTab("link")}
            className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
              activeTab === "link"
                ? "bg-background text-foreground shadow-xs font-semibold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Share Link
          </button>
          <button
            onClick={() => setActiveTab("qr")}
            className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
              activeTab === "qr"
                ? "bg-background text-foreground shadow-xs font-semibold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            QR Code
          </button>
        </div>

        {/* TAB 1: BEAUTIFUL STORY CARD */}
        {activeTab === "story" && (
          <div className="space-y-4">
            {/* Theme Picker Chips */}
            <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1 scrollbar-none">
              {(Object.keys(STORY_THEMES) as StoryTheme[]).map((themeKey) => {
                const isSelected = selectedTheme === themeKey;
                const th = STORY_THEMES[themeKey];
                return (
                  <button
                    key={themeKey}
                    type="button"
                    onClick={() => setSelectedTheme(themeKey)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 cursor-pointer flex items-center gap-1.5 border ${
                      isSelected
                        ? "border-primary bg-primary/10 text-primary shadow-xs font-semibold"
                        : "border-border/60 bg-secondary/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: th.accentColor }}
                    />
                    <span>{th.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Prompt Carousel */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {PROMPT_PRESETS.map((promptText, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedPrompt(promptText)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedPrompt === promptText
                      ? "border-primary bg-primary/10 text-foreground font-semibold"
                      : "border-border/60 bg-secondary/40 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {promptText}
                </button>
              ))}
            </div>

            {/* AESTHETIC STORY CARD PREVIEW CONTAINER */}
            <div
              className={`w-full rounded-2xl p-5 sm:p-6 transition-all duration-300 flex flex-col justify-between shadow-xl border border-black/10 dark:border-white/10 ${currentTheme.bgClass}`}
            >
              {/* Inner Floating Card */}
              <div
                className={`p-5 rounded-2xl border transition-all duration-200 text-center space-y-4 my-2 ${currentTheme.cardBg}`}
              >
                {/* Brand & Recipient Chip */}
                <div className="flex items-center justify-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center p-0.5">
                    <TellzaLogo size={18} />
                  </div>
                  <span className="text-xs font-mono font-semibold text-muted-foreground">
                    tellza.me/u/<strong className="text-foreground">@{handle}</strong>
                  </span>
                </div>

                {/* Big Viral Prompt Title */}
                <div className="space-y-1.5">
                  <h3
                    className={`text-lg sm:text-xl font-extrabold tracking-tight leading-snug ${currentTheme.textColor}`}
                  >
                    {selectedPrompt}
                  </h3>
                  <p className={`text-[11px] font-medium leading-relaxed ${currentTheme.subColor}`}>
                    I won&apos;t know who sent it · 100% anonymous
                  </p>
                </div>

                {/* Simulated Instagram Story Link Sticker */}
                <div
                  className={`mx-auto max-w-[240px] py-2 px-3.5 rounded-full border flex items-center justify-center gap-2 shadow-sm transition-transform hover:scale-102 cursor-pointer ${currentTheme.linkPillBg}`}
                >
                  <Link2 className={`w-3.5 h-3.5 ${currentTheme.linkPillText}`} />
                  <span
                    className={`text-xs font-bold tracking-tight truncate ${currentTheme.linkPillText}`}
                  >
                    {shortUrl}
                  </span>
                  <ArrowUpRight className={`w-3 h-3 ${currentTheme.linkPillText} shrink-0`} />
                </div>
              </div>

              {/* Bottom Subtle Tagline */}
              <div className="text-center font-mono text-[10px] font-semibold text-foreground/70 uppercase tracking-wider mt-1">
                Tap link to send anonymously
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                onClick={handleDownloadStory}
                disabled={downloading}
                className="h-10 text-xs font-semibold rounded-xl gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{downloading ? "Rendering..." : "Download Story PNG"}</span>
              </Button>

              <Button
                variant="outline"
                onClick={handleCopyStoryImage}
                className="h-10 text-xs font-semibold rounded-xl gap-1.5 border-border/80 text-foreground"
              >
                {copiedImage ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedImage ? "Image Copied!" : "Copy Image"}</span>
              </Button>
            </div>

            {/* Quick Link to Tellza Studio for Pro Features */}
            <div className="flex items-center justify-between text-xs pt-1 px-1">
              <button
                type="button"
                onClick={handleCopy}
                className="text-muted-foreground hover:text-foreground text-[11px] font-medium flex items-center gap-1 cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3 h-3 text-emerald-500" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>{copied ? "Link Copied" : "Copy Link Text"}</span>
              </button>

              <Link
                href="/app/studio"
                onClick={onClose}
                className="text-primary hover:underline text-[11px] font-semibold flex items-center gap-1"
              >
                <Palette className="w-3 h-3" />
                <span>Pro Card Studio</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        )}

        {/* TAB 2: LINK & NATIVE SHARE */}
        {activeTab === "link" && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider block">
                Your Public Link
              </label>
              <div className="flex items-center rounded-xl border border-border bg-input/40 overflow-hidden p-1.5 pl-3">
                <span className="text-xs font-mono text-foreground truncate flex-1 select-all">
                  {publicUrl}
                </span>
                <Button
                  onClick={handleCopy}
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs font-medium rounded-lg ml-2 border-border/80 text-foreground cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500 mr-1" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            <Button
              onClick={handleNativeShare}
              className="w-full h-11 text-xs font-medium rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <Share2 className="w-4 h-4" />
              <span>Share to Socials or Messaging</span>
            </Button>
          </div>
        )}

        {/* TAB 3: QR CODE */}
        {activeTab === "qr" && (
          <div className="space-y-4 text-center py-2">
            <div className="w-48 h-48 mx-auto bg-white p-4 rounded-2xl border border-border flex flex-col items-center justify-center shadow-md">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=360x360&data=${encodeURIComponent(
                  publicUrl
                )}&color=060812&bgcolor=FFFFFF`}
                alt="Scan Tellza Link"
                className="w-full h-full object-contain"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Scan to send an anonymous message to <strong className="text-foreground">@{handle}</strong>
            </p>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  const res = await fetch(
                    `https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(
                      publicUrl
                    )}&color=060812&bgcolor=FFFFFF`
                  );
                  const blob = await res.blob();
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `tellza-qr-${handle}.png`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                } catch {}
              }}
              className="rounded-xl h-9 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download QR PNG</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
