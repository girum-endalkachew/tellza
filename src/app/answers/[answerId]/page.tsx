"use client";

import React, { useEffect, useState, use, Suspense } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sparkles, Share2, Copy, Check, ArrowRight, ShieldCheck, AlertCircle } from "lucide-react";

interface AnswerData {
  id: string;
  questionExcerpt: string;
  answerText: string;
  publishedAt: string;
  handle: string;
  displayName: string;
}

function AnswerContent({
  params,
}: {
  params: Promise<{ answerId: string }>;
}) {
  const resolvedParams = use(params);
  const answerId = resolvedParams.answerId;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AnswerData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadAnswer() {
      try {
        setLoading(true);
        const res = await fetch(`/api/answers/${answerId}`);
        if (!res.ok) throw new Error("Answer not found");
        const json = await res.json();
        setData(json);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load answer");
      } finally {
        setLoading(false);
      }
    }
    loadAnswer();
  }, [answerId]);

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
        <AlertCircle className="w-10 h-10 text-destructive mb-3" />
        <h1 className="text-xl font-bold text-foreground">Answer Not Available</h1>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm">
          This answer card does not exist or has been unpublished by the author.
        </p>
        <Link href="/" className="mt-4 text-xs text-primary font-medium hover:underline">
          Return to Tellza
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-6 md:p-8 max-w-xl mx-auto w-full">
      {/* Header */}
      <header className="flex items-center justify-between py-2 border-b border-border/40 mb-8">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-[#2563EB] flex items-center justify-center shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
          </div>
          <span className="font-semibold text-lg text-foreground font-mono">tellza</span>
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center space-y-6">
        {/* High-Contrast Social Share Card */}
        <div className="rounded-2xl bg-card border border-border p-6 sm:p-8 shadow-xl text-foreground space-y-6 surface-card">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
              <span className="font-bold text-foreground">{data.displayName}</span>
              <span>(@{data.handle})</span>
            </div>
            <span>{new Date(data.publishedAt).toLocaleDateString()}</span>
          </div>

          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-muted/40 border border-border">
              <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block mb-1">
                Anonymous Question
              </span>
              <p className="text-sm sm:text-base font-semibold text-foreground leading-relaxed italic">
                "{data.questionExcerpt}"
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-mono text-primary uppercase tracking-wider block">
                Answer:
              </span>
              <p className="text-lg sm:text-xl font-extrabold text-primary leading-relaxed">
                {data.answerText}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border text-[11px] font-mono text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              <span>Verified Space Owner</span>
            </span>
            <span>tellza.me</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Button
              onClick={handleCopy}
              variant="outline"
              className="flex-1 h-10 text-xs font-medium rounded-xl border-border/80 text-foreground flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Copied Link!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Share Answer</span>
                </>
              )}
            </Button>
            <Link href={`/u/${data.handle}`} className="flex-1">
              <Button className="w-full h-10 text-xs font-medium rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center gap-1.5 cursor-pointer">
                <span>Ask {data.displayName} a Question</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center border-t border-border/30 mt-8">
        <p className="text-xs text-muted-foreground font-mono">
          Tellza · Say it. Stay unknown.
        </p>
      </footer>
    </div>
  );
}

export default function AnswerPage(props: {
  params: Promise<{ answerId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AnswerContent {...props} />
    </Suspense>
  );
}
