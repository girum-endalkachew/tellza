"use client";

import React from "react";
import Link from "next/link";
import { LaunchMotionVideo } from "@/components/video/launch-motion-video";
import { ArrowLeft, Sparkles, Flame, Film, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LaunchVideoPage() {
  return (
    <div className="min-h-screen bg-[#07080D] text-foreground p-6 sm:p-10 flex flex-col items-center">
      {/* Top Nav */}
      <div className="w-full max-w-4xl flex items-center justify-between mb-8">
        <Link href="/">
          <Button variant="ghost" size="sm" className="rounded-xl text-xs gap-1.5 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Tellza</span>
          </Button>
        </Link>

        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-mono text-muted-foreground">Automated Motion Studio</span>
        </div>
      </div>

      {/* Hero Header */}
      <div className="text-center space-y-2 max-w-xl mx-auto mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Week 1 Milestone Launch Video</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Ready-to-Post Motion Edit
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Celebrating 25 Creators & 75 Encrypted Messages in 9:16 vertical format. Click play to preview with sound, or export directly to MP4/WebM with zero editing required.
        </p>
      </div>

      {/* The 9:16 Motion Edit Player & Download Engine */}
      <LaunchMotionVideo />

      {/* Social Media Posting Guide Cards */}
      <div className="w-full max-w-xl mt-12 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
        <div className="p-4 rounded-2xl bg-card/60 border border-border/70 backdrop-blur-md space-y-1.5">
          <div className="flex items-center gap-2 text-primary font-bold text-xs">
            <Film className="w-4 h-4" />
            <span>Format & Resolution</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Exports at high-resolution <strong>1080 × 1920 (9:16)</strong> at 60 FPS, optimized for TikTok, Instagram Reels, and YouTube Shorts.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-card/60 border border-border/70 backdrop-blur-md space-y-1.5">
          <div className="flex items-center gap-2 text-purple-400 font-bold text-xs">
            <Flame className="w-4 h-4" />
            <span>Viral Sound Tip</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            When uploading to Reels or TikTok, select any trending phonk, ambient synth, or beat-drop audio to maximize reach!
          </p>
        </div>
      </div>
    </div>
  );
}
