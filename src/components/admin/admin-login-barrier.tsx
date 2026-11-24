"use client";

import React, { useState } from "react";
import { useAdmin } from "./admin-context";
import { motion, AnimatePresence } from "motion/react";
import { ShieldCheck, Key, Lock, ArrowRight, Loader2, Sparkles, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TellzaLogo } from "@/components/tellza-logo";

export function AdminLoginBarrier() {
  const { login } = useAdmin();
  const [key, setKey] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!key.trim()) return;
    setError(null);
    setSubmitting(true);
    const res = await login(key.trim());
    if (!res.success) {
      setError(res.error || "Authentication key invalid.");
    }
    setSubmitting(false);
  };

  const fillDefaultDevKey = () => {
    setKey("Tellza#Vault_9xK2!Ops-2026");
    setError(null);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 relative overflow-hidden">
      {/* Dynamic ambient backdrop */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-accent/15 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-md bg-card/80 backdrop-blur-2xl border border-border/80 rounded-3xl p-8 shadow-2xl relative z-10"
      >
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-4 text-primary relative">
            <ShieldCheck className="w-7 h-7" />
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-card animate-pulse" />
          </div>
          <div className="flex items-center gap-2 mb-1">
            <TellzaLogo size={36} showText textClassName="text-xl font-bold tracking-tight" />
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              OPS PORTAL
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Administrative Access
          </h1>
          <p className="text-xs text-muted-foreground mt-1 max-w-xs">
            Zero-knowledge platform operations, real-time telemetry & safety moderation suite.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground flex items-center justify-between">
              <span>Security Access Key</span>
              <span className="text-[10px] text-muted-foreground font-mono">HMAC SHA-256</span>
            </label>
            <div className="relative">
              <Key className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="password"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="Enter secret access token..."
                autoFocus
                className="w-full pl-10 pr-4 py-2.5 bg-secondary/50 border border-border/70 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all font-mono"
              />
            </div>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-xl p-3 flex items-center gap-2"
              >
                <Lock className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <Button
            type="submit"
            disabled={submitting || !key.trim()}
            className="w-full py-2.5 rounded-xl font-medium shadow-md shadow-primary/20 transition-all flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying Credentials...</span>
              </>
            ) : (
              <>
                <span>Unlock Control Center</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </form>

        <div className="mt-6 pt-6 border-t border-border/50 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={fillDefaultDevKey}
            className="text-[11px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-secondary/60"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Use default local ops key (`Tellza#Vault_9xK2!Ops-2026`)</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
