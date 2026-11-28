"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Palette, Sparkles, Sliders, Smartphone, Square, Check, Eye } from "lucide-react";

interface ThemePreset {
  id: string;
  name: string;
  desc: string;
  bgGradient: string;
  cardBg: string;
  accent: string;
  border: string;
  textColor: string;
  quoteColor: string;
}

export function ThemeStudioWidget() {
  const presets: ThemePreset[] = [
    {
      id: "midnight",
      name: "Midnight Obsidian",
      desc: "Ultra-dark OLED blacks with electric cyan accents",
      bgGradient: "from-zinc-950 via-slate-950 to-black",
      cardBg: "bg-zinc-900/90 border-cyan-500/30",
      accent: "text-cyan-400",
      border: "border-cyan-500/40",
      textColor: "text-zinc-100",
      quoteColor: "text-zinc-400",
    },
    {
      id: "cyberpunk",
      name: "Cyberpunk Velvet",
      desc: "Deep amethyst neon with hot violet borders",
      bgGradient: "from-purple-950 via-indigo-950 to-black",
      cardBg: "bg-purple-950/80 border-fuchsia-500/30",
      accent: "text-fuchsia-400",
      border: "border-fuchsia-500/40",
      textColor: "text-purple-100",
      quoteColor: "text-purple-300",
    },
    {
      id: "ocean",
      name: "Ocean Glassmorphism",
      desc: "Deep aqua sea tones with translucent frost",
      bgGradient: "from-sky-950 via-blue-950 to-slate-950",
      cardBg: "bg-blue-900/60 border-sky-400/30",
      accent: "text-sky-400",
      border: "border-sky-400/40",
      textColor: "text-sky-100",
      quoteColor: "text-sky-300",
    },
    {
      id: "aurora",
      name: "Aurora Borealis",
      desc: "Ethereal emerald greens and northern sky mint",
      bgGradient: "from-emerald-950 via-teal-950 to-black",
      cardBg: "bg-emerald-950/70 border-emerald-400/30",
      accent: "text-emerald-400",
      border: "border-emerald-400/40",
      textColor: "text-emerald-100",
      quoteColor: "text-emerald-300",
    },
    {
      id: "minimal",
      name: "Clean Monochrome",
      desc: "High-contrast editorial typography and stark borders",
      bgGradient: "from-zinc-900 to-black",
      cardBg: "bg-zinc-900/90 border-zinc-700",
      accent: "text-white",
      border: "border-zinc-500",
      textColor: "text-white",
      quoteColor: "text-zinc-400",
    },
  ];

  const [activeTheme, setActiveTheme] = useState<ThemePreset>(presets[0]);
  const [aspectRatio, setAspectRatio] = useState<"story" | "square">("story");
  const [previewQuestion, setPreviewQuestion] = useState(
    "What was the most challenging technical decision you had to make building Tellza?"
  );
  const [previewAnswer, setPreviewAnswer] = useState(
    "Designing the zero-knowledge ephemeral cryptographic envelopes where even the database administrators cannot decrypt any inbox message."
  );
  const [authorHandle, setAuthorHandle] = useState("founder");

  return (
    <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
            <Palette className="w-4 h-4 text-primary" />
            Social Card Preset & Theme Studio
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Design, preview, and test viral social cards and visual tokens
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/40 border border-border/50 text-xs font-mono self-start sm:self-auto">
          <button
            onClick={() => setAspectRatio("story")}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg transition-all ${
              aspectRatio === "story"
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Story (9:16)</span>
          </button>
          <button
            onClick={() => setAspectRatio("square")}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg transition-all ${
              aspectRatio === "square"
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Square className="w-3.5 h-3.5" />
            <span>Square (1:1)</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Controls & Theme Selectors (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="space-y-2">
            <label className="text-[11px] font-mono uppercase text-muted-foreground block">
              Available Visual Presets:
            </label>
            <div className="space-y-2">
              {presets.map((p) => {
                const isSelected = activeTheme.id === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setActiveTheme(p)}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between ${
                      isSelected
                        ? "border-primary bg-primary/10 shadow-xs"
                        : "border-border/40 bg-muted/20 hover:bg-muted/40"
                    }`}
                  >
                    <div>
                      <span className="font-semibold text-xs text-foreground block">
                        {p.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {p.desc}
                      </span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-primary shrink-0 ml-2" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-border/40 text-xs">
            <div>
              <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                Author Handle:
              </label>
              <input
                type="text"
                value={authorHandle}
                onChange={(e) => setAuthorHandle(e.target.value)}
                placeholder="handle"
                className="w-full px-3 py-1.5 rounded-xl bg-secondary/50 border border-border text-foreground font-mono text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                Test Question Excerpt:
              </label>
              <textarea
                rows={2}
                value={previewQuestion}
                onChange={(e) => setPreviewQuestion(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl bg-secondary/50 border border-border text-foreground text-xs resize-none focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                Test Answer Excerpt:
              </label>
              <textarea
                rows={3}
                value={previewAnswer}
                onChange={(e) => setPreviewAnswer(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl bg-secondary/50 border border-border text-foreground text-xs resize-none focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </div>

        {/* Right: Live Interactive Card Canvas (7 cols) */}
        <div className="lg:col-span-7 flex items-center justify-center p-6 rounded-2xl bg-muted/30 border border-border/40 min-h-[460px]">
          <motion.div
            layout
            className={`relative rounded-3xl p-6 shadow-2xl overflow-hidden border ${activeTheme.border} bg-gradient-to-br ${activeTheme.bgGradient} flex flex-col justify-between transition-all duration-300 ${
              aspectRatio === "story"
                ? "w-[280px] h-[480px]"
                : "w-[340px] h-[340px]"
            }`}
          >
            {/* Top Branding & Author Pill */}
            <div className="flex items-center justify-between">
              <span className={`text-[10px] font-mono tracking-widest uppercase font-black ${activeTheme.accent}`}>
                TELLZA
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 backdrop-blur-md font-mono text-white/90 border border-white/15">
                @{authorHandle}
              </span>
            </div>

            {/* Question Bubble */}
            <div className={`p-4 rounded-2xl backdrop-blur-md border ${activeTheme.cardBg} space-y-1.5 my-auto`}>
              <span className="text-[9px] font-mono uppercase tracking-wider text-muted-foreground block">
                Anonymous Question
              </span>
              <p className={`text-xs font-semibold leading-relaxed ${activeTheme.textColor}`}>
                &ldquo;{previewQuestion}&rdquo;
              </p>
            </div>

            {/* Answer Excerpt */}
            <div className="space-y-1.5">
              <span className={`text-[10px] font-mono uppercase tracking-wider ${activeTheme.accent} font-bold block`}>
                Answer
              </span>
              <p className={`text-xs leading-relaxed ${activeTheme.textColor} line-clamp-4`}>
                {previewAnswer}
              </p>
            </div>

            {/* Bottom Footer */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[9px] font-mono text-white/50">
              <span>tellza.co/u/{authorHandle}</span>
              <span>Encrypted Q&A</span>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
