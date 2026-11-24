"use client";

import React, { useEffect, useState, use, Suspense } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { TellzaLogo } from "@/components/tellza-logo";
import { Sparkles, ArrowLeft, MessageSquare, ExternalLink, AlertCircle } from "lucide-react";

interface PublicAnswerItem {
  id: string;
  questionExcerpt: string;
  answerText: string;
  publishedAt: string;
}

function AnswersListContent({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const resolvedParams = use(params);
  const handle = resolvedParams.handle;

  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState("");
  const [answers, setAnswers] = useState<PublicAnswerItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadAnswers() {
      try {
        setLoading(true);
        const res = await fetch(`/api/u/${handle}`);
        if (!res.ok) throw new Error("Space not found");
        const json = await res.json();
        setDisplayName(json.displayName);
        setAnswers(json.publishedAnswers || []);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load answers");
      } finally {
        setLoading(false);
      }
    }
    loadAnswers();
  }, [handle]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-6 md:p-8 max-w-2xl mx-auto w-full">
      {/* Header */}
      <header className="flex items-center justify-between py-2 border-b border-border/40 mb-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <TellzaLogo size={36} showText textClassName="text-xl font-bold tracking-tight" />
          </Link>
          <Link href={`/u/${handle}`} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to @{handle}</span>
          </Link>
        </div>
        <ThemeToggle />
      </header>

      {/* Main Content */}
      <main className="flex-1 space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>Public Q&A Feed</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {displayName}’s Answers
          </h1>
          <p className="text-xs text-muted-foreground">
            Questions answered openly by @{handle}.
          </p>
        </div>

        {answers.length === 0 ? (
          <div className="py-16 text-center bg-card border border-dashed border-border rounded-2xl p-6 space-y-3">
            <MessageSquare className="w-8 h-8 text-muted-foreground/60 mx-auto" />
            <h3 className="text-sm font-bold text-foreground">No Published Answers Yet</h3>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              {displayName} has not published any public answers yet.
            </p>
            <Link href={`/u/${handle}`}>
              <Button size="sm" className="mt-2 text-xs">
                Ask the First Question
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {answers.map((ans) => (
              <div
                key={ans.id}
                className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground border-b border-border/40 pb-2">
                  <span>Anonymous Question</span>
                  <span>{new Date(ans.publishedAt).toLocaleDateString()}</span>
                </div>

                <p className="text-xs sm:text-sm text-foreground/80 italic font-medium">
                  "{ans.questionExcerpt}"
                </p>

                <div className="p-3.5 rounded-xl bg-secondary/40 border border-border/60 space-y-1">
                  <span className="text-[10px] font-mono text-primary uppercase font-bold block">
                    Answer:
                  </span>
                  <p className="text-sm font-semibold text-foreground leading-relaxed">
                    {ans.answerText}
                  </p>
                </div>

                <div className="flex items-center justify-end pt-1">
                  <Link
                    href={`/answers/${ans.id}`}
                    className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1"
                  >
                    <span>View share card</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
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

export default function AnswersListPage(props: {
  params: Promise<{ handle: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AnswersListContent {...props} />
    </Suspense>
  );
}
