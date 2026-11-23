"use client";

import React from "react";
import { useTheme } from "./theme-provider";
import { Sun, Moon, Monitor } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();

  const cycleTheme = () => {
    if (theme === "system") setTheme("dark");
    else if (theme === "dark") setTheme("light");
    else setTheme("system");
  };

  return (
    <button
      onClick={cycleTheme}
      type="button"
      title={`Current appearance: ${theme} (${resolvedTheme})`}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg 
                 bg-secondary/70 hover:bg-secondary text-foreground 
                 border border-border/80 transition-colors cursor-pointer select-none"
    >
      {theme === "dark" ? (
        <Moon className="w-3.5 h-3.5 text-primary" />
      ) : theme === "light" ? (
        <Sun className="w-3.5 h-3.5 text-primary" />
      ) : (
        <Monitor className="w-3.5 h-3.5 text-primary" />
      )}
      <span className="capitalize">{theme}</span>
    </button>
  );
}
