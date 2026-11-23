"use client";

import React, { useState, useEffect } from "react";
import { useVault } from "@/lib/vault/vault-context";
import { signCanonicalRequest } from "@/lib/crypto/keys";
import { Button } from "@/components/ui/button";
import { User, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export default function ProfileSettingsPage() {
  const { activeSpace, status } = useVault();
  const isLocked = status === "locked";

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (activeSpace) {
      setDisplayName(activeSpace.displayName || "");
      // Fetch initial bio from public profile
      fetch(`/api/u/${activeSpace.handle}`)
        .then((r) => r.json())
        .then((data) => {
          if (data && data.profile) {
            setDisplayName(data.profile.displayName || activeSpace.displayName);
            setBio(data.profile.bio || "");
          }
        })
        .catch(() => {});
    }
  }, [activeSpace]);

  if (!activeSpace) {
    return (
      <div className="py-12 text-center text-muted-foreground text-sm">
        No active space found. Please unlock or create an identity.
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) {
      setError("Please unlock your local vault before making changes.");
      return;
    }
    setError(null);
    setSuccess(false);
    setLoading(true);

    try {
      // 1. Fetch challenge nonce
      const challengeRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId }),
      });
      const challengeData = await challengeRes.json();
      if (!challengeRes.ok) {
        throw new Error(challengeData.error || "Failed to fetch security challenge.");
      }

      // 2. Build signed payload
      const payload = {
        spaceId: activeSpace.spaceId,
        action: "UPDATE_SETTINGS" as const,
        nonce: challengeData.nonce,
        timestamp: Date.now(),
        details: {
          displayName: displayName.trim(),
          bio: bio.trim(),
        },
      };

      const signature = signCanonicalRequest(
        activeSpace.signing.privateKey,
        payload
      );

      // 3. Post to API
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
        throw new Error(resData.error || "Failed to update profile settings.");
      }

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
          <User className="w-5 h-5 text-primary" />
          <span>Public Profile</span>
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Customize how your space appears to anonymous senders visiting your link.
        </p>
      </div>

      {success && (
        <div className="p-3.5 rounded-xl bg-[#D9FF3A]/10 border border-[#D9FF3A]/30 text-foreground text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
          <span>Profile changes cryptographically signed and saved.</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase font-mono tracking-wider">
            Public Handle
          </label>
          <div className="px-3.5 py-2.5 rounded-xl bg-muted/40 border border-border text-muted-foreground text-xs font-mono select-all">
            tellza.vercel.app/u/{activeSpace.handle}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Handles are permanently bound to your public signing key and cannot be renamed.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase font-mono tracking-wider">
            Display Name
          </label>
          <input
            type="text"
            required
            maxLength={50}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="e.g. Girum Endalkachew"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase font-mono tracking-wider">
            Bio / Description
          </label>
          <textarea
            rows={3}
            maxLength={280}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            placeholder="e.g. Ask me anything about product, engineering, or security. All messages are encrypted."
          />
          <div className="text-[11px] text-muted-foreground text-right mt-1 font-mono">
            {bio.length}/280
          </div>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            disabled={loading}
            className="h-10 px-6 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                <span>Signing & Saving...</span>
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
