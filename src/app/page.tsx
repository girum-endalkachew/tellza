"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useVault } from "@/lib/vault/vault-context";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { TellzaLogo } from "@/components/tellza-logo";
import {
  ShieldCheck,
  KeyRound,
  ArrowRight,
  FolderInput,
  Lock,
  Sparkles,
  Inbox,
  AlertCircle,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  Wand2,
} from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const {
    status,
    spaces,
    activeSpace,
    hasPassphrase,
    error,
    createSpace,
    refreshVault,
    unlockVault,
    lockVault,
    switchSpace,
    restoreBackup,
    clearError,
  } = useVault();

  // Internal view modes: "main" | "create_flow" | "restore_flow" | "unlock_flow"
  const [viewMode, setViewMode] = useState<
    "main" | "create_flow" | "restore_flow" | "unlock_flow"
  >("main");

  // Create form state
  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [handleStatus, setHandleStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");
  const [vaultPassphrase, setVaultPassphrase] = useState("");
  const [showPassphraseInput, setShowPassphraseInput] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  React.useEffect(() => {
    const clean = handle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (viewMode !== "create_flow" || clean.length < 3) {
      setHandleStatus("idle");
      return;
    }
    setHandleStatus("checking");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/u/${encodeURIComponent(clean)}`);
        setHandleStatus(res.status === 404 ? "available" : res.ok ? "taken" : "idle");
      } catch {
        setHandleStatus("idle");
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [handle, viewMode]);

  // Unlock state
  const [unlockPass, setUnlockPass] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);

  // Restore state
  const [backupContent, setBackupContent] = useState("");
  const [restorePass, setRestorePass] = useState("");
  const [restoreError, setRestoreError] = useState<string | null>(null);

  // Auto-generate clean handle from display name
  const handleDisplayNameChange = (name: string) => {
    setDisplayName(name);
    if (!handle || handle === displayName.toLowerCase().replace(/[^a-z0-9_-]/g, "")) {
      const generated = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9_-]/g, "");
      setHandle(generated);
    }
  };

  const generateMemorableHandle = () => {
    const baseName = displayName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 12);

    const personalized = baseName
      ? [
          `its${baseName}`,
          `ask${baseName}`,
          `hey${baseName}`,
          `${baseName}irl`,
          `real${baseName}`,
          `unknown${baseName}`,
        ]
      : [];

    const curated = [
      "moonlight",
      "itsalex",
      "unknownjohn",
      "midnightowl",
      "velvetecho",
      "goldenhour",
      "silentstar",
      "lunarwave",
      "neonwhisper",
      "skylinevibe",
    ];

    const pool = [...personalized, ...curated].filter((item) => item !== handle);
    const pick = pool[Math.floor(Math.random() * pool.length)] || "moonlight";
    setHandle(pick);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanHandle = handle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    const cleanName = displayName.trim() || cleanHandle.charAt(0).toUpperCase() + cleanHandle.slice(1);

    if (!cleanHandle || cleanHandle.length < 3) {
      setFormError("Username must be at least 3 characters (letters, numbers, hyphens).");
      return;
    }

    try {
      setIsSubmitting(true);
      // Generate client-side keypairs silently
      const { generateSpaceIdentity } = await import("@/lib/crypto/keys");
      const { saveSpaceIdentity } = await import("@/lib/vault/indexeddb");
      const identity = generateSpaceIdentity(cleanHandle, cleanName);

      // Register space public keys with Supabase PostgreSQL
      const res = await fetch("/api/spaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: identity.spaceId,
          handle: identity.handle,
          displayName: identity.displayName,
          publicSigningKey: identity.signing.publicKey,
          publicEncryptionKey: identity.encryption.publicKey,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Username already taken or unavailable");
      }

      // Save full identity to local browser IndexedDB
      const pass = vaultPassphrase.trim() ? vaultPassphrase.trim() : undefined;
      await saveSpaceIdentity(identity, pass);

      // Synchronize in-memory vault state before routing
      await refreshVault(pass);
      await switchSpace(identity.spaceId);

      // Trigger the interactive tour for newly created space
      if (typeof window !== "undefined") {
        localStorage.setItem(`tellza_tour_pending_${identity.spaceId}`, "true");
      }

      router.push(`/app/${identity.spaceId}/inbox?tour=true`);
    } catch (err: unknown) {
      setIsSubmitting(false);
      setFormError(err instanceof Error ? err.message : "Failed to create your private space");
    }
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError(null);
    try {
      setIsSubmitting(true);
      const success = await unlockVault(unlockPass);
      setIsSubmitting(false);
      if (success) {
        setViewMode("main");
      } else {
        setUnlockError("Incorrect vault passphrase.");
      }
    } catch (err: unknown) {
      setIsSubmitting(false);
      setUnlockError(err instanceof Error ? err.message : "Failed to unlock vault");
    }
  };

  const handleRestoreSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRestoreError(null);
    if (!backupContent.trim()) {
      setRestoreError("Please upload or paste your .tellza encrypted backup file.");
      return;
    }
    if (!restorePass) {
      setRestoreError("Please enter your backup password.");
      return;
    }

    try {
      setIsSubmitting(true);
      const restored = await restoreBackup(backupContent.trim(), restorePass);
      setIsSubmitting(false);
      if (restored.length > 0) {
        router.push(`/app/${restored[0].spaceId}/inbox`);
      } else {
        setViewMode("main");
      }
    } catch (err: unknown) {
      setIsSubmitting(false);
      setRestoreError(err instanceof Error ? err.message : "Failed to restore backup");
    }
  };

  const handleFileDrop = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) setBackupContent(content);
    };
    reader.readAsText(file);
  };

  // Determine current active flow
  const currentView =
    viewMode !== "main"
      ? viewMode
      : status === "locked"
      ? "unlock_flow"
      : status === "unlocked" && activeSpace
      ? "unlocked_active"
      : "first_time";

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-6 md:p-8 max-w-5xl mx-auto w-full">
      {/* Product Top Header */}
      <header className="flex items-center justify-between py-2.5 border-b border-border/40 mb-8 sm:mb-12">
        <div className="flex items-center gap-2.5">
          <TellzaLogo size={46} showText textClassName="text-2xl font-bold tracking-tight" />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground hidden sm:inline">Appearance</span>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Product Entry Stage */}
      <main className="flex-1 flex flex-col justify-center items-center py-4">
        <AnimatePresence mode="wait">
          {/* STATE 1: FIRST-TIME VISITOR */}
          {currentView === "first_time" && (
            <motion.div
              key="first-time"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-xl mx-auto flex flex-col items-center text-center space-y-6"
            >
              {/* Mascot Hero Presence */}
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="relative cursor-pointer transition-transform hover:scale-105 active:scale-95 duration-200"
              >
                <TellzaLogo size={84} priority />
              </motion.div>

              {/* Category / Pre-heading */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-secondary/80 border border-border/80 text-xs font-mono font-medium tracking-wide text-primary uppercase">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>YOUR SPACE. YOUR RULES.</span>
              </div>

              {/* Core Hero Message */}
              <div className="space-y-3">
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground">
                  Say it. Stay unknown.
                </h1>
                <p className="text-lg sm:text-xl text-muted-foreground max-w-md mx-auto leading-relaxed">
                  A private space for receiving honest, anonymous messages.
                </p>
              </div>

              {/* 1-Click Fast Claim Form */}
              <form onSubmit={handleCreateSubmit} className="w-full max-w-md mx-auto space-y-3 pt-1">
                {formError && (
                  <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2 text-left">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}
                <div className="flex items-center rounded-2xl border-2 border-primary/20 bg-card/90 p-1.5 shadow-lg shadow-primary/5 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 transition-all">
                  <span className="pl-4 pr-1 text-xs sm:text-sm font-semibold text-muted-foreground select-none font-mono">
                    tellza.me/u/
                  </span>
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="yourname"
                    value={handle}
                    onChange={(e) => {
                      const val = e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "");
                      setHandle(val);
                      if (!displayName || displayName === handle) {
                        setDisplayName(val.charAt(0).toUpperCase() + val.slice(1));
                      }
                    }}
                    className="w-full bg-transparent py-2 px-1 text-sm sm:text-base font-semibold text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                  />
                  <Button
                    type="submit"
                    disabled={isSubmitting || !handle.trim()}
                    className="rounded-xl px-4 sm:px-5 h-10 sm:h-11 text-xs sm:text-sm font-semibold shrink-0 cursor-pointer shadow-md bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5"
                  >
                    {isSubmitting ? (
                      <span className="animate-pulse">Setting up...</span>
                    ) : (
                      <>
                        <span>Claim Link</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </Button>
                </div>

                <div className="flex items-center justify-between px-2 pt-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-primary" />
                    <span>100% Anonymous & Private</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setViewMode("restore_flow")}
                    className="hover:text-foreground underline underline-offset-4 cursor-pointer text-[11px]"
                  >
                    Restore from backup
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* STATE 2: CREATE SPACE STEP */}
          {currentView === "create_flow" && (
            <motion.div
              key="create-step"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-lg mx-auto bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm"
            >
              <div className="flex items-center justify-between mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("main");
                    setFormError(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              </div>

              <div className="space-y-1 mb-6">
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  Create your space
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Keys are generated inside your browser. No server ever sees your private key.
                </p>
              </div>

              {formError && (
                <div className="mb-5 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleCreateSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="displayName"
                    className="block text-xs font-medium text-foreground uppercase tracking-wider"
                  >
                    Display Name
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    required
                    placeholder="e.g. Alex"
                    value={displayName}
                    onChange={(e) => handleDisplayNameChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-input/40 border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    This will be visible to people visiting your messaging page.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="handle"
                      className="block text-xs font-medium text-foreground uppercase tracking-wider"
                    >
                      Username (Personal Inbox Link)
                    </label>
                    <button
                      type="button"
                      onClick={generateMemorableHandle}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>Generate username</span>
                    </button>
                  </div>

                  <div className="flex rounded-lg border border-border bg-input/40 overflow-hidden focus-within:ring-2 focus-within:ring-ring transition-all">
                    <span className="px-3 py-2.5 bg-secondary/50 text-muted-foreground font-mono text-xs flex items-center border-r border-border">
                      tellza.me/u/
                    </span>
                    <input
                      id="handle"
                      type="text"
                      required
                      placeholder="itsalex"
                      value={handle}
                      onChange={(e) =>
                        setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))
                      }
                      className="w-full px-3.5 py-2.5 bg-transparent text-foreground placeholder:text-muted-foreground font-mono text-xs focus:outline-none"
                    />
                  </div>

                  {/* Clickable Example Suggestions */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className="text-[11px] text-muted-foreground">Examples:</span>
                    {["itsalex", "unknownjohn", "moonlight"].map((example) => (
                      <button
                        key={example}
                        type="button"
                        onClick={() => setHandle(example)}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-mono border transition-colors cursor-pointer ${
                          handle === example
                            ? "bg-primary text-primary-foreground border-primary font-semibold"
                            : "bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground border-border/60"
                        }`}
                      >
                        @{example}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] text-muted-foreground">
                      Your username becomes your personal inbox link:{" "}
                      <span className="font-mono text-foreground">
                        tellza.me/u/{handle || "yourname"}
                      </span>
                    </p>
                    {handleStatus === "checking" && (
                      <span className="text-[11px] text-muted-foreground font-mono shrink-0">Checking...</span>
                    )}
                    {handleStatus === "available" && (
                      <span className="text-[11px] text-emerald-500 font-medium shrink-0">✓ Available</span>
                    )}
                    {handleStatus === "taken" && (
                      <span className="text-[11px] text-destructive font-medium shrink-0">Already taken</span>
                    )}
                  </div>
                </div>

                {/* Optional local password protection */}
                <div className="pt-2 border-t border-border/50">
                  <button
                    type="button"
                    onClick={() => setShowPassphraseInput(!showPassphraseInput)}
                    className="flex items-center justify-between w-full text-xs font-medium text-muted-foreground hover:text-foreground py-1 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Password Protection (Optional)</span>
                    </span>
                    <span className="text-[10px] uppercase font-mono text-primary">
                      {showPassphraseInput ? "Hide" : "Add protection"}
                    </span>
                  </button>

                  {showPassphraseInput && (
                    <div className="mt-2.5 space-y-1.5 bg-secondary/30 p-3 rounded-lg border border-border/60">
                      <input
                        type="password"
                        placeholder="Device password"
                        value={vaultPassphrase}
                        onChange={(e) => setVaultPassphrase(e.target.value)}
                        className="w-full px-3 py-2 rounded-md bg-background border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                      <p className="text-[10px] text-muted-foreground leading-normal">
                        Locks your space on this device. Save it safely — Tellza is zero-knowledge and cannot reset forgotten passwords.
                      </p>
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting || handleStatus === "taken"}
                  size="lg"
                  className="w-full h-11 text-sm font-medium rounded-xl cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center justify-center gap-2 mt-4"
                >
                  {isSubmitting ? (
                    <span>Setting up your space...</span>
                  ) : (
                    <>
                      <span>Open My Inbox</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </form>
            </motion.div>
          )}

          {/* STATE 3: RESTORE AN EXISTING SPACE */}
          {currentView === "restore_flow" && (
            <motion.div
              key="restore-step"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-lg mx-auto bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm"
            >
              <div className="flex items-center justify-between mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("main");
                    setRestoreError(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <span className="text-xs font-mono text-muted-foreground">Restore Space</span>
              </div>

              <div className="space-y-1 mb-6">
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  Restore an existing space
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Import your backup file to regain access to your private space.
                </p>
              </div>

              {restoreError && (
                <div className="mb-5 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{restoreError}</span>
                </div>
              )}

              <form onSubmit={handleRestoreSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-foreground uppercase tracking-wider">
                    Backup File (.tellza or JSON)
                  </label>
                  <div className="border border-dashed border-border rounded-xl p-4 text-center hover:border-primary/50 transition-colors bg-input/20">
                    <input
                      type="file"
                      accept=".tellza,.json"
                      onChange={handleFileDrop}
                      className="hidden"
                      id="backupFile"
                    />
                    <label
                      htmlFor="backupFile"
                      className="cursor-pointer text-xs flex flex-col items-center gap-1.5"
                    >
                      <FolderInput className="w-6 h-6 text-muted-foreground" />
                      <span className="font-medium text-foreground">
                        {backupContent ? "Backup loaded ready" : "Choose file or drag & drop here"}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {backupContent
                          ? `${backupContent.length} bytes loaded`
                          : "Tellza backup file"}
                      </span>
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="restorePass"
                    className="block text-xs font-medium text-foreground uppercase tracking-wider"
                  >
                    Backup Password
                  </label>
                  <input
                    id="restorePass"
                    type="password"
                    required
                    placeholder="Enter the password used for this backup"
                    value={restorePass}
                    onChange={(e) => setRestorePass(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  size="lg"
                  className="w-full h-11 text-sm font-medium rounded-xl cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <span>Restoring your space...</span>
                  ) : (
                    <>
                      <span>Restore Space</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </form>
            </motion.div>
          )}

          {/* STATE 4: LOCKED SPACE (Existing local identity) */}
          {currentView === "unlock_flow" && (
            <motion.div
              key="unlock-step"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-md mx-auto bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm text-center"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 text-primary mx-auto flex items-center justify-center mb-4">
                <Lock className="w-6 h-6" />
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-foreground mb-1">
                Unlock your private space
              </h2>
              <p className="text-xs text-muted-foreground mb-6">
                Your private space is secured on this device. Enter your password to view your inbox.
              </p>

              {unlockError && (
                <div className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center justify-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{unlockError}</span>
                </div>
              )}

              <form onSubmit={handleUnlockSubmit} className="space-y-4 text-left">
                <div className="space-y-1.5">
                  <input
                    type="password"
                    required
                    autoFocus
                    placeholder="Enter password"
                    value={unlockPass}
                    onChange={(e) => setUnlockPass(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  size="lg"
                  className="w-full h-11 text-sm font-medium rounded-xl cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <span>Unlocking...</span>
                  ) : (
                    <>
                      <span>Unlock Space</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-6 pt-4 border-t border-border/50 text-center">
                <button
                  type="button"
                  onClick={() => setViewMode("restore_flow")}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Forgot password? Restore from backup instead
                </button>
              </div>
            </motion.div>
          )}

          {/* STATE 5: ALREADY UNLOCKED (Go directly to inbox) */}
          {currentView === "unlocked_active" && activeSpace && (
            <motion.div
              key="unlocked-step"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-lg mx-auto bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-6"
            >
              {hasPassphrase && (
                <div className="flex items-center justify-end border-b border-border/50 pb-3">
                  <button
                    onClick={lockVault}
                    type="button"
                    className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Lock Space</span>
                  </button>
                </div>
              )}

              <div className="space-y-1">
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  Welcome back, {activeSpace.displayName}
                </h2>
                <p className="text-xs font-mono text-muted-foreground">
                  Public link: tellza.me/u/{activeSpace.handle}
                </p>
              </div>

              {/* Multiple Spaces Selector if available */}
              {spaces.length > 1 && (
                <div className="space-y-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider block">
                    Your Spaces ({spaces.length})
                  </span>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {spaces.map((s) => (
                      <button
                        key={s.spaceId}
                        type="button"
                        onClick={() => switchSpace(s.spaceId)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer border ${
                          s.spaceId === activeSpace.spaceId
                            ? "bg-primary/10 border-primary/30 text-foreground font-semibold"
                            : "bg-secondary/40 border-border/60 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <div>
                          <div>{s.displayName}</div>
                          <div className="font-mono text-[10px] text-muted-foreground">
                            /u/{s.handle}
                          </div>
                        </div>
                        {s.spaceId === activeSpace.spaceId && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Primary Actions */}
              <div className="space-y-2.5 pt-2">
                <Button
                  onClick={() => router.push(`/app/${activeSpace.spaceId}/inbox`)}
                  size="lg"
                  className="w-full h-12 text-sm font-medium rounded-xl cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
                >
                  <Inbox className="w-4 h-4" />
                  <span>Go directly to inbox</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    onClick={() => setViewMode("create_flow")}
                    variant="outline"
                    className="flex-1 h-10 text-xs font-medium rounded-xl cursor-pointer border-border/80 text-foreground hover:bg-secondary/60"
                  >
                    <span>Create another space</span>
                  </Button>
                  <Button
                    onClick={() => router.push(`/u/${activeSpace.handle}`)}
                    variant="ghost"
                    className="flex-1 h-10 text-xs font-medium rounded-xl cursor-pointer text-muted-foreground hover:text-foreground"
                  >
                    <span>View public page</span>
                    <ChevronRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Product Footer / Security Assertion */}
      <footer className="py-6 text-center border-t border-border/30 mt-8 sm:mt-12 space-y-2">
        <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground flex-wrap">
          <Link href="/privacy" className="hover:text-foreground hover:underline transition-colors">
            Privacy Policy
          </Link>
          <span>·</span>
          <Link href="/terms" className="hover:text-foreground hover:underline transition-colors">
            Terms of Service
          </Link>
          <span>·</span>
          <Link href="/safety" className="hover:text-foreground hover:underline transition-colors">
            Safety Center
          </Link>
          <span>·</span>
          <Link href="/report" className="hover:text-foreground hover:underline transition-colors">
            Report Abuse
          </Link>
        </div>
        <p className="text-[11px] text-muted-foreground font-mono">
          Private by design · Zero accounts · Zero tracking · Client-side encrypted
        </p>
      </footer>
    </div>
  );
}
