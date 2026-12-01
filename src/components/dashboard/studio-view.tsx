"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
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
  Image as ImageIcon,
  Upload,
  X,
  SlidersHorizontal,
  Sun,
  Moon,
  RotateCcw,
} from "lucide-react";

export type Preset =
  | "sceneline_sage"
  | "sceneline_terracotta"
  | "sceneline_twilight"
  | "sceneline_espresso"
  | "sceneline_ocean"
  | "sceneline_sand"
  | "clean"
  | "bold"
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
  sceneline_sage: {
    name: "Sage Satin",
    category: "Refined",
    bgClass: "bg-[#254636]",
    cardBg: "bg-[#2d5542] border-[#396b53] shadow-2xl",
    textColor: "text-[#10241a]",
    subColor: "text-[#4b8268]",
    accentColor: "#1a3628",
    badgeBg: "bg-[#10241a]/15 text-[#10241a] border-[#10241a]/20",
    canvasBg: "#254636",
    canvasCardBg: "#2d5542",
    canvasCardBorder: "#396b53",
    canvasText: "#10241a",
    canvasSubText: "#4b8268",
    isDark: true,
  },
  sceneline_terracotta: {
    name: "Copper Amber",
    category: "Refined",
    bgClass: "bg-[#ab5321]",
    cardBg: "bg-[#c6652c] border-[#dc7739] shadow-2xl",
    textColor: "text-[#2e1204]",
    subColor: "text-[#ffc5a1]",
    accentColor: "#3a1705",
    badgeBg: "bg-[#2e1204]/15 text-[#2e1204] border-[#2e1204]/20",
    canvasBg: "#ab5321",
    canvasCardBg: "#c6652c",
    canvasCardBorder: "#dc7739",
    canvasText: "#2e1204",
    canvasSubText: "#632709",
    isDark: true,
  },
  sceneline_twilight: {
    name: "Twilight Slate",
    category: "Refined",
    bgClass: "bg-[#3e3b52]",
    cardBg: "bg-[#4a4662] border-[#595576] shadow-2xl",
    textColor: "text-[#14121d]",
    subColor: "text-[#a4a0c0]",
    accentColor: "#1d1a29",
    badgeBg: "bg-[#14121d]/15 text-[#14121d] border-[#14121d]/20",
    canvasBg: "#3e3b52",
    canvasCardBg: "#4a4662",
    canvasCardBorder: "#595576",
    canvasText: "#14121d",
    canvasSubText: "#2a273b",
    isDark: true,
  },
  sceneline_espresso: {
    name: "Espresso Mocha",
    category: "Refined",
    bgClass: "bg-[#2b1f1a]",
    cardBg: "bg-[#382a24] border-[#4a3931] shadow-2xl",
    textColor: "text-[#140b07]",
    subColor: "text-[#c2a99d]",
    accentColor: "#1a0f0a",
    badgeBg: "bg-[#140b07]/20 text-[#140b07] border-[#140b07]/30",
    canvasBg: "#2b1f1a",
    canvasCardBg: "#382a24",
    canvasCardBorder: "#4a3931",
    canvasText: "#140b07",
    canvasSubText: "#523f36",
    isDark: true,
  },
  sceneline_ocean: {
    name: "Deep Teal",
    category: "Refined",
    bgClass: "bg-[#173038]",
    cardBg: "bg-[#1f3f4a] border-[#2b5463] shadow-2xl",
    textColor: "text-[#08181d]",
    subColor: "text-[#87b3c2]",
    accentColor: "#0d222a",
    badgeBg: "bg-[#08181d]/15 text-[#08181d] border-[#08181d]/25",
    canvasBg: "#173038",
    canvasCardBg: "#1f3f4a",
    canvasCardBorder: "#2b5463",
    canvasText: "#08181d",
    canvasSubText: "#355b69",
    isDark: true,
  },
  sceneline_sand: {
    name: "Dune Ochre",
    category: "Refined",
    bgClass: "bg-[#91714b]",
    cardBg: "bg-[#a68257] border-[#bfa075] shadow-2xl",
    textColor: "text-[#281b0a]",
    subColor: "text-[#fae5ca]",
    accentColor: "#33220c",
    badgeBg: "bg-[#281b0a]/15 text-[#281b0a] border-[#281b0a]/20",
    canvasBg: "#91714b",
    canvasCardBg: "#a68257",
    canvasCardBorder: "#bfa075",
    canvasText: "#281b0a",
    canvasSubText: "#4d3a22",
    isDark: true,
  },
  clean: {
    name: "Clean Milk",
    category: "Minimal",
    bgClass: "bg-[#f4f4f5]",
    cardBg: "bg-white border-zinc-200 shadow-xl",
    textColor: "text-zinc-900",
    subColor: "text-zinc-500",
    accentColor: "#18181b",
    badgeBg: "bg-zinc-100 text-zinc-800 border-zinc-200",
    canvasBg: "#f4f4f5",
    canvasCardBg: "#ffffff",
    canvasCardBorder: "#e4e4e7",
    canvasText: "#18181b",
    canvasSubText: "#71717a",
    isDark: false,
  },
  bold: {
    name: "Onyx Matte",
    category: "Minimal",
    bgClass: "bg-[#0f1115]",
    cardBg: "bg-[#16181d] border-zinc-800 shadow-2xl",
    textColor: "text-white",
    subColor: "text-zinc-400",
    accentColor: "#f4f4f5",
    badgeBg: "bg-zinc-800 text-zinc-300 border-zinc-700",
    canvasBg: "#0f1115",
    canvasCardBg: "#16181d",
    canvasCardBorder: "#27272a",
    canvasText: "#ffffff",
    canvasSubText: "#a1a1aa",
    isDark: true,
  },
  nordic: {
    name: "Alabaster Bone",
    category: "Refined",
    bgClass: "bg-[#eae8e4]",
    cardBg: "bg-[#f5f4f0] border-[#d8d5ce] shadow-xl",
    textColor: "text-zinc-900",
    subColor: "text-zinc-600",
    accentColor: "#27272a",
    badgeBg: "bg-zinc-200/60 text-zinc-800 border-zinc-300",
    canvasBg: "#eae8e4",
    canvasCardBg: "#f5f4f0",
    canvasCardBorder: "#d8d5ce",
    canvasText: "#18181b",
    canvasSubText: "#52525b",
    isDark: false,
  },
};

export const PRESET_SWATCHES: Record<Preset, string> = {
  sceneline_sage: "#254636",
  sceneline_terracotta: "#ab5321",
  sceneline_twilight: "#3e3b52",
  sceneline_espresso: "#2b1f1a",
  sceneline_ocean: "#173038",
  sceneline_sand: "#91714b",
  clean: "#ffffff",
  bold: "#0f1115",
  nordic: "#eae8e4",
};

export const ALL_PRESETS: Preset[] = [
  // 6 Refined styles (Existing)
  "sceneline_sage",
  "sceneline_terracotta",
  "sceneline_twilight",
  "sceneline_espresso",
  "sceneline_ocean",
  "sceneline_sand",
  // 3 Minimal styles (Existing)
  "clean",
  "bold",
  "nordic",
];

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

  const [preset, setPreset] = useState<Preset>("sceneline_sage");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("story");
  const [fontStyle, setFontStyle] = useState<FontStyle>("sans");
  const [frameShape, setFrameShape] = useState<FrameShape>("rounded");

  // Custom photo background & themes extension state
  const [bgMode, setBgMode] = useState<"preset" | "photo">("preset");
  const [presetCategory, setPresetCategory] = useState<"All" | "Refined" | "Minimal">("All");
  const [customBgImage, setCustomBgImage] = useState<string | null>(null);
  const [bgBlur, setBgBlur] = useState<number>(12);
  const [bgDim, setBgDim] = useState<number>(40);
  const [bgGlassDark, setBgGlassDark] = useState<boolean>(true);
  const bgImageElementRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      setCanNativeShare(true);
    }
  }, []);

  useEffect(() => {
    if (initialHeadline) setHeadline(initialHeadline);
    if (initialBody) setBodyText(initialBody);
  }, [initialHeadline, initialBody]);

  const processPhotoFile = (file: File) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setCustomBgImage(dataUrl);
      setBgMode("photo");
      const img = new Image();
      img.onload = () => {
        bgImageElementRef.current = img;
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            processPhotoFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processPhotoFile(file);
  };

  const handlePhotoDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingPhoto(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processPhotoFile(file);
  };

  const handleRemovePhoto = () => {
    setCustomBgImage(null);
    bgImageElementRef.current = null;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleResetStudio = () => {
    setPreset("sceneline_sage");
    setBgMode("preset");
    setPresetCategory("All");
    handleRemovePhoto();
    setBgBlur(12);
    setBgDim(40);
    setBgGlassDark(true);
    setAspectRatio("story");
    setFontStyle("sans");
    setFrameShape("rounded");
    setCustomAccent(null);
    setShowWatermark(true);
  };

  const currentPreset = PRESET_STYLES[preset];
  const activeAccent = customAccent || currentPreset.accentColor;
  const isDarkCard = bgMode === "photo" && customBgImage ? bgGlassDark : currentPreset.isDark;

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

    const isDarkTheme = bgMode === "photo" && bgImageElementRef.current ? bgGlassDark : currentPreset.isDark;
    const cardBgColor = bgMode === "photo" && bgImageElementRef.current
      ? (bgGlassDark ? "rgba(10, 10, 15, 0.65)" : "rgba(255, 255, 255, 0.72)")
      : currentPreset.canvasCardBg;
    const cardBorderColor = bgMode === "photo" && bgImageElementRef.current
      ? (bgGlassDark ? "rgba(255, 255, 255, 0.22)" : "rgba(255, 255, 255, 0.85)")
      : currentPreset.canvasCardBorder;
    const textColor = bgMode === "photo" && bgImageElementRef.current
      ? (bgGlassDark ? "#ffffff" : "#09090b")
      : currentPreset.canvasText;
    const subTextColor = bgMode === "photo" && bgImageElementRef.current
      ? (bgGlassDark ? "#cbd5e1" : "#475569")
      : currentPreset.canvasSubText;

    // Draw Background (Photo or Preset)
    if (bgMode === "photo" && bgImageElementRef.current) {
      const img = bgImageElementRef.current;
      const imgRatio = img.width / img.height;
      const canvasRatio = width / height;
      let sx = 0, sy = 0, sWidth = img.width, sHeight = img.height;
      if (imgRatio > canvasRatio) {
        sHeight = img.height;
        sWidth = img.height * canvasRatio;
        sx = (img.width - sWidth) / 2;
        sy = 0;
      } else {
        sWidth = img.width;
        sHeight = img.width / canvasRatio;
        sx = 0;
        sy = (img.height - sHeight) / 2;
      }

      ctx.save();
      const canvasBlur = bgBlur * (width / 380);
      if (canvasBlur > 0) {
        ctx.filter = `blur(${canvasBlur.toFixed(1)}px)`;
      }
      const bleed = Math.max(canvasBlur * 2, 40);
      ctx.drawImage(img, sx, sy, sWidth, sHeight, -bleed, -bleed, width + bleed * 2, height + bleed * 2);
      ctx.restore();

      if (bgDim > 0) {
        ctx.fillStyle = `rgba(0, 0, 0, ${(bgDim / 100).toFixed(2)})`;
        ctx.fillRect(0, 0, width, height);
      }
    } else if (currentPreset.canvasGradient) {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, currentPreset.canvasGradient[0]);
      grad.addColorStop(0.5, currentPreset.canvasGradient[1]);
      grad.addColorStop(1, currentPreset.canvasGradient[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = currentPreset.canvasBg;
      ctx.fillRect(0, 0, width, height);
    }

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
      ctx.fillStyle = cardBgColor;
      ctx.fillRect(cardX, cardY, cardWidth, cardHeight);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 6;
      ctx.strokeRect(cardX, cardY, cardWidth, cardHeight);
    } else {
      ctx.shadowColor = "rgba(0, 0, 0, 0.18)";
      ctx.shadowBlur = 50;
      ctx.shadowOffsetY = 24;

      ctx.fillStyle = cardBgColor;
      ctx.beginPath();
      const radius = frameShape === "squircle" ? 64 : 40;
      ctx.roundRect(cardX, cardY, cardWidth, cardHeight, radius);
      ctx.fill();

      // Border outline
      ctx.strokeStyle = cardBorderColor;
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
        if (isDarkTheme) {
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
    ctx.fillStyle = isDarkTheme ? "#ffffff" : "#09090b";
    ctx.textAlign = "left";
    ctx.fillText("tellza", innerX + 56, headerY + 34);

    // Vibe Tag / Category Badge (Top Right of Card)
    ctx.font = `bold 22px ${getFontFamily()}`;
    ctx.fillStyle = activeAccent;
    ctx.textAlign = "right";
    ctx.fillText(vibeTag.toUpperCase(), cardX + cardWidth - 70, headerY + 34);
    ctx.textAlign = "left"; // reset alignment

    let curY = headerY + (aspectRatio === "landscape" ? 70 : 95);

    // Headline (auto-scale for long text / landscape)
    const headlineLen = (headline || "").length;
    const headlineFontSize =
      aspectRatio === "landscape"
        ? headlineLen > 55
          ? 32
          : 38
        : headlineLen > 60
          ? 44
          : 54;
    ctx.font = `bold ${headlineFontSize}px ${getFontFamily()}`;
    ctx.fillStyle = textColor;

    const words = (headline || "Ask Me Anything").split(" ");
    let line = "";
    for (const word of words) {
      const testLine = line + word + " ";
      const metrics = ctx.measureText(testLine);
      if (metrics.width > cardWidth - 140 && line !== "") {
        ctx.fillText(line, innerX, curY);
        line = word + " ";
        curY += headlineFontSize + 12;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, innerX, curY);

    curY += aspectRatio === "landscape" ? 30 : 55;

    // Divider Line
    ctx.strokeStyle = isDarkTheme ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(innerX, curY);
    ctx.lineTo(cardX + cardWidth - 70, curY);
    ctx.stroke();

    curY += aspectRatio === "landscape" ? 40 : 65;

    // Body text (auto-scale for long text / landscape)
    const bodyLen = (bodyText || "").length;
    const bodyFontSize =
      aspectRatio === "landscape"
        ? bodyLen > 120
          ? 24
          : 28
        : bodyLen > 150
          ? 32
          : 38;
    ctx.font = `${bodyFontSize}px ${getFontFamily()}`;
    ctx.fillStyle = subTextColor;

    const bodyWords = (bodyText || "").split(" ");
    let bLine = "";
    for (const word of bodyWords) {
      const testLine = bLine + word + " ";
      const metrics = ctx.measureText(testLine);
      if (metrics.width > cardWidth - 140 && bLine !== "") {
        ctx.fillText(bLine, innerX, curY);
        bLine = word + " ";
        curY += bodyFontSize + 14;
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
      ctx.shadowColor = isDarkTheme ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.12)";
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(stickerX, stickerY, stickerWidth, stickerHeight, 44);
      ctx.fill();

      if (!isDarkTheme) {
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
      ctx.fillStyle = isDarkTheme ? "rgba(255, 255, 255, 0.85)" : "rgba(15, 23, 42, 0.65)";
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
        const themeSlug = bgMode === "photo" && customBgImage ? "photo" : preset;
        a.download = `tellza-${themeSlug}-${aspectRatio}-${Date.now()}.png`;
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

  const handleNativeShare = async () => {
    try {
      const canvas = renderToCanvas();
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], `tellza-card-${Date.now()}.png`, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Tellza Story Card",
            text: activeSpace ? `Ask me anything: tellza.me/u/${activeSpace.handle}` : undefined,
          });
        } else {
          handleExportPNG();
        }
      }, "image/png");
    } catch {
      // User cancelled or unsupported
    }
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
            variant="ghost"
            size="sm"
            onClick={handleResetStudio}
            title="Reset Studio defaults"
            className="rounded-xl text-xs gap-1.5 h-9 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </Button>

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
            <span>{copiedImageSuccess ? "Image Copied!" : "Copy Card"}</span>
          </Button>

          {canNativeShare && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleNativeShare}
              className="rounded-xl text-xs gap-1.5 h-9 sm:hidden cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </Button>
          )}

          <Button
            onClick={handleExportPNG}
            disabled={isExporting}
            className="rounded-xl px-4 h-9 font-semibold text-xs gap-1.5 shadow-sm cursor-pointer"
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
          {/* 1. Theme Presets & Custom Background */}
          <div className="space-y-3">
            {/* Mode Switcher: Themes vs Custom Photo */}
            <div className="flex p-1 bg-secondary/50 rounded-xl border border-border/60">
              <button
                type="button"
                onClick={() => setBgMode("preset")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  bgMode === "preset"
                    ? "bg-card text-foreground shadow-xs border border-border/60"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Palette className="w-3.5 h-3.5 text-primary" />
                <span>Themes ({ALL_PRESETS.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setBgMode("photo")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  bgMode === "photo"
                    ? "bg-card text-foreground shadow-xs border border-border/60"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5 text-primary" />
                <span>Custom Photo {customBgImage ? "• Active" : ""}</span>
              </button>
            </div>

            {bgMode === "preset" ? (
              <div className="space-y-2.5">
                {/* Category Filter Pills */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-muted-foreground">Filter category</span>
                  <div className="flex gap-1 overflow-x-auto scrollbar-none">
                    {(["All", "Refined", "Minimal"] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPresetCategory(cat)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-medium transition-colors shrink-0 cursor-pointer ${
                          presetCategory === cat
                            ? "bg-primary text-primary-foreground font-semibold"
                            : "bg-secondary/60 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preset Themes Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[300px] overflow-y-auto pr-1">
                  {ALL_PRESETS.filter(
                    (p) => presetCategory === "All" || PRESET_STYLES[p].category === presetCategory
                  ).map((p) => {
                    const cfg = PRESET_STYLES[p];
                    const isSel = preset === p;
                    const swatch = PRESET_SWATCHES[p];
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setPreset(p);
                          setCustomAccent(null);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                          isSel
                            ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary/30"
                            : "border-border/60 bg-card/60 hover:bg-secondary/40"
                        }`}
                      >
                        <div
                          className="w-5 h-5 rounded-full shrink-0 border border-white/20 shadow-xs"
                          style={{
                            background: swatch,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">{cfg.name}</div>
                          <div className="text-[10px] text-muted-foreground capitalize truncate">
                            {cfg.category}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-3.5 p-3.5 rounded-2xl bg-card/60 border border-border/60">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />

                {!customBgImage ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingPhoto(true);
                    }}
                    onDragLeave={() => setIsDraggingPhoto(false)}
                    onDrop={handlePhotoDrop}
                  >
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`w-full p-6 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-2 transition-all cursor-pointer group ${
                        isDraggingPhoto
                          ? "border-primary bg-primary/10"
                          : "border-border/80 hover:border-primary/60 bg-secondary/20 hover:bg-secondary/40"
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Upload className="w-5 h-5" />
                      </div>
                      <div className="text-xs font-semibold text-foreground">
                        {isDraggingPhoto ? "Drop image here" : "Upload Background Photo"}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Click, drag &amp; drop, or paste image (Ctrl+V)
                      </div>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Active Image Thumbnail Bar */}
                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-secondary/30 border border-border/50">
                      <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-border/60 relative">
                        <img
                          src={customBgImage}
                          alt="Custom Background"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">Custom Photo Active</div>
                        <div className="text-[10px] text-muted-foreground">Adjust backdrop blur & dimming below</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          className="h-7 px-2 text-[11px] rounded-lg cursor-pointer"
                        >
                          Replace
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleRemovePhoto}
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive rounded-lg cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Blur Slider */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground flex items-center gap-1">
                          <SlidersHorizontal className="w-3 h-3 text-primary" />
                          <span>Backdrop Blur</span>
                        </span>
                        <span className="text-[11px] text-muted-foreground font-mono">{bgBlur}px</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="24"
                        step="1"
                        value={bgBlur}
                        onChange={(e) => setBgBlur(Number(e.target.value))}
                        className="w-full accent-primary h-1.5 bg-secondary rounded-lg cursor-pointer"
                      />
                      <div className="flex justify-between text-[9px] text-muted-foreground">
                        <span>Sharp (0px)</span>
                        <span>Soft (8px)</span>
                        <span>Bokeh (16px)</span>
                        <span>Dreamy (24px)</span>
                      </div>
                    </div>

                    {/* Dimming Slider */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">Darken / Dimming</span>
                        <span className="text-[11px] text-muted-foreground font-mono">{bgDim}%</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="80"
                        step="5"
                        value={bgDim}
                        onChange={(e) => setBgDim(Number(e.target.value))}
                        className="w-full accent-primary h-1.5 bg-secondary rounded-lg cursor-pointer"
                      />
                      <div className="flex justify-between text-[9px] text-muted-foreground">
                        <span>Light (10%)</span>
                        <span>Balanced (40%)</span>
                        <span>Deep (80%)</span>
                      </div>
                    </div>

                    {/* Glass Card Tone */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Card Tone</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setBgGlassDark(true)}
                          className={`p-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            bgGlassDark
                              ? "border-primary bg-primary/10 text-foreground font-semibold"
                              : "border-border/60 bg-card/60 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Moon className="w-3.5 h-3.5 text-sky-400" />
                          <span>Dark Glass</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setBgGlassDark(false)}
                          className={`p-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            !bgGlassDark
                              ? "border-primary bg-primary/10 text-foreground font-semibold"
                              : "border-border/60 bg-card/60 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Sun className="w-3.5 h-3.5 text-amber-500" />
                          <span>Light Glass</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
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
          <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className={`w-full transition-colors duration-300 flex flex-col justify-between shadow-2xl p-6 sm:p-8 cursor-default relative overflow-hidden ${
              bgMode === "photo" && customBgImage
                ? "bg-zinc-950"
                : currentPreset.bgClass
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
            {/* Custom Background Photo Layer */}
            {bgMode === "photo" && customBgImage && (
              <>
                <img
                  src={customBgImage}
                  alt="Custom background preview"
                  className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none transition-all duration-200"
                  style={{
                    filter: `blur(${bgBlur}px)`,
                    transform: "scale(1.18)",
                  }}
                />
                <div
                  className="absolute inset-0 select-none pointer-events-none transition-opacity duration-200"
                  style={{
                    backgroundColor: "#000000",
                    opacity: bgDim / 100,
                  }}
                />
              </>
            )}

            {/* Inner Styled Card */}
            <motion.div
              layout
              className={`p-6 transition-all duration-200 border my-auto relative z-10 ${
                bgMode === "photo" && customBgImage
                  ? bgGlassDark
                    ? "bg-black/55 backdrop-blur-2xl border-white/20 shadow-2xl shadow-black/80 text-white"
                    : "bg-white/70 backdrop-blur-2xl border-white/80 shadow-2xl shadow-black/20 text-zinc-900"
                  : currentPreset.cardBg
              } ${getFrameRadius()}`}
            >
              {/* Card Header: Mascot Logo + Brand Name + Vibe Tag */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 relative shrink-0">
                    <img
                      src="/logo.png"
                      alt="Tellza"
                      className={`w-full h-full object-contain ${isDarkCard ? "invert" : ""}`}
                    />
                  </div>
                  <span
                    className={`text-xs font-black tracking-tight ${
                      isDarkCard ? "text-white" : "text-zinc-900"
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
                className={`text-base sm:text-lg font-extrabold leading-snug ${
                  bgMode === "photo" && customBgImage
                    ? isDarkCard
                      ? "text-white"
                      : "text-zinc-900"
                    : currentPreset.textColor
                }`}
              >
                {headline || "Prompt Title"}
              </h3>

              {/* Divider */}
              <div className="h-px bg-border/40 my-3" />

              {/* Body */}
              <p
                className={`text-xs sm:text-sm leading-relaxed ${
                  bgMode === "photo" && customBgImage
                    ? isDarkCard
                      ? "text-zinc-300"
                      : "text-zinc-600"
                    : currentPreset.subColor
                }`}
              >
                {bodyText || "Your card body description here..."}
              </p>
            </motion.div>

            {/* Instagram-Style Story Sticker Link Pill */}
            {showWatermark && (
              <div className="mt-auto pt-3 flex flex-col items-center gap-1.5 select-none relative z-10">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  title="Click to copy your link"
                  className={`px-4 py-2 rounded-full text-xs font-bold tracking-tight shadow-md flex items-center gap-1.5 transition-transform hover:scale-105 active:scale-95 cursor-pointer ${
                    isDarkCard
                      ? "bg-white text-zinc-950 shadow-white/20"
                      : "bg-white text-zinc-900 border border-zinc-200/90 shadow-black/5"
                  }`}
                >
                  <span className="text-primary text-sm font-semibold">🔗</span>
                  <span>{copiedLinkSuccess ? "Link Copied!" : `tellza.me/u/${activeSpace?.handle || "username"}`}</span>
                </button>
                <div
                  className={`text-[10px] font-medium tracking-tight ${
                    isDarkCard ? "text-white/85" : "text-zinc-500"
                  }`}
                >
                  {copiedLinkSuccess ? "Ready to share with friends!" : "Tap to copy link & send message"}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
