"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldCheck,
  Award,
  CheckCircle2,
  Sparkles,
  Search,
  RefreshCw,
  ExternalLink,
  Flame,
  Star,
  Shield,
  Trash2,
  Plus,
  Eye,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";

interface CreatorItem {
  spaceId: string;
  handle: string | null;
  displayName: string | null;
  createdAt: string;
  badge: {
    badgeType: "verified" | "staff" | "og" | "top_creator";
    reason: string;
    grantedAt: string;
    grantedBy: string;
  } | null;
}

interface VerificationData {
  summary: {
    totalCreators: number;
    verifiedCount: number;
    staffCount: number;
    ogCount: number;
    topCreatorCount: number;
  };
  creators: CreatorItem[];
}

export default function AdminVerificationPage() {
  const [data, setData] = useState<VerificationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");

  // Modal State
  const [selectedCreator, setSelectedCreator] = useState<CreatorItem | null>(null);
  const [badgeType, setBadgeType] = useState<"verified" | "staff" | "og" | "top_creator">("verified");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchVerifications = async () => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/verification?q=${encodeURIComponent(searchQuery)}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error("Failed to load verifications:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchVerifications();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchVerifications();
  };

  const handleGrantBadge = async () => {
    if (!selectedCreator?.handle) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/verification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle: selectedCreator.handle,
          spaceId: selectedCreator.spaceId,
          badgeType,
          reason,
        }),
      });

      if (res.ok) {
        setToastMessage(`Granted @${selectedCreator.handle} the ${badgeType.toUpperCase()} badge!`);
        setSelectedCreator(null);
        setReason("");
        fetchVerifications();
      }
    } catch (err) {
      console.error("Failed to grant badge:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevokeBadge = async (handle: string) => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/verification?handle=${encodeURIComponent(handle)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setToastMessage(`Revoked badge from @${handle}`);
        fetchVerifications();
      }
    } catch (err) {
      console.error("Failed to revoke badge:", err);
    }
  };

  const badgeConfig = {
    verified: {
      label: "Verified Creator",
      icon: CheckCircle2,
      style: "bg-blue-500/15 text-blue-400 border-blue-500/30",
      description: "Official identity confirmation for public figures and creators",
    },
    staff: {
      label: "Tellza Staff",
      icon: Shield,
      style: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
      description: "Platform core team and operations engineers",
    },
    og: {
      label: "OG Pioneer",
      icon: Star,
      style: "bg-purple-500/15 text-purple-400 border-purple-500/30",
      description: "Early adopters from the genesis beta cohort",
    },
    top_creator: {
      label: "Top Responder",
      icon: Flame,
      style: "bg-amber-500/15 text-amber-400 border-amber-500/30",
      description: "Consistently publishes Q&A responses and high engagement",
    },
  };

  const filteredCreators = data?.creators.filter((c) => {
    if (filterType === "all") return true;
    if (filterType === "verified_only") return c.badge !== null;
    if (filterType === "unverified_only") return c.badge === null;
    return c.badge?.badgeType === filterType;
  }) || [];

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-primary font-bold uppercase">
              Trust, Authority & Identity
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            Creator Verification & Badges
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Grant verified checkmarks, staff credentials, and community honors to authentic creators.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="rounded-xl text-xs gap-1.5 bg-card/50 backdrop-blur-md hover:bg-secondary border-border/80"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
            <span>Sync</span>
          </Button>
        </div>
      </div>

      {/* Success Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center justify-between shadow-sm"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-medium">{toastMessage}</span>
            </div>
            <button
              onClick={() => setToastMessage(null)}
              className="text-emerald-400 hover:text-emerald-300 font-bold px-2 py-0.5"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
        <div className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Verified Creators</span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-blue-400 font-mono">
              {loading ? "..." : data?.summary.verifiedCount || 0}
            </span>
            <span className="text-xs text-muted-foreground">verified</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 text-[11px] text-muted-foreground font-mono">
            <span>Official Identity Confirmed</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Staff Members</span>
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-cyan-400 font-mono">
              {loading ? "..." : data?.summary.staffCount || 0}
            </span>
            <span className="text-xs text-muted-foreground">core team</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 text-[11px] text-muted-foreground font-mono">
            <span>Antigravity Engineering</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">OG Pioneers</span>
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <Star className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-purple-400 font-mono">
              {loading ? "..." : data?.summary.ogCount || 0}
            </span>
            <span className="text-xs text-muted-foreground">pioneers</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 text-[11px] text-muted-foreground font-mono">
            <span>Genesis Beta Cohort</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Top Responders</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-amber-400 font-mono">
              {loading ? "..." : data?.summary.topCreatorCount || 0}
            </span>
            <span className="text-xs text-muted-foreground">high activity</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/50 text-[11px] text-muted-foreground font-mono">
            <span>Active Q&A Creators</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-card/70 backdrop-blur-xl border border-border/70 shadow-sm">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchVerifications()}
            placeholder="Search creator handle or display name..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-secondary/50 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center p-1 rounded-xl bg-secondary/40 border border-border/60 text-xs overflow-x-auto">
          {[
            { key: "all", label: "All" },
            { key: "verified_only", label: "Badged Only" },
            { key: "verified", label: "Verified" },
            { key: "staff", label: "Staff" },
            { key: "og", label: "OG" },
            { key: "unverified_only", label: "Unbadged" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilterType(tab.key)}
              className={`px-3 py-1 rounded-lg font-medium transition-all whitespace-nowrap cursor-pointer ${
                filterType === tab.key
                  ? "bg-background text-foreground shadow-xs font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Creator Directory Table */}
      <div className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-border/40 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-primary" />
            Registered Creator Verification Directory
          </h3>
          <span className="text-xs font-mono text-muted-foreground">
            {filteredCreators.length} accounts found
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-primary" />
            <span>Loading verification roster...</span>
          </div>
        ) : filteredCreators.length === 0 ? (
          <div className="py-16 text-center text-xs text-muted-foreground">
            No creators match your filter criteria.
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {filteredCreators.map((creator) => {
              const currentBadge = creator.badge ? badgeConfig[creator.badge.badgeType] : null;
              const CurrentBadgeIcon = currentBadge?.icon;

              return (
                <div
                  key={creator.spaceId}
                  className="p-5 hover:bg-muted/10 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  {/* Creator Info */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {creator.displayName || "Anonymous Creator"}
                      </span>
                      {creator.handle && (
                        <Link
                          href={`/u/${creator.handle}`}
                          target="_blank"
                          className="text-xs font-mono text-primary hover:underline flex items-center gap-0.5"
                        >
                          <span>@{creator.handle}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {creator.badge && currentBadge ? (
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${currentBadge.style}`}
                        >
                          {CurrentBadgeIcon && <CurrentBadgeIcon className="w-3 h-3" />}
                          <span>{currentBadge.label}</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                          Unverified
                        </span>
                      )}

                      {creator.badge?.reason && (
                        <span className="text-[11px] text-muted-foreground italic">
                          "{creator.badge.reason}"
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedCreator(creator);
                        setBadgeType(creator.badge?.badgeType || "verified");
                        setReason(creator.badge?.reason || "");
                      }}
                      className="rounded-xl text-xs gap-1 border-border/80 bg-card/50"
                    >
                      <Award className="w-3.5 h-3.5 text-primary" />
                      <span>{creator.badge ? "Edit Badge" : "Assign Badge"}</span>
                    </Button>

                    {creator.badge && creator.handle && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRevokeBadge(creator.handle!)}
                        className="rounded-xl text-xs text-rose-500 hover:text-rose-400 hover:bg-rose-500/10 h-8 px-2.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Grant / Edit Badge Modal */}
      <AnimatePresence>
        {selectedCreator && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-border rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    Assign Creator Badge
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Target account: <strong className="text-foreground">@{selectedCreator.handle}</strong>
                  </p>
                </div>
                <button
                  onClick={() => setSelectedCreator(null)}
                  className="text-muted-foreground hover:text-foreground text-sm font-bold"
                >
                  ✕
                </button>
              </div>

              {/* Badge Picker */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Select Badge Tier
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(["verified", "staff", "og", "top_creator"] as const).map((b) => {
                    const cfg = badgeConfig[b];
                    const Icon = cfg.icon;
                    const isSelected = badgeType === b;
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBadgeType(b)}
                        className={`p-3 rounded-xl border text-left space-y-1 transition-all cursor-pointer ${
                          isSelected
                            ? "border-primary bg-primary/10 shadow-xs"
                            : "border-border/60 bg-muted/20 hover:bg-muted/40"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-primary" />
                          <span className="text-xs font-bold text-foreground">{cfg.label}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground line-clamp-2">
                          {cfg.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Verification Reason / Evidence */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Verification Note / Reason
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Verified Instagram Creator / Verified YouTube Influencer / Core Team"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Actions */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-border/40">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={submitting}
                  onClick={() => setSelectedCreator(null)}
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={submitting}
                  onClick={handleGrantBadge}
                  className="rounded-xl text-xs bg-primary text-primary-foreground font-semibold px-4"
                >
                  {submitting ? "Saving..." : "Confirm & Grant"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
