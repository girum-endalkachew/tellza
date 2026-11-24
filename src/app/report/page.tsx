"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TellzaLogo } from "@/components/tellza-logo";
import { ShieldAlert, ArrowLeft, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

function ReportFormContent() {
  const searchParams = useSearchParams();
  const initialType = (searchParams.get("type") as "space" | "message" | "answer" | "drop") || "space";
  const initialTarget = searchParams.get("target") || searchParams.get("id") || "";

  const [targetType, setTargetType] = useState<"space" | "message" | "answer" | "drop">(initialType);
  const [targetId, setTargetId] = useState(initialTarget);
  const [category, setCategory] = useState<"harassment" | "threats" | "spam" | "impersonation" | "other">("harassment");
  const [reason, setReason] = useState("");
  const [decryptedEvidence, setDecryptedEvidence] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          targetId: targetId.trim(),
          category,
          reason: reason.trim(),
          decryptedEvidence: decryptedEvidence.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit report.");
      }

      setSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="h-14 border-b border-border/60 bg-card/60 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-20">
        <Link
          href="/"
          className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <TellzaLogo size={32} />
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Tellza</span>
        </Link>
        <span className="font-semibold text-xs tracking-tight text-destructive flex items-center gap-1.5 uppercase font-mono">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Trust & Safety</span>
        </span>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto p-4 sm:p-6 md:p-8 flex flex-col justify-center">
        <div className="bg-card border border-border/70 rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-destructive/10 text-destructive mx-auto flex items-center justify-center mb-3">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Report Abuse or Violation</h1>
            <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
              We take safety, impersonation, and harassment seriously.
              Please provide context regarding the violation.
            </p>
          </div>

          {success ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-primary/20 text-primary mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-foreground">Report Submitted</h3>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-sm mx-auto">
                Thank you for helping keep the Tellza network safe. Our moderation system will review the report.
              </p>
              <div className="pt-2">
                <Link href="/">
                  <Button className="h-10 px-6 text-xs font-semibold rounded-xl bg-primary text-primary-foreground">
                    Return Home
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase font-mono tracking-wider">
                  Report Type
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(["space", "message", "answer", "drop"] as const).map((t) => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => setTargetType(t)}
                      className={`h-9 rounded-xl text-xs font-medium capitalize border transition-all cursor-pointer ${
                        targetType === t
                          ? "bg-primary text-primary-foreground border-primary font-semibold"
                          : "bg-secondary/40 text-muted-foreground border-border hover:bg-secondary"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase font-mono tracking-wider">
                  Target Handle / ID
                </label>
                <input
                  type="text"
                  required
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  placeholder="e.g. handle name or answer ID"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase font-mono tracking-wider">
                  Violation Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as "harassment" | "threats" | "spam" | "impersonation" | "other")}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring capitalize"
                >
                  <option value="harassment">Targeted Harassment or Bullying</option>
                  <option value="threats">Threats of Harm or Violence</option>
                  <option value="spam">Commercial Spam or Flooding</option>
                  <option value="impersonation">Deceptive Impersonation</option>
                  <option value="other">Other Community Guideline Breach</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase font-mono tracking-wider">
                  Reason & Details
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  maxLength={1000}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why this violates Tellza guidelines..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase font-mono tracking-wider">
                  Decrypted Evidence (Optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={4000}
                  value={decryptedEvidence}
                  onChange={(e) => setDecryptedEvidence(e.target.value)}
                  placeholder="If reporting a private message you decrypted, paste relevant snippet here..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none font-mono text-xs"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Because server messages are encrypted, moderators can only view content you voluntarily provide here.
                </p>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 text-xs font-semibold rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    "Submit Abuse Report"
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Loading report form...</div>}>
      <ReportFormContent />
    </Suspense>
  );
}
