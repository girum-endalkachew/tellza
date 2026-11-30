"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { soundEngine } from "@/lib/video/audio-synth";
import {
  Play,
  Pause,
  RotateCcw,
  Download,
  Volume2,
  VolumeX,
  Sparkles,
  CheckCircle2,
  Share2,
  Film,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const TOTAL_DURATION_SEC = 14.0;
const CANVAS_WIDTH = 1080;
const CANVAS_HEIGHT = 1920;

export function LaunchMotionVideo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportSuccess, setExportSuccess] = useState(false);

  const animationFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const soundTriggersRef = useRef<Set<string>>(new Set());

  // Particles state
  const particlesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; size: number; alpha: number; color: string }>>([]);

  const initParticles = useCallback(() => {
    const list = [];
    for (let i = 0; i < 70; i++) {
      list.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5 - 0.5,
        size: Math.random() * 4 + 1.5,
        alpha: Math.random() * 0.7 + 0.2,
        color: Math.random() > 0.4 ? "#3B82F6" : "#A855F7",
      });
    }
    particlesRef.current = list;
  }, []);

  useEffect(() => {
    initParticles();
  }, [initParticles]);

  const triggerSound = useCallback((id: string, fn: () => void) => {
    if (isMuted) return;
    if (!soundTriggersRef.current.has(id)) {
      soundTriggersRef.current.add(id);
      fn();
    }
  }, [isMuted]);

  // Main Canvas Render Frame
  const renderFrame = useCallback((ctx: CanvasRenderingContext2D, t: number) => {
    // Clear Background
    ctx.fillStyle = "#07080D";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle Radial Glow in Center
    const glow = ctx.createRadialGradient(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      50,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      900
    );
    glow.addColorStop(0, "rgba(29, 78, 216, 0.15)");
    glow.addColorStop(0.5, "rgba(88, 28, 135, 0.08)");
    glow.addColorStop(1, "rgba(7, 8, 13, 1)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Floating Particles
    particlesRef.current.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = CANVAS_WIDTH;
      if (p.x > CANVAS_WIDTH) p.x = 0;
      if (p.y < 0) p.y = CANVAS_HEIGHT;
      if (p.y > CANVAS_HEIGHT) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.shadowBlur = 10;
      ctx.shadowColor = p.color;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1.0;
    });

    // Sub-bass audio trigger on start
    if (t > 0.2 && t < 1.0) {
      triggerSound("start_bass", () => soundEngine.playBassDrop(80, 1.4));
    }

    // ==========================================
    // SCENE 1: (0.0s - 3.2s) - THE HOOK
    // ==========================================
    if (t < 3.5) {
      const sceneProgress = Math.min(1, t / 3.2);

      ctx.save();
      ctx.textAlign = "center";

      // Tagline Header
      ctx.font = "bold 32px monospace";
      ctx.fillStyle = "#60A5FA";
      ctx.letterSpacing = "6px";
      ctx.fillText("TELLZA • ZERO-KNOWLEDGE", CANVAS_WIDTH / 2, 540);

      // Kinetic Typography 1
      const scale1 = Math.min(1.2, 0.4 + sceneProgress * 0.9);
      ctx.save();
      ctx.translate(CANVAS_WIDTH / 2, 720);
      ctx.scale(scale1, scale1);
      ctx.font = "900 84px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "rgba(59, 130, 246, 0.8)";
      ctx.shadowBlur = 30;
      ctx.fillText("WHAT IF", 0, 0);
      ctx.restore();

      // Kinetic Typography 2 (slams in at 1.1s)
      if (t > 1.1) {
        triggerSound("hook_slam", () => soundEngine.playBassDrop(110, 0.8));
        const p2 = Math.min(1, (t - 1.1) / 0.5);
        ctx.save();
        ctx.translate(CANVAS_WIDTH / 2, 850);
        ctx.font = "900 92px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = "#38BDF8";
        ctx.shadowColor = "rgba(56, 189, 248, 0.9)";
        ctx.shadowBlur = 40;
        ctx.fillText("NOBODY KNEW", 0, 0);
        ctx.restore();
      }

      // Kinetic Typography 3 (slams in at 1.9s)
      if (t > 1.9) {
        triggerSound("hook_you", () => soundEngine.playWhoosh(0.3));
        ctx.save();
        ctx.translate(CANVAS_WIDTH / 2, 980);
        ctx.font = "900 96px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = "#F43F5E";
        ctx.shadowColor = "rgba(244, 63, 94, 0.8)";
        ctx.shadowBlur = 45;
        ctx.fillText("IT WAS YOU?", 0, 0);
        ctx.restore();
      }

      // Subtitle Badge
      if (t > 2.4) {
        ctx.font = "500 36px system-ui, sans-serif";
        ctx.fillStyle = "#94A3B8";
        ctx.fillText("Encrypted anonymous messaging.", CANVAS_WIDTH / 2, 1180);
      }

      ctx.restore();
    }

    // ==========================================
    // SCENE 2: (3.2s - 6.6s) - ANONYMOUS CONFESSION
    // ==========================================
    if (t >= 3.2 && t < 6.8) {
      const s2Time = t - 3.2;
      triggerSound("scene2_whoosh", () => soundEngine.playWhoosh(0.4));

      ctx.save();
      // 3D Perspective Tilt Card
      const cardY = 680 + Math.sin(s2Time * 2) * 12;
      const cardW = 900;
      const cardH = 560;
      const cardX = (CANVAS_WIDTH - cardW) / 2;

      // Card Background with glass border
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.strokeStyle = "rgba(59, 130, 246, 0.4)";
      ctx.lineWidth = 3;
      ctx.shadowColor = "rgba(59, 130, 246, 0.3)";
      ctx.shadowBlur = 50;

      // Draw Rounded Card
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 36);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Card Header
      ctx.textAlign = "left";
      ctx.font = "bold 32px monospace";
      ctx.fillStyle = "#38BDF8";
      ctx.fillText("🔒 tellza.me/u/alex", cardX + 60, cardY + 90);

      ctx.font = "500 26px system-ui";
      ctx.fillStyle = "#64748B";
      ctx.fillText("Anonymous Space • Send honest thoughts", cardX + 60, cardY + 140);

      // Dividing Line
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cardX + 60, cardY + 180);
      ctx.lineTo(cardX + cardW - 60, cardY + 180);
      ctx.stroke();

      // Typewriter Confession Message
      const fullText = "i've had a secret crush on you since high school and never told you...";
      const charCount = Math.floor(Math.min(fullText.length, s2Time * 24));
      const displayedText = fullText.slice(0, charCount);

      if (charCount > 0 && charCount < fullText.length && charCount % 4 === 0) {
        soundEngine.playClick(1400);
      }

      ctx.font = "italic 600 42px system-ui";
      ctx.fillStyle = "#F8FAFC";

      // Wrap text in card
      const words = displayedText.split(" ");
      let line = "";
      let yOffset = cardY + 270;
      for (const word of words) {
        const testLine = line + word + " ";
        const metrics = ctx.measureText(testLine);
        if (metrics.width > cardW - 120 && line !== "") {
          ctx.fillText(`"${line.trim()}"`, cardX + 60, yOffset);
          line = word + " ";
          yOffset += 60;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(`"${line.trim()}"`, cardX + 60, yOffset);

      // Lock Snap Badge at 5.5s
      if (s2Time > 2.3) {
        triggerSound("lock_snap", () => soundEngine.playLockSnap());
        ctx.fillStyle = "rgba(16, 185, 129, 0.15)";
        ctx.strokeStyle = "rgba(16, 185, 129, 0.5)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cardX + 60, cardY + cardH - 100, cardW - 120, 60, 20);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.font = "bold 26px monospace";
        ctx.fillStyle = "#10B981";
        ctx.fillText("✓ E2EE AES-256-GCM • ZERO IDENTITY TRACKED", cardX + cardW / 2, cardY + cardH - 62);
      }

      ctx.restore();
    }

    // ==========================================
    // SCENE 3: (6.6s - 11.2s) - THE MILESTONE DROP!
    // ==========================================
    if (t >= 6.6 && t < 11.4) {
      const s3Time = t - 6.6;

      // Heavy 808 Bass Impact Drop!
      if (s3Time < 0.2) {
        triggerSound("milestone_drop", () => soundEngine.playBassDrop(60, 2.0));
      }

      ctx.save();
      ctx.textAlign = "center";

      // Milestone Header Badge
      ctx.fillStyle = "rgba(245, 158, 11, 0.15)";
      ctx.strokeStyle = "rgba(245, 158, 11, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(CANVAS_WIDTH / 2 - 250, 360, 500, 70, 35);
      ctx.fill();
      ctx.stroke();

      ctx.font = "bold 30px monospace";
      ctx.fillStyle = "#FBBF24";
      ctx.fillText("🚀 FIRST WEEK MILESTONE", CANVAS_WIDTH / 2, 406);

      // Big Title
      ctx.font = "900 84px system-ui, sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("COMMUNITY IS LIVE", CANVAS_WIDTH / 2, 530);

      // Counter 1: 0 -> 25 Creators
      const target1 = 25;
      const count1 = Math.min(target1, Math.floor(Math.min(1, s3Time / 1.5) * target1));
      if (count1 < target1 && count1 > 0) {
        soundEngine.playClick(1000 + count1 * 30);
      }

      // Card 1
      const c1Y = 620;
      ctx.fillStyle = "rgba(30, 41, 59, 0.7)";
      ctx.strokeStyle = "rgba(59, 130, 246, 0.5)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(90, c1Y, CANVAS_WIDTH - 180, 280, 32);
      ctx.fill();
      ctx.stroke();

      ctx.font = "900 130px monospace";
      ctx.fillStyle = "#38BDF8";
      ctx.shadowColor = "rgba(56, 189, 248, 0.8)";
      ctx.shadowBlur = 25;
      ctx.fillText(`${count1}+`, CANVAS_WIDTH / 2, c1Y + 150);
      ctx.shadowBlur = 0;

      ctx.font = "bold 34px system-ui";
      ctx.fillStyle = "#94A3B8";
      ctx.fillText("CREATORS JOINED", CANVAS_WIDTH / 2, c1Y + 225);

      // Counter 2: 0 -> 75 Messages
      const target2 = 75;
      const count2 = Math.min(target2, Math.floor(Math.min(1, Math.max(0, s3Time - 0.8) / 1.5) * target2));
      if (count2 < target2 && count2 > 0) {
        soundEngine.playClick(1200 + count2 * 10);
      }

      // Card 2
      const c2Y = 960;
      ctx.fillStyle = "rgba(30, 41, 59, 0.7)";
      ctx.strokeStyle = "rgba(168, 85, 247, 0.5)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(90, c2Y, CANVAS_WIDTH - 180, 280, 32);
      ctx.fill();
      ctx.stroke();

      ctx.font = "900 130px monospace";
      ctx.fillStyle = "#C084FC";
      ctx.shadowColor = "rgba(192, 132, 252, 0.8)";
      ctx.shadowBlur = 25;
      ctx.fillText(`${count2}+`, CANVAS_WIDTH / 2, c2Y + 150);
      ctx.shadowBlur = 0;

      ctx.font = "bold 34px system-ui";
      ctx.fillStyle = "#94A3B8";
      ctx.fillText("ENCRYPTED MESSAGES RELAYED", CANVAS_WIDTH / 2, c2Y + 225);

      // Trust Footer
      if (s3Time > 2.5) {
        triggerSound("chime_trust", () => soundEngine.playChime(660));
        ctx.font = "bold 36px system-ui";
        ctx.fillStyle = "#10B981";
        ctx.fillText("🔒 ZERO LOGS • ZERO ACCOUNTS NEEDED", CANVAS_WIDTH / 2, 1340);
      }

      ctx.restore();
    }

    // ==========================================
    // SCENE 4: (11.2s - 14.0s) - OUTRO & CTA
    // ==========================================
    if (t >= 11.2) {
      triggerSound("outro_whoosh", () => soundEngine.playWhoosh(0.5));
      const s4Time = t - 11.2;

      ctx.save();
      ctx.textAlign = "center";

      // Logo Icon Circle
      ctx.fillStyle = "#1D4ED8";
      ctx.beginPath();
      ctx.arc(CANVAS_WIDTH / 2, 620, 90, 0, Math.PI * 2);
      ctx.shadowColor = "rgba(37, 99, 235, 0.8)";
      ctx.shadowBlur = 40;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.font = "900 80px system-ui";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("T", CANVAS_WIDTH / 2, 650);

      // Main CTA
      ctx.font = "900 86px system-ui, sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("TELLZA", CANVAS_WIDTH / 2, 810);

      ctx.font = "500 38px system-ui";
      ctx.fillStyle = "#94A3B8";
      ctx.fillText("Claim your handle before it's taken.", CANVAS_WIDTH / 2, 890);

      // Glowing Pill Button
      const btnW = 560;
      const btnH = 110;
      const btnX = (CANVAS_WIDTH - btnW) / 2;
      const btnY = 1000;

      ctx.fillStyle = "#2563EB";
      ctx.shadowColor = "rgba(37, 99, 235, 0.9)";
      ctx.shadowBlur = 50;
      ctx.beginPath();
      ctx.roundRect(btnX, btnY, btnW, btnH, 55);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.font = "bold 44px system-ui";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("tellza.me →", CANVAS_WIDTH / 2, btnY + 70);

      // Link in bio note
      ctx.font = "600 32px monospace";
      ctx.fillStyle = "#60A5FA";
      ctx.fillText("LINK IN BIO", CANVAS_WIDTH / 2, 1180);

      ctx.restore();
    }
  }, [triggerSound]);

  // Main Animation Loop
  useEffect(() => {
    let animId: number;

    const tick = (now: number) => {
      if (!startTimeRef.current) startTimeRef.current = now;
      const elapsed = (now - startTimeRef.current) / 1000;

      if (elapsed >= TOTAL_DURATION_SEC) {
        setIsPlaying(false);
        setCurrentTime(TOTAL_DURATION_SEC);
        return;
      }

      setCurrentTime(elapsed);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) renderFrame(ctx, elapsed);
      }

      animId = requestAnimationFrame(tick);
    };

    if (isPlaying) {
      startTimeRef.current = performance.now() - currentTime * 1000;
      animId = requestAnimationFrame(tick);
    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [isPlaying, currentTime, renderFrame]);

  // Handle Play/Pause
  const togglePlay = () => {
    if (currentTime >= TOTAL_DURATION_SEC) {
      soundTriggersRef.current.clear();
      setCurrentTime(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleRestart = () => {
    soundTriggersRef.current.clear();
    setCurrentTime(0);
    setIsPlaying(true);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) renderFrame(ctx, 0);
    }
  };

  // Render initial static frame on mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) renderFrame(ctx, 0);
    }
  }, [renderFrame]);

  // ==========================================
  // EXPORT TO DOWNLOADABLE VIDEO (WEBM / MP4)
  // ==========================================
  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsExporting(true);
    setIsPlaying(false);
    setExportProgress(0);
    setExportSuccess(false);
    soundTriggersRef.current.clear();

    try {
      const stream = canvas.captureStream(60);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 8000000, // 8 Mbps high quality
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `tellza-launch-milestone-${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        setIsExporting(false);
        setExportSuccess(true);
        setTimeout(() => setExportSuccess(false), 5000);
      };

      recorder.start();

      // Render frames offline at 60 FPS
      const totalFrames = Math.floor(TOTAL_DURATION_SEC * 60);
      const ctx = canvas.getContext("2d");

      for (let f = 0; f <= totalFrames; f++) {
        const t = (f / totalFrames) * TOTAL_DURATION_SEC;
        if (ctx) renderFrame(ctx, t);
        setExportProgress(Math.round((f / totalFrames) * 100));
        // Yield to browser
        await new Promise((r) => setTimeout(r, 16));
      }

      recorder.stop();
    } catch (err) {
      console.error("Export failed:", err);
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-6">
      {/* 9:16 Vertical Video Canvas Mockup Container */}
      <div className="relative w-full max-w-[360px] aspect-[9/16] rounded-3xl overflow-hidden border-2 border-primary/30 shadow-[0_0_50px_rgba(37,99,235,0.25)] bg-black">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="w-full h-full object-cover"
        />

        {/* Play overlay button when stopped */}
        {!isPlaying && !isExporting && (
          <div
            onClick={togglePlay}
            className="absolute inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center cursor-pointer group transition-all"
          >
            <div className="w-20 h-20 rounded-full bg-primary/90 text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
              <Play className="w-9 h-9 fill-white ml-1" />
            </div>
          </div>
        )}

        {/* Exporting progress overlay */}
        {isExporting && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center space-y-3 z-30 p-6 text-center">
            <Film className="w-10 h-10 text-primary animate-pulse" />
            <h4 className="text-base font-bold text-white">Rendering High-Quality 60FPS Video</h4>
            <div className="w-full bg-secondary rounded-full h-3 overflow-hidden">
              <div
                className="bg-primary h-full rounded-full transition-all duration-100"
                style={{ width: `${exportProgress}%` }}
              />
            </div>
            <span className="font-mono text-xs text-primary font-bold">{exportProgress}%</span>
            <p className="text-[11px] text-muted-foreground">Compiling frames and encoding video...</p>
          </div>
        )}

        {/* Bottom Time Bar on Video */}
        <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-white/20">
          <div
            className="h-full bg-primary transition-all duration-75"
            style={{ width: `${(currentTime / TOTAL_DURATION_SEC) * 100}%` }}
          />
        </div>
      </div>

      {/* Video Control Bar */}
      <div className="w-full max-w-[420px] p-4 rounded-2xl bg-card/80 border border-border/70 backdrop-blur-xl shadow-sm space-y-4">
        {/* Playback Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={togglePlay}
              disabled={isExporting}
              className="rounded-xl text-xs gap-1.5 border-border/80"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? "Pause" : "Play"}</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleRestart}
              disabled={isExporting}
              className="rounded-xl text-xs gap-1 text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const nextMuted = !isMuted;
                setIsMuted(nextMuted);
                soundEngine.enabled = !nextMuted;
              }}
              className="h-8 w-8 p-0 rounded-xl text-muted-foreground"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
            </Button>

            <span className="text-xs font-mono text-muted-foreground">
              {currentTime.toFixed(1)}s / {TOTAL_DURATION_SEC.toFixed(1)}s
            </span>
          </div>
        </div>

        {/* Download / Export Button */}
        <Button
          onClick={handleExportVideo}
          disabled={isExporting}
          className="w-full rounded-xl text-xs gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-11 shadow-sm cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{isExporting ? `Rendering Video (${exportProgress}%)...` : "Download Finished Video (Ready to Post)"}</span>
        </Button>

        {exportSuccess && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Video downloaded! Ready to upload to Instagram Reels / TikTok.</span>
          </div>
        )}
      </div>
    </div>
  );
}
