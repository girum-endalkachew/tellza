"use client";

import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  ShieldAlert,
  ShieldCheck,
  Plus,
  Trash2,
  Key,
  Lock,
  Terminal,
  Activity,
  AlertTriangle,
  RefreshCw,
  Loader2,
  Globe,
  Sliders,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";

interface BlockedEntity {
  id: string;
  entityType: "ip" | "handle_pattern" | "user_agent";
  value: string;
  reason: string | null;
  createdBy: string;
  createdAt: string;
}

interface SecurityRules {
  rateLimitPerMinute: number;
  powDifficultyLevel: string;
  challengeTtlSeconds: number;
  encryptionStandard: string;
  ephemeralEnvelopeZeroKnowledge: boolean;
}

export default function AdminSecurityPage() {
  const [blockedEntities, setBlockedEntities] = useState<BlockedEntity[]>([]);
  const [rules, setRules] = useState<SecurityRules | null>(null);
  const [loading, setLoading] = useState(true);

  // New block form state
  const [entityType, setEntityType] = useState<"ip" | "handle_pattern">("ip");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSecurityData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/security`);
      if (res.ok) {
        const data = await res.json();
        setBlockedEntities(data.blockedEntities || []);
        setRules(data.rules || null);
      }
    } catch (err) {
      console.error("Failed to fetch security data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSecurityData();
  }, []);

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`${ADMIN_API_PATH}/security`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType,
          value: value.trim(),
          reason: reason.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to add block rule");
      }

      setValue("");
      setReason("");
      await fetchSecurityData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to add rule");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBlock = async (id: string) => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/security?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setBlockedEntities((prev) => prev.filter((b) => b.id !== id));
      }
    } catch (err) {
      console.error("Failed to delete block:", err);
    }
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-sky-500 font-bold uppercase">
              Perimeter Defense
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            Anti-Spam & Firewall Rules
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Configure traffic limits, ban abusive IP subnets, reserve handle patterns & inspect crypto policy.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchSecurityData}
          disabled={loading}
          className="rounded-xl text-xs gap-1.5 self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-primary" : ""}`} />
          <span>Refresh Rules</span>
        </Button>
      </div>

      {/* Grid: Rules Overview + Crypto Standards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="p-5 rounded-3xl bg-card/75 backdrop-blur-xl border border-border/75 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase">
            <Sliders className="w-4 h-4" />
            <span>Rate-Limiting Policy</span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs py-1.5 border-b border-border/40 font-mono">
              <span className="text-muted-foreground font-sans">Window Threshold</span>
              <span className="font-semibold">{rules?.rateLimitPerMinute || 30} req / min</span>
            </div>
            <div className="flex justify-between text-xs py-1.5 border-b border-border/40 font-mono">
              <span className="text-muted-foreground font-sans">Throttle Storage</span>
              <span className="font-semibold text-emerald-500">Distributed Redis</span>
            </div>
            <div className="flex justify-between text-xs py-1.5 font-mono">
              <span className="text-muted-foreground font-sans">Bot Challenge Guard</span>
              <span className="font-semibold text-sky-500">{rules?.powDifficultyLevel || "Adaptive"}</span>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-card/75 backdrop-blur-xl border border-border/75 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-purple-500 font-bold text-xs uppercase">
            <Key className="w-4 h-4" />
            <span>Cryptographic Guarantees</span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs py-1.5 border-b border-border/40 font-mono">
              <span className="text-muted-foreground font-sans">Key Exchange</span>
              <span className="font-semibold">X25519 (ECDH)</span>
            </div>
            <div className="flex justify-between text-xs py-1.5 border-b border-border/40 font-mono">
              <span className="text-muted-foreground font-sans">Authenticated Cipher</span>
              <span className="font-semibold">AES-256-GCM</span>
            </div>
            <div className="flex justify-between text-xs py-1.5 font-mono">
              <span className="text-muted-foreground font-sans">Zero Plaintext</span>
              <span className="font-semibold text-emerald-500">Enforced by Schema</span>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-card/75 backdrop-blur-xl border border-border/75 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-emerald-500 font-bold text-xs uppercase">
            <ShieldCheck className="w-4 h-4" />
            <span>Auth Challenge Security</span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs py-1.5 border-b border-border/40 font-mono">
              <span className="text-muted-foreground font-sans">Challenge Validity</span>
              <span className="font-semibold">{rules?.challengeTtlSeconds || 120}s Nonce TTL</span>
            </div>
            <div className="flex justify-between text-xs py-1.5 border-b border-border/40 font-mono">
              <span className="text-muted-foreground font-sans">Sign Algorithm</span>
              <span className="font-semibold">Ed25519 Canonical</span>
            </div>
            <div className="flex justify-between text-xs py-1.5 font-mono">
              <span className="text-muted-foreground font-sans">Replay Prevention</span>
              <span className="font-semibold text-emerald-500">Atomic Invalidation</span>
            </div>
          </div>
        </div>
      </div>

      {/* Add New Filter Rule Form */}
      <div className="p-6 rounded-3xl bg-card/75 backdrop-blur-xl border border-border/75 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Plus className="w-4 h-4 text-primary" />
          <span>Add Firewall Block / Pattern Filter</span>
        </h3>

        <form onSubmit={handleAddBlock} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">
              Rule Type
            </label>
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value as "ip" | "handle_pattern")}
              className="w-full bg-secondary/50 border border-border/70 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-primary/40 focus:outline-none"
            >
              <option value="ip">IP Address / CIDR</option>
              <option value="handle_pattern">Handle Regex / Pattern</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">
              Value to Block
            </label>
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={entityType === "ip" ? "e.g. 198.51.100.42" : "e.g. ^admin|^support"}
              className="w-full bg-secondary/50 border border-border/70 rounded-xl px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-primary/40 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">
              Moderation Reason
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Automated bot spam campaign"
              className="w-full bg-secondary/50 border border-border/70 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-primary/40 focus:outline-none"
            />
          </div>

          <Button
            type="submit"
            disabled={submitting || !value.trim()}
            className="w-full rounded-xl text-xs gap-1.5 h-9"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            <span>Deploy Rule</span>
          </Button>
        </form>

        {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
      </div>

      {/* Active Rules List */}
      <div className="bg-card/75 backdrop-blur-xl border border-border/75 rounded-3xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-border/50 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Active Blocklist Entries ({blockedEntities.length})
          </h3>
        </div>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
            <p className="text-xs text-muted-foreground font-mono">Loading firewall rules...</p>
          </div>
        ) : blockedEntities.length === 0 ? (
          <div className="py-16 text-center text-xs text-muted-foreground font-mono">
            No active block rules configured. All systems permissive.
          </div>
        ) : (
          <div className="divide-y divide-border/40 font-mono text-xs">
            {blockedEntities.map((entity) => (
              <div
                key={entity.id}
                className="p-4 flex items-center justify-between hover:bg-secondary/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-500 border border-rose-500/20 text-[10px] font-bold uppercase">
                    {entity.entityType}
                  </span>
                  <span className="font-semibold text-foreground">{entity.value}</span>
                  {entity.reason && (
                    <span className="text-muted-foreground text-[11px] font-sans">
                      — {entity.reason}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(entity.createdAt).toLocaleDateString()}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteBlock(entity.id)}
                    className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-lg"
                    title="Remove rule"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
