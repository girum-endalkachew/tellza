"use client";

import React, { useState, useEffect } from "react";
import { useVault } from "@/lib/vault/vault-context";
import { signCanonicalRequest } from "@/lib/crypto/keys";
import { Button } from "@/components/ui/button";
import { Shield, CheckCircle2, AlertCircle, Loader2, PauseCircle, PlayCircle, Eye, EyeOff } from "lucide-react";

export default function PrivacySettingsPage() {
  const { activeSpace, status } = useVault();
  const isLocked = status === "locked";

  const [acceptsMessages, setAcceptsMessages] = useState(true);
  const [showAnswers, setShowAnswers] = useState(true);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (activeSpace) {
      fetch(`/api/u/${activeSpace.handle}`)
        .then((r) => r.json())
        .then((data) => {
          if (data && data.profile) {
            setAcceptsMessages(data.profile.acceptsMessages ?? true);
            setShowAnswers(data.profile.showAnswers ?? true);
          }
        })
        .catch(() => {});
    }
  }, [activeSpace]);

  if (!activeSpace) {
    return (
      <div className="py-12 text-center text-muted-foreground text-sm">
        No active space found.
      </div>
    );
  }

  const handleUpdate = async (field: "acceptsMessages" | "showAnswers", value: boolean) => {
    if (isLocked) {
      setError("Please unlock your local vault before making changes.");
      return;
    }
    setError(null);
    setSuccess(false);
    setLoading(true);

    try {
      const challengeRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId }),
      });
      const challengeData = await challengeRes.json();
      if (!challengeRes.ok) {
        throw new Error(challengeData.error || "Failed to fetch security challenge.");
      }

      const payload = {
        spaceId: activeSpace.spaceId,
        action: "UPDATE_SETTINGS" as const,
        nonce: challengeData.nonce,
        timestamp: Date.now(),
        details: {
          [field]: value,
        },
      };

      const signature = signCanonicalRequest(
        activeSpace.signing.privateKey,
        payload
      );

      const res = await fetch("/api/inbox/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: activeSpace.spaceId,
          signature,
          payload,
        }),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.error || "Failed to update privacy settings.");
      }

      if (field === "acceptsMessages") setAcceptsMessages(value);
      if (field === "showAnswers") setShowAnswers(value);

      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary" />
          <span>Privacy & Inflow Controls</span>
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Cryptographically enforced access control and broadcast boundaries.
        </p>
      </div>

      {success && (
        <div className="p-3.5 rounded-xl bg-[#D9FF3A]/10 border border-[#D9FF3A]/30 text-foreground text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
          <span>Privacy preferences updated on the network.</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Toggle 1: Accept Messages */}
        <div className="p-4 rounded-xl bg-card border border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-semibold text-foreground flex items-center gap-2">
              {acceptsMessages ? (
                <PlayCircle className="w-4 h-4 text-[#D9FF3A]" />
              ) : (
                <PauseCircle className="w-4 h-4 text-amber-500" />
              )}
              <span>Message Inflow</span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                  acceptsMessages
                    ? "bg-[#D9FF3A]/10 text-primary border border-[#D9FF3A]/30"
                    : "bg-amber-500/10 text-amber-500 border border-amber-500/30"
                }`}
              >
                {acceptsMessages ? "ACTIVE" : "PAUSED"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              When paused, visitors to your public link cannot submit new encrypted messages.
              Existing messages remain in your inbox.
            </p>
          </div>

          <Button
            type="button"
            disabled={loading}
            onClick={() => handleUpdate("acceptsMessages", !acceptsMessages)}
            variant={acceptsMessages ? "outline" : "default"}
            className="shrink-0 h-9 text-xs font-semibold rounded-xl cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : acceptsMessages ? (
              "Pause Inflow"
            ) : (
              "Resume Inflow"
            )}
          </Button>
        </div>

        {/* Toggle 2: Show Public Answers */}
        <div className="p-4 rounded-xl bg-card border border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-semibold text-foreground flex items-center gap-2">
              {showAnswers ? (
                <Eye className="w-4 h-4 text-primary" />
              ) : (
                <EyeOff className="w-4 h-4 text-muted-foreground" />
              )}
              <span>Public Q&A Feed</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                {showAnswers ? "VISIBLE" : "HIDDEN"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Display published answer cards on your public profile feed (`/u/{activeSpace.handle}/answers`).
            </p>
          </div>

          <Button
            type="button"
            disabled={loading}
            onClick={() => handleUpdate("showAnswers", !showAnswers)}
            variant="outline"
            className="shrink-0 h-9 text-xs font-semibold rounded-xl cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : showAnswers ? (
              "Hide Feed"
            ) : (
              "Show Feed"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
