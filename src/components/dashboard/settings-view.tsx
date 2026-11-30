"use client";

import React, { useState, useEffect } from "react";
import { useVault } from "@/lib/vault/vault-context";
import { signCanonicalRequest } from "@/lib/crypto/keys";
import { Button } from "@/components/ui/button";
import {
  User,
  Shield,
  Key,
  Download,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Loader2,
  EyeOff,
  Eye,
  Lock,
  RefreshCw,
  Trash2,
} from "lucide-react";

type SettingsTab = "profile" | "privacy" | "security" | "backup";

export function SettingsView() {
  const { activeSpace, status, spaces, exportBackup } = useVault();
  const isLocked = status === "locked";
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");

  // Profile Form state
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Privacy state
  const [isPaused, setIsPaused] = useState(false);
  const [allowPrivateReplies, setAllowPrivateReplies] = useState(true);
  const [privacyLoading, setPrivacyLoading] = useState(false);
  const [privacySuccess, setPrivacySuccess] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | null>(null);

  // Security & Copy state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Backup state
  const [backupPassword, setBackupPassword] = useState("");
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupDownloaded, setBackupDownloaded] = useState(false);

  useEffect(() => {
    if (activeSpace) {
      setDisplayName(activeSpace.displayName || "");
      // Fetch public profile settings
      fetch(`/api/u/${activeSpace.handle}`)
        .then((r) => r.json())
        .then((data) => {
          if (data) {
            const profileDisplayName = data.displayName || data.profile?.displayName;
            const profileBio = data.bio !== undefined ? data.bio : data.profile?.bio;
            if (profileDisplayName) setDisplayName(profileDisplayName);
            if (profileBio !== undefined) setBio(profileBio);
            if (data.isPaused !== undefined) {
              setIsPaused(data.isPaused);
            } else if (data.acceptsMessages !== undefined) {
              setIsPaused(!data.acceptsMessages);
            }
          }
        })
        .catch(() => {});
    }
  }, [activeSpace]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSpace || isLocked) {
      setProfileError("Please unlock your local vault before saving.");
      return;
    }

    try {
      setProfileLoading(true);
      setProfileError(null);
      setProfileSuccess(false);

      const challengeRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId }),
      });
      const { nonce } = await challengeRes.json();

      const payload = {
        spaceId: activeSpace.spaceId,
        action: "UPDATE_SETTINGS" as const,
        nonce,
        timestamp: Date.now(),
        details: {
          displayName: displayName.trim(),
          bio: bio.trim(),
        },
      };

      const signature = signCanonicalRequest(activeSpace.signing.privateKey, payload);

      const res = await fetch("/api/inbox/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId, signature, payload }),
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to update profile");
      }

      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePrivacySave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSpace || isLocked) {
      setPrivacyError("Please unlock your local vault before saving.");
      return;
    }

    try {
      setPrivacyLoading(true);
      setPrivacyError(null);
      setPrivacySuccess(false);

      const challengeRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId }),
      });
      const { nonce } = await challengeRes.json();

      const payload = {
        spaceId: activeSpace.spaceId,
        action: "UPDATE_SETTINGS" as const,
        nonce,
        timestamp: Date.now(),
        details: {
          isPaused,
          acceptsMessages: !isPaused,
          allowPrivateReplies,
        },
      };

      const signature = signCanonicalRequest(activeSpace.signing.privateKey, payload);

      const res = await fetch("/api/inbox/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId: activeSpace.spaceId, signature, payload }),
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to save privacy settings");
      }

      setPrivacySuccess(true);
      setTimeout(() => setPrivacySuccess(false), 3000);
    } catch (err: unknown) {
      setPrivacyError(err instanceof Error ? err.message : "Failed to update privacy");
    } finally {
      setPrivacyLoading(false);
    }
  };

  const handleDownloadBackup = async () => {
    if (!activeSpace) return;
    try {
      setBackupLoading(true);
      const backupJson = await exportBackup(backupPassword || "tellza-default-key");

      const blob = new Blob([backupJson], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tellza-vault-backup-${activeSpace.handle}-${Date.now()}.tellza`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setBackupDownloaded(true);
      setTimeout(() => setBackupDownloaded(false), 3000);
    } catch (err) {
      console.error("Backup export failed:", err);
    } finally {
      setBackupLoading(false);
    }
  };

  if (!activeSpace) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center text-muted-foreground text-sm">
        No active cryptographic space loaded.
      </div>
    );
  }

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.ElementType }> = [
    { id: "profile", label: "Public Profile", icon: User },
    { id: "privacy", label: "Privacy & Controls", icon: Shield },
    { id: "security", label: "Security & Keys", icon: Key },
    { id: "backup", label: "Save Backup", icon: Download },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-6 max-w-4xl w-full mx-auto">
      {/* Header */}
      <div className="border-b border-border/60 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="text-xs text-muted-foreground">
          Manage your public space, privacy controls, and backup file.
        </p>

        {/* Subtabs */}
        <div className="flex items-center gap-1 mt-4 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: PROFILE */}
      {activeTab === "profile" && (
        <form onSubmit={handleProfileSave} className="space-y-5">
          <div className="p-5 rounded-2xl bg-card/60 border border-border/60 space-y-4 backdrop-blur-xs">
            <h2 className="text-sm font-semibold text-foreground">Profile Information</h2>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={40}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Tellza Link</label>
              <div className="flex items-center px-3.5 py-2 rounded-xl bg-secondary/40 border border-border text-xs font-mono text-muted-foreground">
                <span>tellza.me/u/</span>
                <span className="text-foreground font-semibold">{activeSpace.handle}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Bio / Description</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                maxLength={160}
                placeholder="Write a brief prompt or introduction..."
                className="w-full px-3.5 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              />
            </div>

            {profileError && (
              <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs flex items-center gap-2 border border-destructive/20">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            {profileSuccess && (
              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2 border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Profile saved and cryptographically published!</span>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <Button
                type="submit"
                disabled={profileLoading}
                className="rounded-full px-5 h-9 text-xs font-semibold cursor-pointer"
              >
                {profileLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save Changes"}
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 2: PRIVACY */}
      {activeTab === "privacy" && (
        <form onSubmit={handlePrivacySave} className="space-y-5">
          <div className="p-5 rounded-2xl bg-card/60 border border-border/60 space-y-4 backdrop-blur-xs">
            <h2 className="text-sm font-semibold text-foreground">Message Reception Controls</h2>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-secondary/30 border border-border/50">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-foreground">Pause Incoming Messages</div>
                <div className="text-[11px] text-muted-foreground">
                  Temporarily disable new submissions to your public profile link.
                </div>
              </div>
              <input
                type="checkbox"
                checked={isPaused}
                onChange={(e) => setIsPaused(e.target.checked)}
                className="w-4 h-4 rounded text-primary focus:ring-ring cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-secondary/30 border border-border/50">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-foreground">Enable Private Replies</div>
                <div className="text-[11px] text-muted-foreground">
                  Allow senders to generate a local session token to read your encrypted private reply.
                </div>
              </div>
              <input
                type="checkbox"
                checked={allowPrivateReplies}
                onChange={(e) => setAllowPrivateReplies(e.target.checked)}
                className="w-4 h-4 rounded text-primary focus:ring-ring cursor-pointer"
              />
            </div>

            {privacyError && (
              <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs flex items-center gap-2 border border-destructive/20">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{privacyError}</span>
              </div>
            )}

            {privacySuccess && (
              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2 border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Privacy settings updated!</span>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <Button
                type="submit"
                disabled={privacyLoading}
                className="rounded-full px-5 h-9 text-xs font-semibold cursor-pointer"
              >
                {privacyLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save Settings"}
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: SECURITY & KEYS */}
      {activeTab === "security" && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl bg-card/60 border border-border/60 space-y-4 backdrop-blur-xs">
            <h2 className="text-sm font-semibold text-foreground">100% Private & Anonymous</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your private space is secured with client-side encryption. Nobody—not even Tellza servers—can read your messages.
            </p>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">Public Space ID</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(activeSpace.signing.publicKey, "signing_pub")}
                  className="text-primary hover:underline flex items-center gap-1 text-[11px] cursor-pointer"
                >
                  {copiedKey === "signing_pub" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === "signing_pub" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <div className="p-3 rounded-xl bg-secondary/50 font-mono text-[11px] text-muted-foreground break-all border border-border/50 select-all">
                {activeSpace.signing.publicKey}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">Encryption Key</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(activeSpace.encryption.publicKey, "enc_pub")}
                  className="text-primary hover:underline flex items-center gap-1 text-[11px] cursor-pointer"
                >
                  {copiedKey === "enc_pub" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === "enc_pub" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <div className="p-3 rounded-xl bg-secondary/50 font-mono text-[11px] text-muted-foreground break-all border border-border/50 select-all">
                {activeSpace.encryption.publicKey}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: VAULT BACKUP */}
      {activeTab === "backup" && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl bg-card/60 border border-border/60 space-y-4 backdrop-blur-xs">
            <h2 className="text-sm font-semibold text-foreground">Save Backup File</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Because Tellza does not use passwords or email accounts, your private backup file is how
              you transfer or restore your space on a new device.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Optional Password Protection
              </label>
              <input
                type="password"
                placeholder="Set an optional password for this backup..."
                value={backupPassword}
                onChange={(e) => setBackupPassword(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {backupDownloaded && (
              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2 border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Backup file saved to your device!</span>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <Button
                type="button"
                onClick={handleDownloadBackup}
                disabled={backupLoading}
                className="rounded-full px-5 h-9 text-xs font-semibold gap-1.5 cursor-pointer"
              >
                {backupLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Backup File</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
