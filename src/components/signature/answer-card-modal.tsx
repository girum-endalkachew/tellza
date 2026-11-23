"use client";

import React, { useState } from "react";
import { Sparkles, X, Eye, Send, Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signCanonicalRequest } from "@/lib/crypto/keys";

interface AnswerCardModalProps {
  spaceId: string;
  signingPrivateKey: string;
  initialQuestion: string;
  isOpen: boolean;
  onClose: () => void;
  onPublished?: (answerId: string) => void;
}

export function AnswerCardModal({
  spaceId,
  signingPrivateKey,
  initialQuestion,
  isOpen,
  onClose,
  onPublished,
}: AnswerCardModalProps) {
  const [questionExcerpt, setQuestionExcerpt] = useState(initialQuestion);
  const [answerText, setAnswerText] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishedAnswerId, setPublishedAnswerId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionExcerpt.trim() || !answerText.trim()) return;

    setIsPublishing(true);
    setError(null);

    try {
      // 1. Get challenge nonce
      const chalRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId }),
      });
      const { nonce, timestamp } = await chalRes.json();

      // 2. Sign canonical publish payload
      const payload = {
        spaceId,
        action: "PUBLISH_ANSWER" as const,
        nonce,
        timestamp,
        details: {
          questionExcerpt: questionExcerpt.trim(),
          answerText: answerText.trim(),
        },
      };
      const signature = signCanonicalRequest(signingPrivateKey, payload);

      // 3. Post to publish endpoint
      const res = await fetch("/api/inbox/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId, signature, payload }),
      });

      if (!res.ok) throw new Error("Failed to publish answer");

      const data = await res.json();
      setPublishedAnswerId(data.answerId);
      if (onPublished) onPublished(data.answerId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to publish answer");
    } finally {
      setIsPublishing(false);
    }
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const answerUrl = `${origin}/answers/${publishedAnswerId}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(answerUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="font-bold text-sm text-foreground">Answer Card Creator</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-muted-foreground hover:text-foreground cursor-pointer rounded-md hover:bg-secondary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {publishedAnswerId ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center">
              <Check className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Answer Published!</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Your public answer card is live with its own permalink.
              </p>
            </div>

            <div className="flex items-center gap-2 max-w-sm mx-auto">
              <input
                type="text"
                readOnly
                value={answerUrl}
                className="w-full px-3 py-1.5 rounded-lg bg-input/40 border border-border text-xs font-mono text-foreground"
              />
              <Button onClick={handleCopyLink} size="sm" variant="outline" className="text-xs">
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <a
                href={`/answers/${publishedAnswerId}`}
                target="_blank"
                className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1"
              >
                <span>View Public Card</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <Button onClick={onClose} size="sm" className="text-xs">
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePublish} className="space-y-4">
            {error && (
              <div className="p-2.5 rounded-lg bg-destructive/10 text-destructive text-xs">
                {error}
              </div>
            )}

            {/* Question excerpt with redaction ability */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Question Excerpt</span>
                <span className="text-[10px] font-mono">You can edit or redact sensitive parts</span>
              </div>
              <textarea
                rows={2}
                maxLength={500}
                value={questionExcerpt}
                onChange={(e) => setQuestionExcerpt(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            {/* Answer text */}
            <div className="space-y-1">
              <span className="text-xs font-medium text-foreground block">Your Public Answer</span>
              <textarea
                required
                rows={4}
                maxLength={2000}
                placeholder="Write your public answer..."
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            {/* Live Social Card Preview */}
            <div className="p-4 rounded-xl bg-card border border-border text-foreground space-y-3 surface-card">
              <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                <span>CARD PREVIEW</span>
                <span className="text-primary font-bold">TELLZA</span>
              </div>
              <p className="text-xs font-semibold text-foreground/90 italic">
                "{questionExcerpt.slice(0, 100) || "Question text..."}"
              </p>
              <p className="text-sm font-extrabold text-primary leading-relaxed">
                {answerText || "Your answer will appear here..."}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose} className="h-9 text-xs rounded-xl">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isPublishing || !questionExcerpt.trim() || !answerText.trim()}
                className="h-9 text-xs rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5"
              >
                {isPublishing ? "Publishing..." : "Publish Answer Card"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
