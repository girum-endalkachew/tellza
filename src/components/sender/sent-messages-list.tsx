"use client";

import React, { useState } from "react";
import {
  type SentMessageItem,
  deleteSentMessage,
} from "@/lib/sender-history";
import {
  MessageSquare,
  CheckCircle2,
  Check,
  Copy,
  Trash2,
  Reply,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

interface SentMessagesListProps {
  messages: SentMessageItem[];
  currentHandle?: string;
  isPolling?: boolean;
  onRefresh?: () => void;
  className?: string;
  compact?: boolean;
}

function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

export function SentMessagesList({
  messages,
  currentHandle,
  isPolling = false,
  onRefresh,
  className = "",
}: SentMessagesListProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<"this" | "all">("this");

  const filteredMessages =
    currentHandle && filterMode === "this"
      ? messages.filter(
          (m) =>
            m.recipientHandle.toLowerCase() ===
            currentHandle.toLowerCase().replace(/^@/, "")
        )
      : messages;

  const otherCount = currentHandle
    ? messages.filter(
        (m) =>
          m.recipientHandle.toLowerCase() !==
          currentHandle.toLowerCase().replace(/^@/, "")
      ).length
    : 0;

  const handleCopyLink = (msg: SentMessageItem) => {
    if (!msg.conversationId || !msg.returnCredential) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/reply/${msg.conversationId}?key=${msg.returnCredential}`;
    navigator.clipboard.writeText(url);
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleDelete = (id: string) => {
    deleteSentMessage(id);
  };

  return (
    <div className={`flex flex-col h-full min-h-0 ${className}`}>
      {/* List Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-border/50 shrink-0 gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-foreground truncate">
              Your Sent Messages
            </h2>
            {filteredMessages.length > 0 && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0">
                {filteredMessages.length}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground truncate">
            Stored privately on this device
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isPolling}
              title="Check for replies"
              aria-label="Check for replies"
              className="p-1.5 rounded-lg border border-border/60 bg-secondary/40 text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isPolling ? "animate-spin text-primary" : ""}`} />
            </button>
          )}
          {currentHandle && otherCount > 0 && (
            <div className="flex items-center bg-secondary/60 p-0.5 rounded-xl border border-border/60 text-[11px]">
              <button
                type="button"
                onClick={() => setFilterMode("this")}
                className={`px-2 py-0.5 rounded-lg transition-colors cursor-pointer ${
                  filterMode === "this"
                    ? "bg-card text-foreground font-semibold shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                @{currentHandle}
              </button>
              <button
                type="button"
                onClick={() => setFilterMode("all")}
                className={`px-2 py-0.5 rounded-lg transition-colors cursor-pointer ${
                  filterMode === "all"
                    ? "bg-card text-foreground font-semibold shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All ({messages.length})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto min-h-0 py-3 space-y-3 pr-1 scrollbar-thin">
        {filteredMessages.length === 0 ? (
          <div className="bg-background/60 rounded-2xl p-6 border border-dashed border-border/80 text-center space-y-2.5 my-auto">
            <div className="w-10 h-10 rounded-2xl bg-secondary/80 text-muted-foreground mx-auto flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-foreground font-semibold">
                No sent messages yet
              </p>
              <p className="text-[11px] text-muted-foreground leading-relaxed max-w-[260px] mx-auto mt-1">
                {currentHandle
                  ? `Write your message on the left. When @${currentHandle} replies, it will appear here automatically.`
                  : "Any anonymous messages you send will appear here."}
              </p>
            </div>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {filteredMessages.map((msg, index) => {
              const isReplied = msg.status === "replied" && Boolean(msg.replyText);
              const isCopied = copiedId === msg.id;

              return (
                <motion.div
                  key={msg.id}
                  layout
                  initial={{ opacity: 0, y: 15, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 28,
                    delay: index === 0 ? 0 : 0.03,
                  }}
                  whileHover={{ y: -2, transition: { duration: 0.15 } }}
                  className={`rounded-2xl border p-3.5 space-y-2.5 transition-all shadow-xs ${
                    index === 0
                      ? "bg-card/90 border-primary/30"
                      : "bg-background/70 border-border/70 hover:border-border"
                  }`}
                >
                  {/* Message Meta Header */}
                  <div className="flex items-center justify-between text-[11px] gap-2">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="font-semibold text-foreground truncate">
                        To @{msg.recipientHandle}
                      </span>
                      {msg.dropTitle && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-secondary text-secondary-foreground border border-border/60 truncate max-w-[120px]">
                          Drop: {msg.dropTitle}
                        </span>
                      )}
                      <span className="text-muted-foreground shrink-0">
                        · {formatRelativeTime(msg.sentAt)}
                      </span>
                    </div>

                    {/* Status Badge (Only shown when replied) */}
                    <div className="shrink-0">
                      {isReplied && (
                        <motion.span
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-[10px] font-semibold"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          <span>New Reply</span>
                        </motion.span>
                      )}
                    </div>
                  </div>

                  {/* Question / Message Sent */}
                  <div className="bg-background/90 rounded-xl p-3 border border-border/60 text-xs">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">
                      YOU ASKED ANONYMOUSLY
                    </span>
                    <p className="text-foreground font-medium leading-relaxed whitespace-pre-wrap break-words">
                      &ldquo;{msg.text}&rdquo;
                    </p>
                  </div>

                  {/* Reply Block (if replied) */}
                  {isReplied && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      transition={{ duration: 0.25 }}
                      className="p-3 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                          <Reply className="w-3 h-3" />
                          {msg.recipientName || msg.recipientHandle} replied:
                        </span>
                        {msg.replyAt && (
                          <span className="text-[10px] font-mono text-muted-foreground">
                            {new Date(msg.replyAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-foreground font-medium leading-relaxed whitespace-pre-wrap break-words pl-1 border-l-2 border-emerald-500/40">
                        {msg.replyText}
                      </p>
                    </motion.div>
                  )}

                  {/* Card Actions */}
                  <div className="flex items-center justify-between pt-1 text-[11px] border-t border-border/40">
                    <div>
                      {msg.conversationId && msg.returnCredential && (
                        <button
                          type="button"
                          onClick={() => handleCopyLink(msg)}
                          className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                        >
                          {isCopied ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{isCopied ? "Secret Link Copied!" : "Secret Backup Link"}</span>
                        </button>
                      )}
                    </div>

                    {confirmDeleteId === msg.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            handleDelete(msg.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-0.5 rounded-md bg-destructive/15 text-destructive hover:bg-destructive/25 font-semibold text-[10px] cursor-pointer"
                        >
                          Remove?
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-0.5 rounded-md text-muted-foreground hover:text-foreground text-[10px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(msg.id)}
                        className="text-muted-foreground/60 hover:text-destructive cursor-pointer p-1 transition-colors"
                        title="Remove from this device"
                        aria-label="Remove from this device"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
