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
  | "mint_gold"
  | "peach_petal"
  | "magenta_soda"
  | "butter_glow"
  | "magenta_crown"
  | "lilac_crown"
  | "cobalt_whisper"
  | "tangerine_eclipse"
  | "sage_petal"
  | "salmon_gold"
  | "apricot_crush"
  | "rose_velvet"
  | "olive_rave"
  | "azure_soda";

export type AspectRatio = "story" | "square" | "landscape";
export type FontStyle = "sans" | "serif" | "mono";
export type FrameShape = "rounded" | "squircle" | "brutalist" | "polaroid";

export interface PresetConfig {
  name: string;
  category: "Pastel" | "Vibrant" | "Deep";
  bgClass: string;
  bgGradient: string;
  cardBg: string;
  textColor: string;
  subColor: string;
  accentColor: string;
  badgeBg: string;
  canvasBg: string;
  canvasGradient: [string, string, string, string];
  canvasCardBg: string;
  canvasCardBorder: string;
  canvasText: string;
  canvasSubText: string;
  isDark: boolean;
}

export function WaveOverlay() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none select-none overflow-hidden"
    >
      <svg
        viewBox="0 0 400 500"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          <filter id="tellza-wave-outer" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <filter id="tellza-wave-mid" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id="tellza-wave-core" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
          <linearGradient id="tellza-wave-grad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
            <stop offset="45%" stopColor="rgba(255,255,255,0.85)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.35)" />
          </linearGradient>
        </defs>
        {/* Wide soft silk-fold aura */}
        <path
          d="M -20 340 C 110 315, 220 165, 420 135"
          fill="none"
          stroke="url(#tellza-wave-grad)"
          strokeWidth="30"
          filter="url(#tellza-wave-outer)"
          opacity="0.55"
        />
        {/* Mid feathered ridge */}
        <path
          d="M -20 340 C 110 315, 220 165, 420 135"
          fill="none"
          stroke="url(#tellza-wave-grad)"
          strokeWidth="12"
          filter="url(#tellza-wave-mid)"
          opacity="0.72"
        />
        {/* Soft inner sheen */}
        <path
          d="M -20 340 C 110 315, 220 165, 420 135"
          fill="none"
          stroke="url(#tellza-wave-grad)"
          strokeWidth="4"
          filter="url(#tellza-wave-core)"
          opacity="0.85"
        />
      </svg>
      {/* Subtle matte grain texture */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.06] mix-blend-overlay"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="tellza-matte-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#tellza-matte-grain)" />
      </svg>
    </div>
  );
}

export function drawGlowingWave(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  const drawCurve = () => {
    ctx.beginPath();
    ctx.moveTo(-width * 0.05, height * 0.68);
    ctx.bezierCurveTo(
      width * 0.28,
      height * 0.63,
      width * 0.55,
      height * 0.33,
      width * 1.05,
      height * 0.27
    );
    ctx.stroke();
  };

  ctx.save();
  // Layer 1: Wide diffused silk-fold aura
  ctx.filter = `blur(${Math.round(width * 0.024)}px)`;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.36)";
  ctx.lineWidth = Math.max(24, width * 0.042);
  drawCurve();

  // Layer 2: Mid feathered ridge
  ctx.filter = `blur(${Math.round(width * 0.01)}px)`;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
  ctx.lineWidth = Math.max(10, width * 0.016);
  drawCurve();

  // Layer 3: Soft inner sheen
  ctx.filter = `blur(${Math.round(width * 0.0035)}px)`;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
  ctx.lineWidth = Math.max(4, width * 0.006);
  drawCurve();
  ctx.restore();
}

export const PRESET_STYLES: Record<Preset, PresetConfig> = {
  mint_gold: {
    name: "Mint Gold",
    category: "Pastel",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #FFF7FD 0%, #A2BEDF 36%, #509380 72%, #5E5844 100%)",
    cardBg: "bg-white/65 backdrop-blur-xl border-white/80 shadow-xl",
    textColor: "text-[#2C2A21]",
    subColor: "text-[#4A4637]",
    accentColor: "#509380",
    badgeBg: "bg-[#509380]/15 text-[#2C2A21] border-[#509380]/30",
    canvasBg: "#A2BEDF",
    canvasGradient: ["#FFF7FD", "#A2BEDF", "#509380", "#5E5844"],
    canvasCardBg: "rgba(255, 255, 255, 0.72)",
    canvasCardBorder: "rgba(255, 255, 255, 0.9)",
    canvasText: "#2C2A21",
    canvasSubText: "#4A4637",
    isDark: false,
  },
  peach_petal: {
    name: "Peach Petal",
    category: "Pastel",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #FFE6DA 0%, #FFCB76 36%, #C9CD8D 72%, #A0C69C 100%)",
    cardBg: "bg-white/65 backdrop-blur-xl border-white/80 shadow-xl",
    textColor: "text-[#1E3A2F]",
    subColor: "text-[#3B594C]",
    accentColor: "#E08E26",
    badgeBg: "bg-[#FFCB76]/25 text-[#1E3A2F] border-[#E08E26]/30",
    canvasBg: "#FFCB76",
    canvasGradient: ["#FFE6DA", "#FFCB76", "#C9CD8D", "#A0C69C"],
    canvasCardBg: "rgba(255, 255, 255, 0.72)",
    canvasCardBorder: "rgba(255, 255, 255, 0.9)",
    canvasText: "#1E3A2F",
    canvasSubText: "#3B594C",
    isDark: false,
  },
  magenta_soda: {
    name: "Magenta Soda",
    category: "Vibrant",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #F9CFFF 0%, #FF7ED9 36%, #E55B94 72%, #AF3549 100%)",
    cardBg: "bg-white/65 backdrop-blur-xl border-white/80 shadow-xl",
    textColor: "text-[#4A0E24]",
    subColor: "text-[#701D3B]",
    accentColor: "#AF3549",
    badgeBg: "bg-[#AF3549]/15 text-[#4A0E24] border-[#AF3549]/30",
    canvasBg: "#FF7ED9",
    canvasGradient: ["#F9CFFF", "#FF7ED9", "#E55B94", "#AF3549"],
    canvasCardBg: "rgba(255, 255, 255, 0.72)",
    canvasCardBorder: "rgba(255, 255, 255, 0.9)",
    canvasText: "#4A0E24",
    canvasSubText: "#701D3B",
    isDark: false,
  },
  butter_glow: {
    name: "Butter Glow",
    category: "Vibrant",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #D9F800 0%, #D2C300 36%, #C79D00 72%, #A97100 100%)",
    cardBg: "bg-white/65 backdrop-blur-xl border-white/80 shadow-xl",
    textColor: "text-[#2E2200]",
    subColor: "text-[#4D3A00]",
    accentColor: "#A97100",
    badgeBg: "bg-[#A97100]/15 text-[#2E2200] border-[#A97100]/30",
    canvasBg: "#D2C300",
    canvasGradient: ["#D9F800", "#D2C300", "#C79D00", "#A97100"],
    canvasCardBg: "rgba(255, 255, 255, 0.74)",
    canvasCardBorder: "rgba(255, 255, 255, 0.9)",
    canvasText: "#2E2200",
    canvasSubText: "#4D3A00",
    isDark: false,
  },
  magenta_crown: {
    name: "Magenta Crown",
    category: "Deep",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #2A0F49 0%, #53226E 36%, #85488E 72%, #BA61AC 100%)",
    cardBg: "bg-black/35 backdrop-blur-xl border-white/20 shadow-2xl",
    textColor: "text-white",
    subColor: "text-purple-100/85",
    accentColor: "#E89CE0",
    badgeBg: "bg-white/15 text-white border-white/25",
    canvasBg: "#53226E",
    canvasGradient: ["#2A0F49", "#53226E", "#85488E", "#BA61AC"],
    canvasCardBg: "rgba(18, 8, 34, 0.48)",
    canvasCardBorder: "rgba(255, 255, 255, 0.22)",
    canvasText: "#ffffff",
    canvasSubText: "#f3e8ff",
    isDark: true,
  },
  lilac_crown: {
    name: "Lilac Crown",
    category: "Deep",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #6E86C3 0%, #66609C 36%, #5E2A83 72%, #4A0C4A 100%)",
    cardBg: "bg-black/35 backdrop-blur-xl border-white/20 shadow-2xl",
    textColor: "text-white",
    subColor: "text-indigo-100/85",
    accentColor: "#A5B4FC",
    badgeBg: "bg-white/15 text-white border-white/25",
    canvasBg: "#66609C",
    canvasGradient: ["#6E86C3", "#66609C", "#5E2A83", "#4A0C4A"],
    canvasCardBg: "rgba(18, 12, 38, 0.48)",
    canvasCardBorder: "rgba(255, 255, 255, 0.22)",
    canvasText: "#ffffff",
    canvasSubText: "#e0e7ff",
    isDark: true,
  },
  cobalt_whisper: {
    name: "Cobalt Whisper",
    category: "Pastel",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #FFEBE8 0%, #E3D2F8 36%, #5AD3FF 72%, #92B393 100%)",
    cardBg: "bg-white/65 backdrop-blur-xl border-white/80 shadow-xl",
    textColor: "text-[#132A2E]",
    subColor: "text-[#2E4F54]",
    accentColor: "#0284C7",
    badgeBg: "bg-[#5AD3FF]/20 text-[#132A2E] border-[#0284C7]/30",
    canvasBg: "#E3D2F8",
    canvasGradient: ["#FFEBE8", "#E3D2F8", "#5AD3FF", "#92B393"],
    canvasCardBg: "rgba(255, 255, 255, 0.72)",
    canvasCardBorder: "rgba(255, 255, 255, 0.9)",
    canvasText: "#132A2E",
    canvasSubText: "#2E4F54",
    isDark: false,
  },
  tangerine_eclipse: {
    name: "Tangerine Eclipse",
    category: "Deep",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #090200 0%, #3D1E00 36%, #733B00 72%, #A06A31 100%)",
    cardBg: "bg-black/40 backdrop-blur-xl border-white/20 shadow-2xl",
    textColor: "text-white",
    subColor: "text-amber-100/80",
    accentColor: "#F59E0B",
    badgeBg: "bg-white/15 text-amber-200 border-white/20",
    canvasBg: "#3D1E00",
    canvasGradient: ["#090200", "#3D1E00", "#733B00", "#A06A31"],
    canvasCardBg: "rgba(12, 6, 2, 0.55)",
    canvasCardBorder: "rgba(255, 255, 255, 0.2)",
    canvasText: "#ffffff",
    canvasSubText: "#fde68a",
    isDark: true,
  },
  sage_petal: {
    name: "Sage Petal",
    category: "Pastel",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #E6FFEE 0%, #AAFBCF 36%, #ACE3BB 72%, #A5C5A9 100%)",
    cardBg: "bg-white/65 backdrop-blur-xl border-white/80 shadow-xl",
    textColor: "text-[#183324]",
    subColor: "text-[#2F543F]",
    accentColor: "#15803D",
    badgeBg: "bg-[#15803D]/15 text-[#183324] border-[#15803D]/25",
    canvasBg: "#AAFBCF",
    canvasGradient: ["#E6FFEE", "#AAFBCF", "#ACE3BB", "#A5C5A9"],
    canvasCardBg: "rgba(255, 255, 255, 0.72)",
    canvasCardBorder: "rgba(255, 255, 255, 0.9)",
    canvasText: "#183324",
    canvasSubText: "#2F543F",
    isDark: false,
  },
  salmon_gold: {
    name: "Salmon Gold",
    category: "Deep",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #FFF5EF 0%, #F0A88C 36%, #BF6849 72%, #6A402F 100%)",
    cardBg: "bg-black/30 backdrop-blur-xl border-white/25 shadow-2xl",
    textColor: "text-white",
    subColor: "text-orange-50/85",
    accentColor: "#FDBA74",
    badgeBg: "bg-white/15 text-white border-white/25",
    canvasBg: "#BF6849",
    canvasGradient: ["#FFF5EF", "#F0A88C", "#BF6849", "#6A402F"],
    canvasCardBg: "rgba(35, 16, 10, 0.45)",
    canvasCardBorder: "rgba(255, 255, 255, 0.25)",
    canvasText: "#ffffff",
    canvasSubText: "#ffedd5",
    isDark: true,
  },
  apricot_crush: {
    name: "Apricot Crush",
    category: "Vibrant",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #FFD39B 0%, #FFBC82 36%, #F9A200 72%, #E88600 100%)",
    cardBg: "bg-white/65 backdrop-blur-xl border-white/80 shadow-xl",
    textColor: "text-[#3D2200]",
    subColor: "text-[#5C3600]",
    accentColor: "#C25E00",
    badgeBg: "bg-[#C25E00]/15 text-[#3D2200] border-[#C25E00]/30",
    canvasBg: "#FFBC82",
    canvasGradient: ["#FFD39B", "#FFBC82", "#F9A200", "#E88600"],
    canvasCardBg: "rgba(255, 255, 255, 0.72)",
    canvasCardBorder: "rgba(255, 255, 255, 0.9)",
    canvasText: "#3D2200",
    canvasSubText: "#5C3600",
    isDark: false,
  },
  rose_velvet: {
    name: "Rose Velvet",
    category: "Deep",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #BD6797 0%, #9B4066 36%, #7A1A4C 72%, #4B0929 100%)",
    cardBg: "bg-black/35 backdrop-blur-xl border-white/20 shadow-2xl",
    textColor: "text-white",
    subColor: "text-pink-100/85",
    accentColor: "#F9A8D4",
    badgeBg: "bg-white/15 text-white border-white/25",
    canvasBg: "#9B4066",
    canvasGradient: ["#BD6797", "#9B4066", "#7A1A4C", "#4B0929"],
    canvasCardBg: "rgba(28, 4, 16, 0.48)",
    canvasCardBorder: "rgba(255, 255, 255, 0.22)",
    canvasText: "#ffffff",
    canvasSubText: "#fce7f3",
    isDark: true,
  },
  olive_rave: {
    name: "Olive Rave",
    category: "Vibrant",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #00AD6C 0%, #00B96F 36%, #00CA7E 72%, #00CF85 100%)",
    cardBg: "bg-white/70 backdrop-blur-xl border-white/85 shadow-xl",
    textColor: "text-[#052E1C]",
    subColor: "text-[#0B4A2E]",
    accentColor: "#047857",
    badgeBg: "bg-[#047857]/15 text-[#052E1C] border-[#047857]/30",
    canvasBg: "#00B96F",
    canvasGradient: ["#00AD6C", "#00B96F", "#00CA7E", "#00CF85"],
    canvasCardBg: "rgba(255, 255, 255, 0.78)",
    canvasCardBorder: "rgba(255, 255, 255, 0.92)",
    canvasText: "#052E1C",
    canvasSubText: "#0B4A2E",
    isDark: false,
  },
  azure_soda: {
    name: "Azure Soda",
    category: "Vibrant",
    bgClass: "",
    bgGradient: "linear-gradient(145deg, #0073B5 0%, #008FEF 36%, #6EBFFF 72%, #BCDCFF 100%)",
    cardBg: "bg-white/70 backdrop-blur-xl border-white/85 shadow-xl",
    textColor: "text-[#072B47]",
    subColor: "text-[#13466E]",
    accentColor: "#0073B5",
    badgeBg: "bg-[#0073B5]/15 text-[#072B47] border-[#0073B5]/30",
    canvasBg: "#008FEF",
    canvasGradient: ["#0073B5", "#008FEF", "#6EBFFF", "#BCDCFF"],
    canvasCardBg: "rgba(255, 255, 255, 0.78)",
    canvasCardBorder: "rgba(255, 255, 255, 0.92)",
    canvasText: "#072B47",
    canvasSubText: "#13466E",
    isDark: false,
  },
};

export const PRESET_SWATCHES: Record<Preset, string> = {
  mint_gold: "linear-gradient(135deg, #FFF7FD 0%, #A2BEDF 35%, #509380 70%, #5E5844 100%)",
  peach_petal: "linear-gradient(135deg, #FFE6DA 0%, #FFCB76 35%, #C9CD8D 70%, #A0C69C 100%)",
  magenta_soda: "linear-gradient(135deg, #F9CFFF 0%, #FF7ED9 35%, #E55B94 70%, #AF3549 100%)",
  butter_glow: "linear-gradient(135deg, #D9F800 0%, #D2C300 35%, #C79D00 70%, #A97100 100%)",
  magenta_crown: "linear-gradient(135deg, #2A0F49 0%, #53226E 35%, #85488E 70%, #BA61AC 100%)",
  lilac_crown: "linear-gradient(135deg, #6E86C3 0%, #66609C 35%, #5E2A83 70%, #4A0C4A 100%)",
  cobalt_whisper: "linear-gradient(135deg, #FFEBE8 0%, #E3D2F8 35%, #5AD3FF 70%, #92B393 100%)",
  tangerine_eclipse: "linear-gradient(135deg, #090200 0%, #3D1E00 35%, #733B00 70%, #A06A31 100%)",
  sage_petal: "linear-gradient(135deg, #E6FFEE 0%, #AAFBCF 35%, #ACE3BB 70%, #A5C5A9 100%)",
  salmon_gold: "linear-gradient(135deg, #FFF5EF 0%, #F0A88C 35%, #BF6849 70%, #6A402F 100%)",
  apricot_crush: "linear-gradient(135deg, #FFD39B 0%, #FFBC82 35%, #F9A200 70%, #E88600 100%)",
  rose_velvet: "linear-gradient(135deg, #BD6797 0%, #9B4066 35%, #7A1A4C 70%, #4B0929 100%)",
  olive_rave: "linear-gradient(135deg, #00AD6C 0%, #00B96F 35%, #00CA7E 70%, #00CF85 100%)",
  azure_soda: "linear-gradient(135deg, #0073B5 0%, #008FEF 35%, #6EBFFF 70%, #BCDCFF 100%)",
};

export const ALL_PRESETS: Preset[] = [
  "mint_gold",
  "peach_petal",
  "magenta_soda",
  "butter_glow",
  "magenta_crown",
  "lilac_crown",
  "cobalt_whisper",
  "tangerine_eclipse",
  "sage_petal",
  "salmon_gold",
  "apricot_crush",
  "rose_velvet",
  "olive_rave",
  "azure_soda",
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

  const [preset, setPreset] = useState<Preset>("mint_gold");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("story");
  const [fontStyle, setFontStyle] = useState<FontStyle>("sans");
  const [frameShape, setFrameShape] = useState<FrameShape>("rounded");

  // Custom photo background & themes extension state
  const [bgMode, setBgMode] = useState<"preset" | "photo">("preset");
  const [presetCategory, setPresetCategory] = useState<"All" | "Pastel" | "Vibrant" | "Deep">("All");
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
    setPreset("mint_gold");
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
      grad.addColorStop(0.36, currentPreset.canvasGradient[1]);
      grad.addColorStop(0.72, currentPreset.canvasGradient[2]);
      grad.addColorStop(1, currentPreset.canvasGradient[3]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      drawGlowingWave(ctx, width, height);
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
                    {(["All", "Pastel", "Vibrant", "Deep"] as const).map((cat) => (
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
              background: bgMode === "photo" && customBgImage ? undefined : currentPreset.bgGradient,
            }}
          >
            {/* Glowing Wave Line Overlay for Preset Themes */}
            {!(bgMode === "photo" && customBgImage) && <WaveOverlay />}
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
