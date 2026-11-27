"use client";

import React, { useState } from "react";
import {
  type SentMessageItem,
  deleteSentMessage,
} from "@/lib/sender-history";
import {
  MessageSquare,
  Clock,
  CheckCircle2,
  Check,
  Copy,
  Trash2,
  RefreshCw,
  Sparkles,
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
  compact = false,
}: SentMessagesListProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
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
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRefresh}
              disabled={isPolling}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer rounded-lg"
              title="Check for replies"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isPolling ? "animate-spin text-primary" : ""}`}
              />
            </Button>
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
                  ? `Write your message on the left. When @${currentHandle} replies, it will decrypt here automatically.`
                  : "Any anonymous messages you send will appear here with live reply updates."}
              </p>
            </div>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {filteredMessages.map((msg, index) => {
              const isReplied = msg.status === "replied" && Boolean(msg.replyText);
              const isWaiting = msg.status === "waiting";
              const isCopied = copiedId === msg.id;

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2, delay: index === 0 ? 0 : 0.04 }}
                  className={`rounded-2xl border p-3.5 space-y-2.5 transition-all ${
                    index === 0
                      ? "bg-card/90 border-primary/30 shadow-xs"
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

                    {/* Status Badge */}
                    <div className="shrink-0">
                      {isReplied ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Replied</span>
                        </span>
                      ) : isWaiting ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[10px] font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                          <span>Awaiting reply</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border/60 text-[10px]">
                          <Check className="w-3 h-3" />
                          <span>Delivered</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Question / Message Sent */}
                  <div className="bg-background/90 rounded-xl p-3 border border-border/60 text-xs">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">
                      YOU ASKED ANONYMOUSLY
                    </span>
                    <p className="text-foreground font-medium leading-relaxed whitespace-pre-wrap">
                      &ldquo;{msg.text}&rdquo;
                    </p>
                  </div>

                  {/* Reply Block (if replied) */}
                  {isReplied ? (
                    <div className="p-3 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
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
                      <p className="text-xs text-foreground font-medium leading-relaxed whitespace-pre-wrap pl-1 border-l-2 border-emerald-500/40">
                        {msg.replyText}
                      </p>
                    </div>
                  ) : isWaiting ? (
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground px-1">
                      <Clock className="w-3 h-3 shrink-0 text-amber-500" />
                      <span>
                        Waiting for {msg.recipientName || msg.recipientHandle} to answer...
                      </span>
                    </div>
                  ) : null}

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

                    <button
                      type="button"
                      onClick={() => handleDelete(msg.id)}
                      className="text-muted-foreground/60 hover:text-destructive cursor-pointer p-1 transition-colors"
                      title="Remove from this device"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/50 shrink-0">
        <span className="flex items-center gap-1.5">
          <Check className="w-3 h-3 text-emerald-500" /> End-to-end encrypted
        </span>
        {isPolling && (
          <span className="font-mono text-primary flex items-center gap-1">
            <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Checking replies...
          </span>
        )}
      </div>
    </div>
  );
}
