"use client";

import React, { useState } from "react";
import { Sparkles, Shuffle, Flame, MessageCircle, Heart, Zap } from "lucide-react";

interface QuestionPromptStudioProps {
  onSelectPrompt: (promptText: string) => void;
}

const CATEGORIZED_PROMPTS = {
  fun: {
    label: "Fun & Random",
    icon: Sparkles,
    prompts: [
      "What song instantly reminds you of me? 🎵",
      "If we were in a movie together, what would our plot be? 🎬",
      "What is my biggest green flag? 🌿",
      "Rate my aesthetic from 1 to 10 honestly 💯",
      "What is something silly you remember about me?",
    ],
  },
  honest: {
    label: "Real Talk",
    icon: MessageCircle,
    prompts: [
      "What is an honest thought you've never told me?",
      "What is one thing I could do better or improve on?",
      "What was your genuine first impression of me?",
      "What do you think is my biggest secret strength?",
      "Be completely honest: do you think I've changed lately?",
    ],
  },
  spicy: {
    label: "Hot Takes",
    icon: Flame,
    prompts: [
      "Drop an unfiltered hot take about me 🔥",
      "Tell me a hard truth I probably need to hear.",
      "Spill a confession you've been holding back 🤫",
      "What assumption did you make about me that turned out wrong?",
      "Who do you secretly think I'd be perfect with?",
    ],
  },
  deep: {
    label: "Deep Questions",
    icon: Heart,
    prompts: [
      "What advice would you give to the current version of me?",
      "What is something you admire about how I carry myself?",
      "If you could ask me anything without any consequences, what is it?",
      "What is a memory of us that you still think about?",
      "What do you think I worry too much about?",
    ],
  },
};

type CategoryKey = keyof typeof CATEGORIZED_PROMPTS;

export function QuestionPromptStudio({ onSelectPrompt }: QuestionPromptStudioProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryKey>("fun");

  const handleShuffle = () => {
    const currentPrompts = CATEGORIZED_PROMPTS[activeCategory].prompts;
    const randomPrompt = currentPrompts[Math.floor(Math.random() * currentPrompts.length)];
    onSelectPrompt(randomPrompt);
  };

  const categories = Object.keys(CATEGORIZED_PROMPTS) as CategoryKey[];

  return (
    <div className="space-y-3 text-left">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>Need inspiration? Pick a prompt:</span>
        </div>

        <button
          type="button"
          onClick={handleShuffle}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:text-primary/80 transition-colors cursor-pointer"
          title="Pick a random prompt"
        >
          <Shuffle className="w-3 h-3" />
          <span>Surprise me</span>
        </button>
      </div>

      {/* Category Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {categories.map((catKey) => {
          const cat = CATEGORIZED_PROMPTS[catKey];
          const isSelected = activeCategory === catKey;
          const Icon = cat.icon;
          return (
            <button
              key={catKey}
              type="button"
              onClick={() => setActiveCategory(catKey)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all shrink-0 cursor-pointer ${
                isSelected
                  ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                  : "bg-secondary/60 text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Prompt Badges */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIZED_PROMPTS[activeCategory].prompts.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectPrompt(prompt)}
            className="text-[11px] px-3 py-1.5 rounded-xl bg-secondary/40 hover:bg-secondary border border-border/60 text-foreground transition-all text-left cursor-pointer hover:border-primary/50 active:scale-98"
          >
            "{prompt}"
          </button>
        ))}
      </div>
    </div>
  );
}
