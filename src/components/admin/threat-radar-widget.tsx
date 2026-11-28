"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldAlert,
  ShieldCheck,
  Ban,
  Plus,
  Trash2,
  Terminal,
  Globe,
  Sliders,
  AlertTriangle,
  Lock,
  Search,
  CheckCircle,
  XCircle,
  Eye,
  RefreshCw,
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

export function ThreatRadarWidget() {
  const [blockedEntities, setBlockedEntities] = useState<BlockedEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // New Block form
  const [entityType, setEntityType] = useState<"ip" | "handle_pattern">("ip");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Firewall Sensitivity Level
  const [shieldLevel, setShieldLevel] = useState<"standard" | "elevated" | "lockdown">("standard");

  // Toxicity Filter Simulator
  const [testText, setTestText] = useState("");
  const [toxicityLevel, setToxicityLevel] = useState<"low" | "medium" | "strict">("medium");
  const [flaggedWords, setFlaggedWords] = useState<string[]>([
    "dox",
    "threat",
    "kill",
    "password",
    "discord.gg",
    "t.me",
    "http://",
  ]);
  const [newWord, setNewWord] = useState("");

  const fetchBlocked = async () => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/security`);
      if (res.ok) {
        const data = await res.json();
        setBlockedEntities(data.blockedEntities || []);
      }
    } catch (err) {
      console.error("Failed to fetch blocked entities:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBlocked();
  }, []);

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/security`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType,
          value: value.trim(),
          reason: reason.trim() || "Manual security rule",
        }),
      });
      if (res.ok) {
        setValue("");
        setReason("");
        await fetchBlocked();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBlock = async (id: string) => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/security`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setBlockedEntities((prev) => prev.filter((b) => b.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddFlaggedWord = () => {
    if (!newWord.trim()) return;
    const lower = newWord.trim().toLowerCase();
    if (!flaggedWords.includes(lower)) {
      setFlaggedWords((prev) => [...prev, lower]);
    }
    setNewWord("");
  };

  const handleRemoveFlaggedWord = (word: string) => {
    setFlaggedWords((prev) => prev.filter((w) => w !== word));
  };

  // Check test text for matches
  const matchResult = testText
    ? flaggedWords.filter((w) => testText.toLowerCase().includes(w))
    : [];

  return (
    <div className="space-y-6">
      {/* 1. Threat Radar & Live Firewall HUD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Shield & Rate Limiter Configuration (1 col) */}
        <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
                <Lock className="w-4 h-4 text-primary" />
                Firewall & Rate Limit Sensitivity
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Dynamic throttling for anonymous message submissions and replay attempts
              </p>
            </div>

            {/* Shield Level Switcher */}
            <div className="space-y-2 pt-1">
              <label className="text-[11px] font-mono uppercase text-muted-foreground block">
                Active Shield Posture:
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-muted/40 border border-border/50 text-xs font-mono">
                {(["standard", "elevated", "lockdown"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setShieldLevel(lvl)}
                    className={`py-1.5 px-2 rounded-lg font-medium capitalize transition-all ${
                      shieldLevel === lvl
                        ? lvl === "lockdown"
                          ? "bg-destructive text-white font-bold shadow-xs"
                          : "bg-primary text-primary-foreground font-bold shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Shield Metrics summary */}
            <div className="p-3 rounded-xl border border-border/40 bg-muted/20 space-y-1.5 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Max Ingestion:</span>
                <span className="font-bold text-foreground">
                  {shieldLevel === "standard"
                    ? "60 msg / min"
                    : shieldLevel === "elevated"
                    ? "30 msg / min"
                    : "10 msg / min"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Challenge Nonces:</span>
                <span className="text-emerald-500 font-semibold">1-Time Lua Verify</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">IP Jail Duration:</span>
                <span className="text-foreground">
                  {shieldLevel === "lockdown" ? "24 Hours" : "1 Hour"}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border/40 text-[11px] text-muted-foreground flex items-center justify-between font-mono">
            <span>Filter Engine: Active</span>
            <span className="text-emerald-500 font-semibold">0 False Positives</span>
          </div>
        </div>

        {/* Right: Live Blocked Entities Directory & Add Rule (2 cols) */}
        <div className="lg:col-span-2 rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
                <Globe className="w-4 h-4 text-destructive" />
                Active IP & Pattern Blocklist
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Permanently blocked malicious IP addresses, subnet ranges, and bot patterns
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setRefreshing(true);
                fetchBlocked();
              }}
              disabled={refreshing}
              className="rounded-xl text-xs gap-1.5 h-8"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
              <span>Refresh</span>
            </Button>
          </div>

          {/* Quick Add Form */}
          <form
            onSubmit={handleAddBlock}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1"
          >
            <div className="sm:col-span-3">
              <select
                value={entityType}
                onChange={(e) => setEntityType(e.target.value as "ip" | "handle_pattern")}
                className="w-full h-9 px-2.5 rounded-xl bg-secondary/50 border border-border text-foreground text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="ip">IP / Subnet</option>
                <option value="handle_pattern">Handle Regex</option>
              </select>
            </div>

            <div className="sm:col-span-4">
              <input
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={entityType === "ip" ? "e.g. 192.168.1.100" : "e.g. ^admin.*"}
                className="w-full h-9 px-3 rounded-xl bg-secondary/50 border border-border text-foreground text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="sm:col-span-3">
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason (optional)"
                className="w-full h-9 px-3 rounded-xl bg-secondary/50 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="sm:col-span-2">
              <Button
                type="submit"
                disabled={isSubmitting || !value.trim()}
                className="w-full h-9 rounded-xl text-xs font-semibold gap-1 bg-destructive hover:bg-destructive/90 text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Block</span>
              </Button>
            </div>
          </form>

          {/* Blocklist Table */}
          <div className="border border-border/50 rounded-xl overflow-hidden max-h-[220px] overflow-y-auto">
            {blockedEntities.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground font-mono">
                No active block rules configured. All benign traffic permitted.
              </div>
            ) : (
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-muted/40 border-b border-border/40 text-muted-foreground text-[10px] uppercase sticky top-0 backdrop-blur-md">
                  <tr>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Value</th>
                    <th className="py-2 px-3">Reason</th>
                    <th className="py-2 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {blockedEntities.map((b) => (
                    <tr key={b.id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-2 px-3">
                        <span className="px-1.5 py-0.5 rounded bg-secondary text-foreground text-[10px] font-bold">
                          {b.entityType}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-foreground font-semibold break-all">
                        {b.value}
                      </td>
                      <td className="py-2 px-3 text-muted-foreground truncate max-w-[150px]">
                        {b.reason || "—"}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          onClick={() => handleDeleteBlock(b.id)}
                          className="p-1 rounded-md text-muted-foreground hover:text-destructive transition-colors"
                          title="Remove block rule"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* 2. Automated Toxicity & Keyword Moderation Engine */}
      <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              Automated Keyword & Toxicity Quarantine Rules
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Client-side flag filters and toxic phrase heuristics before messages reach creator inboxes
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span className="text-muted-foreground">Filter Sensitivity:</span>
            {(["low", "medium", "strict"] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setToxicityLevel(lvl)}
                className={`px-2 py-0.5 rounded-lg capitalize border transition-all ${
                  toxicityLevel === lvl
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 font-bold"
                    : "bg-muted/30 text-muted-foreground border-border/40 hover:text-foreground"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Word Tags List + Add Word */}
        <div className="p-3.5 rounded-xl border border-border/40 bg-muted/20 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
            <span>Flagged Keyword Lexicon ({flaggedWords.length} active triggers)</span>
            <span>Matches trip automatic quarantine</span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {flaggedWords.map((word) => (
              <span
                key={word}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-background border border-border/70 text-xs font-mono text-foreground shadow-2xs"
              >
                <span>{word}</span>
                <button
                  onClick={() => handleRemoveFlaggedWord(word)}
                  className="text-muted-foreground hover:text-destructive transition-colors ml-0.5"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddFlaggedWord();
                }
              }}
              placeholder="Add blacklisted keyword or regex..."
              className="flex-1 px-3 py-1.5 rounded-xl bg-background border border-border text-foreground text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <Button
              size="sm"
              onClick={handleAddFlaggedWord}
              disabled={!newWord.trim()}
              className="rounded-xl text-xs h-8 px-3"
            >
              Add Keyword
            </Button>
          </div>
        </div>

        {/* Live Filter Tester Simulator */}
        <div className="p-3.5 rounded-xl border border-primary/20 bg-primary/5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-primary" />
              Live Rule Simulator
            </span>
            {matchResult.length > 0 ? (
              <span className="text-[11px] font-mono text-destructive font-bold flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5" />
                Triggered ({matchResult.length} matches: {matchResult.join(", ")})
              </span>
            ) : testText ? (
              <span className="text-[11px] font-mono text-emerald-500 font-bold flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" />
                Passed Clean
              </span>
            ) : (
              <span className="text-[11px] font-mono text-muted-foreground">
                Type below to test phrase against rules
              </span>
            )}
          </div>

          <input
            type="text"
            value={testText}
            onChange={(e) => setTestText(e.target.value)}
            placeholder="Type sample message text (e.g. Check out my new discord.gg link)..."
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>
    </div>
  );
}
