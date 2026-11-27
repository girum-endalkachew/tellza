"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  MessageSquareQuote,
  Eye,
  EyeOff,
  Trash2,
  ExternalLink,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_API_PATH } from "@/lib/admin/constants";

interface AnswerItem {
  id: string;
  spaceId: string;
  questionExcerpt: string;
  answerText: string;
  isPublished: boolean;
  publishedAt: string;
  handle: string | null;
  displayName: string | null;
}

export default function AdminAnswersPage() {
  const [answers, setAnswers] = useState<AnswerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "published" | "delisted">("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchAnswers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/answers?filter=${filter}`);
      if (res.ok) {
        const data = await res.json();
        setAnswers(data.answers || []);
      }
    } catch (err) {
      console.error("Failed to fetch answers:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnswers();
  }, [filter]);

  const handleTogglePublish = async (answer: AnswerItem) => {
    setUpdatingId(answer.id);
    try {
      const nextPublished = !answer.isPublished;
      const res = await fetch(`${ADMIN_API_PATH}/answers`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answerId: answer.id,
          isPublished: nextPublished,
          reason: nextPublished ? "Restored by admin" : "Delisted by admin",
        }),
      });

      if (res.ok) {
        setAnswers((prev) =>
          prev.map((a) => (a.id === answer.id ? { ...a, isPublished: nextPublished } : a))
        );
      }
    } catch (err) {
      console.error("Failed to toggle visibility:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteAnswer = async (answerId: string) => {
    if (!confirm("Are you sure you want to permanently delete this published answer?")) {
      return;
    }
    setUpdatingId(answerId);
    try {
      const res = await fetch(`${ADMIN_API_PATH}/answers?id=${answerId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setAnswers((prev) => prev.filter((a) => a.id !== answerId));
      }
    } catch (err) {
      console.error("Failed to delete answer:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const filterTabs = [
    { key: "all", label: "All Answers" },
    { key: "published", label: "Published" },
    { key: "delisted", label: "Delisted" },
  ] as const;

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono tracking-wider text-purple-500 font-bold uppercase">
              Content Moderation
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-foreground">
            Public Q&A Answer Cards
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
            Publicly shared user answers. Take down violating responses or restore contested content.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchAnswers}
          disabled={loading}
          className="rounded-xl text-xs gap-1.5 self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-primary" : ""}`} />
          <span>Refresh Answers</span>
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 bg-card/60 backdrop-blur-xl border border-border/70 p-2 rounded-2xl w-fit">
        {filterTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`relative px-4 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              filter === tab.key
                ? "text-primary font-semibold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {filter === tab.key && (
              <motion.div
                layoutId="answersFilterActive"
                className="absolute inset-0 bg-primary/10 border border-primary/25 rounded-xl z-0"
                transition={{ type: "spring", stiffness: 350, damping: 30 }}
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Answers Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 bg-card/40 rounded-3xl border border-border/60">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-xs text-muted-foreground font-mono">Loading answers...</p>
        </div>
      ) : answers.length === 0 ? (
        <div className="py-20 text-center space-y-2 bg-card/40 rounded-3xl border border-border/60">
          <MessageSquareQuote className="w-10 h-10 mx-auto text-muted-foreground/50" />
          <p className="text-sm font-semibold text-foreground">No answers found</p>
          <p className="text-xs text-muted-foreground">No Q&A cards match the current filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {answers.map((answer) => {
            const isProcessing = updatingId === answer.id;

            return (
              <motion.div
                key={answer.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`p-5 rounded-3xl bg-card/75 backdrop-blur-xl border transition-all flex flex-col justify-between space-y-4 ${
                  answer.isPublished
                    ? "border-border/75 shadow-sm"
                    : "border-rose-500/30 bg-rose-500/5"
                }`}
              >
                <div className="space-y-3">
                  {/* Top user handle & status */}
                  <div className="flex items-center justify-between pb-2 border-b border-border/40">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs">
                        {answer.handle ? answer.handle[0].toUpperCase() : "U"}
                      </div>
                      <span className="text-xs font-semibold text-foreground">
                        {answer.handle ? `@${answer.handle}` : "Anonymous"}
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase font-mono ${
                        answer.isPublished
                          ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                          : "bg-rose-500/15 text-rose-500 border border-rose-500/30"
                      }`}
                    >
                      {answer.isPublished ? "Live" : "Delisted"}
                    </span>
                  </div>

                  {/* Question Box */}
                  <div className="p-3 rounded-2xl bg-secondary/50 border border-border/50 text-xs">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block mb-1">
                      Question Excerpt
                    </span>
                    <p className="text-foreground font-medium italic">"{answer.questionExcerpt}"</p>
                  </div>

                  {/* Answer Text */}
                  <div className="p-3 rounded-2xl bg-card border border-border/40 text-xs">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block mb-1">
                      Published Answer
                    </span>
                    <p className="text-foreground whitespace-pre-wrap">{answer.answerText}</p>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="pt-2 border-t border-border/40 flex items-center justify-between">
                  <Link
                    href={`/answers/${answer.id}`}
                    target="_blank"
                    className="text-[11px] text-muted-foreground hover:text-primary flex items-center gap-1"
                  >
                    <span>View Card</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>

                  <div className="flex items-center gap-1.5">
                    {/* Toggle delist */}
                    <Button
                      variant={answer.isPublished ? "destructive" : "default"}
                      size="sm"
                      disabled={isProcessing}
                      onClick={() => handleTogglePublish(answer)}
                      className="h-7 px-2.5 text-[11px] rounded-xl gap-1"
                    >
                      {answer.isPublished ? (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>Delist</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3" />
                          <span>Restore</span>
                        </>
                      )}
                    </Button>

                    {/* Delete permanently */}
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isProcessing}
                      onClick={() => handleDeleteAnswer(answer.id)}
                      className="h-7 w-7 p-0 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                      title="Permanently Delete Answer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
