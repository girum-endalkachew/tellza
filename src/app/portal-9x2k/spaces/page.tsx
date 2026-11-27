"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Users,
  Search,
  ShieldAlert,
  ShieldCheck,
  Ban,
  PauseCircle,
  PlayCircle,
  ExternalLink,
  Key,
  Copy,
  Check,
  RefreshCw,
  Loader2,
  AlertCircle,
  UserCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";

interface SpaceItem {
  id: string;
  publicSigningKey: string;
  isPaused: boolean;
  isSuspended: boolean;
  createdAt: string;
  handle: string | null;
  displayName: string | null;
  theme: string | null;
  messageCount: number;
  reportCount: number;
}

export default function AdminSpacesPage() {
  const [spaces, setSpaces] = useState<SpaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "suspended" | "paused">("all");
  const [selectedSpace, setSelectedSpace] = useState<SpaceItem | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showWipeModal, setShowWipeModal] = useState(false);
  const [isWiping, setIsWiping] = useState(false);
  const [wipeConfirmText, setWipeConfirmText] = useState("");
  const [wipeSuccessMsg, setWipeSuccessMsg] = useState<string | null>(null);

  const fetchSpaces = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set("q", searchQuery);
      if (activeFilter !== "all") params.set("filter", activeFilter);

      const res = await fetch(`${ADMIN_API_PATH}/spaces?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setSpaces(data.spaces || []);
      }
    } catch (err) {
      console.error("Failed to fetch spaces:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSpaces();
  }, [activeFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchSpaces();
  };

  const handleToggleSuspension = async (space: SpaceItem) => {
    setUpdatingId(space.id);
    try {
      const nextSuspended = !space.isSuspended;
      const res = await fetch(`${ADMIN_API_PATH}/spaces`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: space.id,
          isSuspended: nextSuspended,
          reason: nextSuspended ? "Admin safety suspension" : "Admin suspension lifted",
        }),
      });

      if (res.ok) {
        setSpaces((prev) =>
          prev.map((s) => (s.id === space.id ? { ...s, isSuspended: nextSuspended } : s))
        );
        if (selectedSpace?.id === space.id) {
          setSelectedSpace((prev) => (prev ? { ...prev, isSuspended: nextSuspended } : null));
        }
      }
    } catch (err) {
      console.error("Failed to toggle suspension:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleTogglePause = async (space: SpaceItem) => {
    setUpdatingId(space.id);
    try {
      const nextPaused = !space.isPaused;
      const res = await fetch(`${ADMIN_API_PATH}/spaces`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: space.id,
          isPaused: nextPaused,
          reason: nextPaused ? "Admin paused space" : "Admin unpaused space",
        }),
      });

      if (res.ok) {
        setSpaces((prev) =>
          prev.map((s) => (s.id === space.id ? { ...s, isPaused: nextPaused } : s))
        );
        if (selectedSpace?.id === space.id) {
          setSelectedSpace((prev) => (prev ? { ...prev, isPaused: nextPaused } : null));
        }
      }
    } catch (err) {
      console.error("Failed to toggle pause:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleWipeAllUsers = async () => {
    if (wipeConfirmText !== "DELETE ALL") return;
    setIsWiping(true);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/spaces?all=true`, {
        method: "DELETE",
      });
      if (res.ok) {
        setWipeSuccessMsg("All users and spaces have been deleted from Supabase.");
        setSpaces([]);
        setSelectedSpace(null);
        setTimeout(() => {
          setShowWipeModal(false);
          setWipeConfirmText("");
          setWipeSuccessMsg(null);
        }, 1500);
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d.error || "Failed to wipe users");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to wipe users");
    } finally {
      setIsWiping(false);
    }
  };

  const filterTabs = [
    { key: "all", label: "All Users" },
    { key: "active", label: "Active" },
    { key: "suspended", label: "Suspended" },
    { key: "paused", label: "Paused" },
  ] as const;

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-primary font-bold uppercase">
              User Directory
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            Spaces & Identities
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Cryptographic inboxes, public handles, message volume & moderation enforcement.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchSpaces}
            disabled={loading}
            className="rounded-xl text-xs gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-primary" : ""}`} />
            <span>Refresh</span>
          </Button>

          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              setWipeConfirmText("");
              setShowWipeModal(true);
            }}
            className="rounded-xl text-xs gap-1.5 bg-rose-500 hover:bg-rose-600 text-white shadow-xs cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete All Users</span>
          </Button>
        </div>
      </div>

      {/* Controls: Search + Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-card/60 backdrop-blur-xl border border-border/70 p-3 rounded-2xl">
        {/* Filter Pills with Motion layout indicator */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={`relative px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                activeFilter === tab.key
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {activeFilter === tab.key && (
                <motion.div
                  layoutId="spacesFilterActive"
                  className="absolute inset-0 bg-primary/10 border border-primary/25 rounded-xl z-0"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Search input */}
        <form onSubmit={handleSearch} className="relative sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search handle or space ID..."
            className="w-full pl-9 pr-3 py-1.5 bg-secondary/50 border border-border/70 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all font-mono"
          />
        </form>
      </div>

      {/* Spaces Table / Grid */}
      <div className="bg-card/70 backdrop-blur-xl border border-border/70 rounded-3xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-xs text-muted-foreground font-mono">Loading user registry...</p>
          </div>
        ) : spaces.length === 0 ? (
          <div className="py-20 text-center space-y-2">
            <Users className="w-8 h-8 mx-auto text-muted-foreground/60" />
            <p className="text-sm font-semibold text-foreground">No spaces found</p>
            <p className="text-xs text-muted-foreground">
              Try adjusting your search query or filter selection.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-secondary/40 text-muted-foreground border-b border-border/50 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">User & Handle</th>
                  <th className="py-3.5 px-4 font-semibold">Space ID</th>
                  <th className="py-3.5 px-4 font-semibold">Activity</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold">Registered</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-mono">
                {spaces.map((space) => {
                  const isUpdating = updatingId === space.id;
                  return (
                    <tr
                      key={space.id}
                      className="hover:bg-secondary/30 transition-colors group cursor-pointer"
                      onClick={() => setSelectedSpace(space)}
                    >
                      {/* User & Handle */}
                      <td className="py-3.5 px-4 font-sans">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary/20 to-sky-400/20 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs uppercase shrink-0">
                            {space.handle ? space.handle[0] : "U"}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-foreground">
                                {space.displayName || "Anonymous User"}
                              </span>
                              {space.handle && (
                                <Link
                                  href={`/u/${space.handle}`}
                                  target="_blank"
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-primary hover:underline font-mono text-[11px] flex items-center gap-0.5"
                                >
                                  @{space.handle}
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </Link>
                              )}
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              Theme: {space.theme || "ocean"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Space ID */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate max-w-[130px] text-muted-foreground">
                            {space.id}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(space.id, space.id);
                            }}
                            className="p-1 hover:text-foreground text-muted-foreground/60 transition-colors"
                            title="Copy Space ID"
                          >
                            {copiedKey === space.id ? (
                              <Check className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Activity */}
                      <td className="py-3.5 px-4 font-sans">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-secondary text-foreground text-[11px] font-mono font-medium">
                            {space.messageCount} msgs
                          </span>
                          {space.reportCount > 0 && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-500 text-[11px] font-mono font-semibold border border-rose-500/20">
                              {space.reportCount} reports
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 font-sans">
                        {space.isSuspended ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-500 border border-rose-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            Suspended
                          </span>
                        ) : space.isPaused ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            Paused
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Active
                          </span>
                        )}
                      </td>

                      {/* Registered */}
                      <td className="py-3.5 px-4 text-muted-foreground text-[11px]">
                        {new Date(space.createdAt).toLocaleDateString()}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Toggle Suspension */}
                          <Button
                            variant={space.isSuspended ? "default" : "outline"}
                            size="sm"
                            disabled={isUpdating}
                            onClick={() => handleToggleSuspension(space)}
                            className={`h-7 px-2.5 text-[11px] rounded-lg font-sans font-medium transition-all ${
                              space.isSuspended
                                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                : "text-rose-500 border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-600"
                            }`}
                          >
                            {isUpdating ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : space.isSuspended ? (
                              <>
                                <UserCheck className="w-3 h-3 mr-1" />
                                Restore
                              </>
                            ) : (
                              <>
                                <Ban className="w-3 h-3 mr-1" />
                                Suspend
                              </>
                            )}
                          </Button>

                          {/* Toggle Pause */}
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isUpdating || space.isSuspended}
                            onClick={() => handleTogglePause(space)}
                            className="h-7 w-7 p-0 rounded-lg text-muted-foreground hover:text-foreground"
                            title={space.isPaused ? "Unpause space" : "Pause space"}
                          >
                            {space.isPaused ? (
                              <PlayCircle className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <PauseCircle className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Space Details Modal */}
      <AnimatePresence>
        {selectedSpace && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-lg bg-card border border-border rounded-3xl p-6 shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-base">
                    {selectedSpace.handle ? selectedSpace.handle[0].toUpperCase() : "U"}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">
                      {selectedSpace.displayName || "Anonymous User"}
                    </h3>
                    <p className="text-xs text-muted-foreground font-mono">
                      {selectedSpace.handle ? `@${selectedSpace.handle}` : "No public handle"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedSpace(null)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground text-sm font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 font-mono text-xs">
                <div>
                  <label className="text-[10px] text-muted-foreground uppercase font-sans font-bold">
                    Space Identifier
                  </label>
                  <p className="p-2.5 rounded-xl bg-secondary/50 border border-border/60 break-all select-all">
                    {selectedSpace.id}
                  </p>
                </div>

                <div>
                  <label className="text-[10px] text-muted-foreground uppercase font-sans font-bold">
                    Ed25519 Public Signing Key (Challenge Auth)
                  </label>
                  <p className="p-2.5 rounded-xl bg-secondary/50 border border-border/60 break-all select-all text-[11px]">
                    {selectedSpace.publicSigningKey}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 font-sans">
                  <div className="p-3 rounded-xl bg-secondary/40 border border-border/50">
                    <span className="text-[10px] text-muted-foreground font-bold uppercase">
                      Incoming Messages
                    </span>
                    <p className="text-lg font-bold text-foreground font-mono mt-0.5">
                      {selectedSpace.messageCount}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-secondary/40 border border-border/50">
                    <span className="text-[10px] text-muted-foreground font-bold uppercase">
                      Abuse Reports
                    </span>
                    <p className="text-lg font-bold text-rose-500 font-mono mt-0.5">
                      {selectedSpace.reportCount}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border/50 flex items-center justify-between">
                <Button
                  variant={selectedSpace.isSuspended ? "default" : "destructive"}
                  size="sm"
                  onClick={() => handleToggleSuspension(selectedSpace)}
                  className="rounded-xl text-xs gap-1.5"
                >
                  {selectedSpace.isSuspended ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Lift Suspension</span>
                    </>
                  ) : (
                    <>
                      <Ban className="w-3.5 h-3.5" />
                      <span>Suspend Space</span>
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedSpace(null)}
                  className="rounded-xl text-xs"
                >
                  Close
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete All Users Confirmation Modal */}
      <AnimatePresence>
        {showWipeModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-destructive/40 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3 text-rose-500">
                <div className="p-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/20">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">Wipe All Users from Supabase?</h3>
                  <p className="text-xs text-muted-foreground">Permanent destructive action</p>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                This will delete <strong className="text-foreground">all spaces, user handles, encrypted messages, conversations, and drops</strong> directly from your Supabase database.
              </p>

              {wipeSuccessMsg ? (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs">
                  {wipeSuccessMsg}
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-[11px] font-mono text-muted-foreground block">
                    Type <strong className="text-rose-500">DELETE ALL</strong> to confirm:
                  </label>
                  <input
                    type="text"
                    value={wipeConfirmText}
                    onChange={(e) => setWipeConfirmText(e.target.value)}
                    placeholder="DELETE ALL"
                    className="w-full px-3.5 py-2 rounded-xl bg-secondary/60 border border-border text-foreground text-xs font-mono focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isWiping}
                  onClick={() => setShowWipeModal(false)}
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={wipeConfirmText !== "DELETE ALL" || isWiping}
                  onClick={handleWipeAllUsers}
                  className="rounded-xl text-xs bg-rose-500 hover:bg-rose-600 text-white"
                >
                  {isWiping ? "Deleting..." : "Permanently Delete All"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
