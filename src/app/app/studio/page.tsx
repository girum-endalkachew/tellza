"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { TellzaLogo } from "@/components/tellza-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { StudioView } from "@/components/dashboard/studio-view";
import { ArrowLeft } from "lucide-react";

function StudioContent() {
  const searchParams = useSearchParams();
  const initialHeadline = searchParams.get("headline") || undefined;
  const initialBody = searchParams.get("body") || undefined;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="h-14 border-b border-border/60 bg-card/60 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
          <div className="h-4 w-px bg-border/60" />
          <TellzaLogo size={28} showText textClassName="text-sm font-bold tracking-tight" />
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
        </div>
      </header>

      {/* Main Studio View */}
      <main className="flex-1 flex flex-col">
        <StudioView initialHeadline={initialHeadline} initialBody={initialBody} />
      </main>
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-xs font-mono text-muted-foreground">
          Loading Tellza Studio...
        </div>
      }
    >
      <StudioContent />
    </Suspense>
  );
}
