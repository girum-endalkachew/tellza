"use client";

import React, { useState } from "react";
import { type SentMessageItem, clearSentMessages } from "@/lib/sender-history";
import { SentMessagesList } from "./sent-messages-list";
import { X, History, Trash2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

interface SenderOutboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  messages: SentMessageItem[];
  currentHandle?: string;
  isPolling?: boolean;
  onRefresh?: () => void;
}

export function SenderOutboxModal({
  isOpen,
  onClose,
  messages,
  currentHandle,
  isPolling,
  onRefresh,
}: SenderOutboxModalProps) {
  const [search, setSearch] = useState("");
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  if (!isOpen) return null;

  const filtered = search.trim()
    ? messages.filter(
        (m) =>
          m.text.toLowerCase().includes(search.toLowerCase()) ||
          m.recipientHandle.toLowerCase().includes(search.toLowerCase()) ||
          (m.replyText && m.replyText.toLowerCase().includes(search.toLowerCase()))
      )
    : messages;

  const handleClearAll = () => {
    clearSentMessages();
    setShowClearConfirm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="bg-card border border-border rounded-3xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-border/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">
                Sent Messages Outbox
              </h3>
              <p className="text-xs text-muted-foreground">
                All messages you sent anonymously from this browser
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {messages.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowClearConfirm(true)}
                className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive cursor-pointer rounded-xl"
                title="Clear all outbox history"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0 rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Clear Confirmation Prompt */}
        <AnimatePresence>
          {showClearConfirm && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="p-3 bg-destructive/10 border-b border-destructive/20 flex items-center justify-between gap-3 text-xs"
            >
              <span className="text-destructive font-medium">
                Clear all your sent message history on this device?
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowClearConfirm(false)}
                  className="h-7 text-xs rounded-lg"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleClearAll}
                  className="h-7 text-xs rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Confirm Clear
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search Bar (if more than 2 messages) */}
        {messages.length > 2 && (
          <div className="p-3 border-b border-border/40 bg-secondary/30 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search sent messages or replies..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-background border border-border/60 text-foreground text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        )}

        {/* Sent Messages List Component */}
        <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-hidden">
          <SentMessagesList
            messages={filtered}
            currentHandle={currentHandle}
            isPolling={isPolling}
            onRefresh={onRefresh}
            className="h-full"
          />
        </div>
      </motion.div>
    </div>
  );
}
