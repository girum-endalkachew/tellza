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
  MessageCircle,
  MessageSquare,
  SplitSquareVertical,
  Lock,
  CornerDownRight,
  BadgeCheck,
  Clock,
  Send,
  Flame,
} from "lucide-react";

export type CardLayout = "split" | "chat" | "classic";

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

const PROMPT_INSPIRATIONS = [
  "What is an honest thought you've never told me?",
  "Give me your unfiltered first impression",
  "Send me your deepest anonymous confessions",
  "Spill the tea. I won't know it's you",
  "Ask me anything you're too shy to ask in person",
  "Rate my aesthetic from 1 to 10",
  "What song always reminds you of me?",
  "Who was your first real crush?",
];

const REPLY_STARTERS = [
  "Honestly...",
  "The truth is...",
  "10/10 no cap 🧢",
  "I wasn't ready for this 💀",
  "Appreciate the love ❤️",
  "Spill the rest of the tea ☕",
  "My unfiltered answer:",
  "I was today years old when...",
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

  // Card Format & Layout (Defaults to Q&A Split Card)
  const [cardLayout, setCardLayout] = useState<CardLayout>(
    initialBody ? "split" : "split"
  );
  const [preset, setPreset] = useState<Preset>("sceneline_sage");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("story");
  const [fontStyle, setFontStyle] = useState<FontStyle>("sans");
  const [frameShape, setFrameShape] = useState<FrameShape>("rounded");

  const [headline, setHeadline] = useState(
    initialHeadline || "What is an honest thought you've never told me?"
  );
  const [bodyText, setBodyText] = useState(
    initialBody || "I've secretly admired your creative confidence for years. Keep shining!"
  );
  const [vibeTag, setVibeTag] = useState("Anonymous Q&A");
  const [showWatermark, setShowWatermark] = useState(true);
  const [timestampText, setTimestampText] = useState("2m ago");
  const [customAccent, setCustomAccent] = useState<string | null>(null);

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
    if (initialBody) {
      setBodyText(initialBody);
      setCardLayout("split");
    }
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
        return "rounded-none border-2 border-foreground shadow-[6px_6px_0px_0px_rgba(0,0,0,0.9)]";
      case "polaroid":
        return "rounded-xl pb-8 shadow-xl border border-border";
      default:
        return "rounded-2xl";
    }
  };

  const creatorHandle = activeSpace?.handle ? `@${activeSpace.handle}` : "@creator";
  const creatorInitial = (activeSpace?.displayName || activeSpace?.handle || "T")
    .slice(0, 1)
    .toUpperCase();

  // HIGH-RESOLUTION CANVAS EXPORT ENGINE (1080p)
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

    // Common card width
    const cardWidth = aspectRatio === "landscape" ? 960 : 880;
    const cardX = (width - cardWidth) / 2;

    // Helper: Wrap text into lines
    const getWrappedLines = (text: string, maxWidth: number, font: string): string[] => {
      ctx.font = font;
      const words = text.split(" ");
      const lines: string[] = [];
      let currentLine = "";
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(testLine).width > maxWidth && currentLine !== "") {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);
      return lines;
    };

    // ==========================================
    // CASE A: Q&A SPLIT CARD FORMAT (HERO MODE)
    // ==========================================
    if (cardLayout === "split") {
      const qPaddingX = 54;
      const qPaddingY = 44;
      const maxTextWidth = cardWidth - qPaddingX * 2;

      // Calculate Question text lines & height
      const qFontSize = aspectRatio === "landscape" ? 38 : 48;
      const qFont = `bold ${qFontSize}px ${getFontFamily()}`;
      const qLines = getWrappedLines(headline || "Anonymous Question", maxTextWidth, qFont);
      const qLineHeight = qFontSize + 14;
      const qBoxHeight = Math.max(
        aspectRatio === "landscape" ? 170 : 210,
        qPaddingY * 2 + 50 + qLines.length * qLineHeight
      );

      // Calculate Answer text lines & height
      const aFontSize = aspectRatio === "landscape" ? 32 : 40;
      const aFont = `${aFontSize}px ${getFontFamily()}`;
      const aLines = getWrappedLines(bodyText || "Your response here...", maxTextWidth, aFont);
      const aLineHeight = aFontSize + 16;
      const aBoxHeight = Math.max(
        aspectRatio === "landscape" ? 160 : 200,
        qPaddingY * 2 + 60 + aLines.length * aLineHeight
      );

      const totalContentHeight = qBoxHeight + 46 + aBoxHeight;
      const startY = Math.max(
        aspectRatio === "landscape" ? 40 : 160,
        (height - totalContentHeight - (showWatermark ? 130 : 0)) / 2
      );

      const radius = frameShape === "squircle" ? 54 : frameShape === "brutalist" ? 4 : 36;

      // 1. TOP BUBBLE: ANONYMOUS QUESTION
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 16;

      ctx.fillStyle = currentPreset.canvasCardBg;
      ctx.beginPath();
      ctx.roundRect(cardX, startY, cardWidth, qBoxHeight, radius);
      ctx.fill();

      ctx.strokeStyle = currentPreset.canvasCardBorder;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Top Bubble Header: "ANONYMOUS SENDER" pill + timestamp
      const qInnerY = startY + qPaddingY;
      ctx.font = `bold 22px ${getFontFamily()}`;
      ctx.fillStyle = activeAccent;
      ctx.textAlign = "left";
      ctx.fillText(`🔒  ANONYMOUS SENDER`, cardX + qPaddingX, qInnerY + 20);

      ctx.font = `600 20px ${getFontFamily()}`;
      ctx.fillStyle = currentPreset.isDark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.45)";
      ctx.textAlign = "right";
      ctx.fillText(timestampText, cardX + cardWidth - qPaddingX, qInnerY + 20);

      // Draw Question lines
      ctx.font = qFont;
      ctx.fillStyle = currentPreset.canvasText;
      ctx.textAlign = "left";
      let textY = qInnerY + 68;
      for (const line of qLines) {
        ctx.fillText(line, cardX + qPaddingX, textY);
        textY += qLineHeight;
      }

      // 2. CONNECTING REPLY BADGE
      const connectorY = startY + qBoxHeight + 23;
      ctx.save();
      ctx.fillStyle = currentPreset.isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.08)";
      ctx.beginPath();
      ctx.roundRect(width / 2 - 80, connectorY - 18, 160, 36, 18);
      ctx.fill();

      ctx.font = `bold 16px ${getFontFamily()}`;
      ctx.fillStyle = currentPreset.isDark ? "#ffffff" : "#0f172a";
      ctx.textAlign = "center";
      ctx.fillText("↳  REPLY", width / 2, connectorY + 5);
      ctx.restore();

      // 3. BOTTOM BUBBLE: CREATOR RESPONSE
      const aStartY = startY + qBoxHeight + 46;
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 16;

      ctx.fillStyle = currentPreset.canvasCardBg;
      ctx.beginPath();
      ctx.roundRect(cardX, aStartY, cardWidth, aBoxHeight, radius);
      ctx.fill();

      ctx.strokeStyle = activeAccent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Creator Avatar & Handle Header
      const aInnerY = aStartY + qPaddingY;
      const avatarX = cardX + qPaddingX;
      const avatarY = aInnerY - 6;
      const avatarSize = 44;

      ctx.save();
      ctx.fillStyle = activeAccent;
      ctx.beginPath();
      ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `bold 22px ${getFontFamily()}`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(creatorInitial, avatarX + avatarSize / 2, avatarY + avatarSize / 2 + 8);
      ctx.restore();

      // Creator Handle + Verified Badge
      ctx.font = `bold 26px ${getFontFamily()}`;
      ctx.fillStyle = currentPreset.canvasText;
      ctx.textAlign = "left";
      ctx.fillText(creatorHandle, avatarX + avatarSize + 14, avatarY + 28);

      ctx.font = `bold 18px ${getFontFamily()}`;
      ctx.fillStyle = activeAccent;
      ctx.fillText("✓", avatarX + avatarSize + 14 + ctx.measureText(creatorHandle).width + 8, avatarY + 28);

      // Draw Creator Answer text lines
      ctx.font = aFont;
      ctx.fillStyle = currentPreset.canvasSubText;
      ctx.textAlign = "left";
      let aTextY = aInnerY + 70;
      for (const line of aLines) {
        ctx.fillText(line, cardX + qPaddingX, aTextY);
        aTextY += aLineHeight;
      }
    }

    // ==========================================
    // CASE B: iMESSAGE / CHAT BUBBLE FORMAT
    // ==========================================
    else if (cardLayout === "chat") {
      const bubbleMaxWidth = Math.min(cardWidth - 60, 720);
      const bPaddingX = 40;
      const bPaddingY = 32;

      // 1. Incoming Anonymous Bubble (Left)
      const qFontSize = aspectRatio === "landscape" ? 34 : 44;
      const qFont = `500 ${qFontSize}px ${getFontFamily()}`;
      const qLines = getWrappedLines(headline || "Anonymous question", bubbleMaxWidth - bPaddingX * 2, qFont);
      const qBoxHeight = bPaddingY * 2 + qLines.length * (qFontSize + 14);

      // 2. Outgoing Creator Bubble (Right)
      const aFontSize = aspectRatio === "landscape" ? 32 : 40;
      const aFont = `500 ${aFontSize}px ${getFontFamily()}`;
      const aLines = getWrappedLines(bodyText || "Your response here...", bubbleMaxWidth - bPaddingX * 2, aFont);
      const aBoxHeight = bPaddingY * 2 + aLines.length * (aFontSize + 14);

      const chatTotalHeight = qBoxHeight + 80 + aBoxHeight;
      const chatStartY = Math.max(
        aspectRatio === "landscape" ? 50 : 200,
        (height - chatTotalHeight - (showWatermark ? 120 : 0)) / 2
      );

      // Draw Sender Label
      ctx.font = `bold 20px ${getFontFamily()}`;
      ctx.fillStyle = currentPreset.isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)";
      ctx.textAlign = "left";
      ctx.fillText("Anonymous Sender", cardX + 20, chatStartY - 12);

      // Draw Incoming Bubble
      ctx.save();
      ctx.fillStyle = currentPreset.isDark ? "#27272a" : "#e4e4e7";
      ctx.beginPath();
      ctx.roundRect(cardX, chatStartY, bubbleMaxWidth, qBoxHeight, 32);
      ctx.fill();
      ctx.restore();

      ctx.font = qFont;
      ctx.fillStyle = currentPreset.isDark ? "#ffffff" : "#18181b";
      ctx.textAlign = "left";
      let qTextY = chatStartY + bPaddingY + qFontSize - 4;
      for (const line of qLines) {
        ctx.fillText(line, cardX + bPaddingX, qTextY);
        qTextY += qFontSize + 14;
      }

      // Draw Outgoing Bubble (Right aligned)
      const aBubbleX = cardX + cardWidth - bubbleMaxWidth;
      const aBubbleY = chatStartY + qBoxHeight + 36;

      ctx.save();
      ctx.fillStyle = activeAccent;
      ctx.beginPath();
      ctx.roundRect(aBubbleX, aBubbleY, bubbleMaxWidth, aBoxHeight, 32);
      ctx.fill();
      ctx.restore();

      ctx.font = aFont;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      let aTextY = aBubbleY + bPaddingY + aFontSize - 4;
      for (const line of aLines) {
        ctx.fillText(line, aBubbleX + bPaddingX, aTextY);
        aTextY += aFontSize + 14;
      }

      // Delivered receipt subtext
      ctx.font = `600 18px ${getFontFamily()}`;
      ctx.fillStyle = currentPreset.isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.45)";
      ctx.textAlign = "right";
      ctx.fillText("Delivered  •  Just now", cardX + cardWidth - 8, aBubbleY + aBoxHeight + 28);
    }

    // ==========================================
    // CASE C: CLASSIC SINGLE CARD FORMAT
    // ==========================================
    else {
      let cardHeight = aspectRatio === "story" ? 1160 : aspectRatio === "square" ? 760 : 440;
      const cardY = (height - cardHeight) / 2 - (showWatermark ? 40 : 0);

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

        ctx.strokeStyle = currentPreset.canvasCardBorder;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();

      const innerX = cardX + 70;
      const headerY = cardY + (aspectRatio === "landscape" ? 45 : 75);

      if (logoImgRef.current && logoImgRef.current.complete) {
        try {
          ctx.drawImage(logoImgRef.current, innerX, headerY, 46, 46);
        } catch {}
      }
      ctx.font = `900 34px ${getFontFamily()}`;
      ctx.fillStyle = currentPreset.isDark ? "#ffffff" : "#09090b";
      ctx.textAlign = "left";
      ctx.fillText("tellza", innerX + 56, headerY + 34);

      ctx.font = `bold 22px ${getFontFamily()}`;
      ctx.fillStyle = activeAccent;
      ctx.textAlign = "right";
      ctx.fillText(vibeTag.toUpperCase(), cardX + cardWidth - 70, headerY + 34);
      ctx.textAlign = "left";

      let curY = headerY + (aspectRatio === "landscape" ? 75 : 95);
      const headlineFontSize = aspectRatio === "landscape" ? 42 : 54;
      ctx.font = `bold ${headlineFontSize}px ${getFontFamily()}`;
      ctx.fillStyle = currentPreset.canvasText;

      const lines = getWrappedLines(headline || "Ask Me Anything", cardWidth - 140, ctx.font);
      for (const l of lines) {
        ctx.fillText(l, innerX, curY);
        curY += headlineFontSize + 14;
      }

      curY += aspectRatio === "landscape" ? 25 : 45;
      ctx.strokeStyle = currentPreset.isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(innerX, curY);
      ctx.lineTo(cardX + cardWidth - 70, curY);
      ctx.stroke();

      curY += aspectRatio === "landscape" ? 40 : 60;
      const bodyFontSize = aspectRatio === "landscape" ? 30 : 38;
      ctx.font = `${bodyFontSize}px ${getFontFamily()}`;
      ctx.fillStyle = currentPreset.canvasSubText;

      const bodyLines = getWrappedLines(bodyText || "", cardWidth - 140, ctx.font);
      for (const bl of bodyLines) {
        ctx.fillText(bl, innerX, curY);
        curY += bodyFontSize + 16;
      }
    }

    // 4. INSTAGRAM-STYLE STORY STICKER LINK PILL (FOOTER)
    if (showWatermark) {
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
    }

    return canvas;
  };

  // EXPORT ACTIONS
  const handleExportPNG = async () => {
    try {
      setIsExporting(true);
      const canvas = renderToCanvas();

      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `tellza-${cardLayout}-${preset}-${aspectRatio}-${Date.now()}.png`;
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
        const file = new File([blob], `tellza-qa-card-${Date.now()}.png`, { type: "image/png" });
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
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Social Card Studio</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Tellza Studio</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Export viral Q&A split cards and high-res stories for Instagram, TikTok, and X.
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
        {/* Left Controls Column (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. HERO FEATURE: CARD LAYOUT SELECTOR */}
          <div className="space-y-2.5 p-4 rounded-2xl bg-card border border-border/80 shadow-xs">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <SplitSquareVertical className="w-3.5 h-3.5 text-primary" />
                <span>Card Layout Format</span>
              </span>
              <span className="text-[10px] font-mono text-primary font-bold uppercase">
                {cardLayout === "split" ? "Viral Format 🔥" : ""}
              </span>
            </label>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setCardLayout("split")}
                className={`p-3 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                  cardLayout === "split"
                    ? "border-primary bg-primary/10 text-primary font-bold ring-2 ring-primary/20 shadow-xs"
                    : "border-border/60 bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                }`}
              >
                <SplitSquareVertical className="w-4 h-4" />
                <span className="text-xs leading-tight">Q&A Split</span>
                <span className="text-[9px] font-mono opacity-75">Question + Answer</span>
              </button>

              <button
                type="button"
                onClick={() => setCardLayout("chat")}
                className={`p-3 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                  cardLayout === "chat"
                    ? "border-primary bg-primary/10 text-primary font-bold ring-2 ring-primary/20 shadow-xs"
                    : "border-border/60 bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                <span className="text-xs leading-tight">iMessage</span>
                <span className="text-[9px] font-mono opacity-75">Chat Bubbles</span>
              </button>

              <button
                type="button"
                onClick={() => setCardLayout("classic")}
                className={`p-3 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                  cardLayout === "classic"
                    ? "border-primary bg-primary/10 text-primary font-bold ring-2 ring-primary/20 shadow-xs"
                    : "border-border/60 bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                <span className="text-xs leading-tight">Single Card</span>
                <span className="text-[9px] font-mono opacity-75">Classic Prompt</span>
              </button>
            </div>
          </div>

          {/* 2. Visual Theme Presets */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-primary" />
                <span>Aesthetic Theme</span>
              </span>
              <span className="text-[10px] text-muted-foreground uppercase">{currentPreset.category}</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                [
                  "sceneline_sage",
                  "sceneline_terracotta",
                  "sceneline_twilight",
                  "sceneline_espresso",
                  "sceneline_ocean",
                  "sceneline_sand",
                  "clean",
                  "bold",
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
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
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

          {/* 3. Canvas Ratio */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-primary" />
              <span>Canvas Aspect Ratio</span>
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

          {/* 4. Frame & Typography Controls */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-primary" />
                <span>Card Curvature</span>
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

          {/* 5. Accent Swatches */}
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

          {/* 6. Content Editor (Headline Question & Creator Reply) */}
          <div className="space-y-4 p-4 rounded-2xl bg-card/70 border border-border/70 shadow-xs">
            {/* Question / Prompt Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-primary" />
                  <span>{cardLayout === "classic" ? "Prompt Headline" : "Anonymous Question"}</span>
                </label>
                <span className="text-[10px] text-muted-foreground">{headline.length}/140</span>
              </div>
              <textarea
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                rows={2}
                maxLength={140}
                placeholder="Type the anonymous question..."
                className="w-full px-3 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary font-medium resize-none"
              />

              {/* Quick Question Inspirations */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-0.5">
                {PROMPT_INSPIRATIONS.slice(0, 5).map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setHeadline(q)}
                    className="px-2 py-0.5 rounded-md bg-secondary text-[10px] text-muted-foreground hover:text-foreground transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Creator Reply Input (For Split and Chat modes) */}
            <div className="space-y-1.5 pt-2 border-t border-border/50">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <CornerDownRight className="w-3 h-3 text-primary" />
                  <span>{cardLayout === "classic" ? "Card Body Description" : "Your Answer (Creator Reply)"}</span>
                </label>
                <span className="text-[10px] text-muted-foreground">{bodyText.length}/280</span>
              </div>
              <textarea
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                rows={3}
                maxLength={280}
                placeholder="Type your reply to this anonymous question..."
                className="w-full px-3 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary resize-none"
              />

              {/* Quick Reply Starters */}
              <div className="space-y-1 pt-1">
                <span className="text-[10px] text-muted-foreground font-mono">Quick Starters:</span>
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {REPLY_STARTERS.map((starter, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setBodyText((prev) => (prev ? `${starter} ${prev}` : starter))}
                      className="px-2 py-0.5 rounded-md bg-secondary text-[10px] text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Extra Controls: Category Tag, Timestamp, Watermark */}
            <div className="pt-2 border-t border-border/50 grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">Timestamp</label>
                <input
                  type="text"
                  value={timestampText}
                  onChange={(e) => setTimestampText(e.target.value)}
                  maxLength={15}
                  placeholder="e.g. 2m ago"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">Category Tag</label>
                <input
                  type="text"
                  value={vibeTag}
                  onChange={(e) => setVibeTag(e.target.value)}
                  maxLength={25}
                  placeholder="e.g. Anonymous Q&A"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
              <span>Show Profile Link Sticker</span>
              <input
                type="checkbox"
                checked={showWatermark}
                onChange={(e) => setShowWatermark(e.target.checked)}
                className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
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
                ? "1080 × 1920 (9:16 Story)"
                : aspectRatio === "square"
                ? "1080 × 1080 (1:1 Square)"
                : "1920 × 1080 (16:9 Banner)"}
            </span>
          </div>

          {/* Interactive Card Canvas Preview Container */}
          <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className={`w-full transition-colors duration-300 flex flex-col justify-between shadow-2xl p-5 sm:p-7 cursor-default select-none ${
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
            {/* ============================================================ */}
            {/* PREVIEW LAYOUT 1: Q&A SPLIT CARD FORMAT (DUAL BUBBLE)        */}
            {/* ============================================================ */}
            {cardLayout === "split" ? (
              <div className="my-auto space-y-3.5">
                {/* 1. TOP BUBBLE: ANONYMOUS QUESTION */}
                <motion.div
                  layout
                  className={`p-4 sm:p-5 transition-all duration-200 border shadow-lg ${
                    currentPreset.cardBg
                  } ${getFrameRadius()}`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-1.5">
                      <Lock className="w-3 h-3 text-primary" />
                      <span className="text-[10px] font-mono font-bold tracking-wider text-primary uppercase">
                        ANONYMOUS SENDER
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-mono ${
                        currentPreset.isDark ? "text-white/60" : "text-zinc-500"
                      }`}
                    >
                      {timestampText}
                    </span>
                  </div>

                  <h3
                    className={`text-sm sm:text-base font-extrabold leading-snug tracking-tight ${currentPreset.textColor}`}
                  >
                    {headline || "What is your honest confession?"}
                  </h3>
                </motion.div>

                {/* 2. CONNECTOR ARROW BADGE */}
                <div className="flex items-center justify-center">
                  <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono tracking-wider bg-black/20 text-white/90 border border-white/10 backdrop-blur-xs">
                    <CornerDownRight className="w-3 h-3" />
                    <span>REPLY</span>
                  </div>
                </div>

                {/* 3. BOTTOM BUBBLE: CREATOR RESPONSE */}
                <motion.div
                  layout
                  className={`p-4 sm:p-5 transition-all duration-200 border shadow-xl ${
                    currentPreset.cardBg
                  } ${getFrameRadius()}`}
                  style={{ borderColor: activeAccent }}
                >
                  {/* Creator Header with Avatar & Handle */}
                  <div className="flex items-center gap-2 mb-2">
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-xs"
                      style={{ backgroundColor: activeAccent }}
                    >
                      {creatorInitial}
                    </div>
                    <div className="flex items-center gap-1 min-w-0">
                      <span
                        className={`text-xs font-bold truncate ${
                          currentPreset.isDark ? "text-white" : "text-zinc-950"
                        }`}
                      >
                        {creatorHandle}
                      </span>
                      <BadgeCheck className="w-3 h-3 text-primary shrink-0" />
                    </div>
                  </div>

                  <p
                    className={`text-xs sm:text-sm leading-relaxed font-normal ${
                      currentPreset.isDark ? "text-white/90" : "text-zinc-800"
                    }`}
                  >
                    {bodyText || "Type your response to this message..."}
                  </p>
                </motion.div>
              </div>
            ) : cardLayout === "chat" ? (
              /* ============================================================ */
              /* PREVIEW LAYOUT 2: iMESSAGE / CHAT BUBBLE FORMAT              */
              /* ============================================================ */
              <div className="my-auto space-y-4">
                {/* Incoming Anonymous Bubble */}
                <div className="space-y-1">
                  <span className="text-[10px] font-medium text-white/60 ml-2">
                    Anonymous Sender
                  </span>
                  <div className="max-w-[85%] p-3.5 rounded-2xl rounded-bl-xs bg-zinc-800/90 text-white border border-white/10 shadow-md">
                    <p className="text-xs sm:text-sm font-medium leading-relaxed">
                      {headline || "Ask me anything..."}
                    </p>
                  </div>
                </div>

                {/* Outgoing Creator Bubble */}
                <div className="space-y-1 flex flex-col items-end">
                  <div
                    className="max-w-[85%] p-3.5 rounded-2xl rounded-br-xs text-white shadow-lg"
                    style={{ backgroundColor: activeAccent }}
                  >
                    <p className="text-xs sm:text-sm font-medium leading-relaxed">
                      {bodyText || "Your reply goes here..."}
                    </p>
                  </div>
                  <span className="text-[9px] font-mono text-white/60 mr-2">
                    Delivered • Just now
                  </span>
                </div>
              </div>
            ) : (
              /* ============================================================ */
              /* PREVIEW LAYOUT 3: CLASSIC UNIFIED CARD                       */
              /* ============================================================ */
              <motion.div
                layout
                className={`p-6 transition-all duration-200 border my-auto ${
                  currentPreset.cardBg
                } ${getFrameRadius()}`}
              >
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

                <h3
                  className={`text-base sm:text-lg font-extrabold leading-snug ${currentPreset.textColor}`}
                >
                  {headline || "Prompt Title"}
                </h3>

                <div className="h-px bg-border/40 my-3" />

                <p className={`text-xs sm:text-sm leading-relaxed ${currentPreset.subColor}`}>
                  {bodyText || "Your card body description here..."}
                </p>
              </motion.div>
            )}

            {/* Instagram-Style Story Sticker Link Pill (Footer) */}
            {showWatermark && (
              <div className="mt-auto pt-3 flex flex-col items-center gap-1 select-none">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  title="Click to copy your link"
                  className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-tight shadow-md flex items-center gap-1.5 transition-transform hover:scale-105 active:scale-95 cursor-pointer ${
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
                  className={`text-[9px] font-medium tracking-tight ${
                    currentPreset.isDark ? "text-white/80" : "text-zinc-500"
                  }`}
                >
                  {copiedLinkSuccess ? "Ready to share with friends!" : "Tap link sticker to send anonymous question"}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
