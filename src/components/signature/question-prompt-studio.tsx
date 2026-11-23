"use client";

import React from "react";
import { Sparkles } from "lucide-react";

interface QuestionPromptStudioProps {
  onSelectPrompt: (promptText: string) => void;
}

const DEFAULT_PROMPTS = [
  "What is something you've always wanted to tell me?",
  "What is one thing I could do better?",
  "Share an honest first impression of me.",
  "Ask me anything you're genuinely curious about.",
];

export function QuestionPromptStudio({ onSelectPrompt }: QuestionPromptStudioProps) {
  return (
    <div className="space-y-2 text-left">
      <div className="flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground">
        <Sparkles className="w-3 h-3 text-primary" />
        <span>Need inspiration? Try a prompt:</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {DEFAULT_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectPrompt(prompt)}
            className="text-[11px] px-2.5 py-1.5 rounded-lg bg-secondary/50 hover:bg-secondary border border-border/60 text-foreground transition-all text-left cursor-pointer hover:border-primary/40 active:scale-98"
          >
            "{prompt}"
          </button>
        ))}
      </div>
    </div>
  );
}
