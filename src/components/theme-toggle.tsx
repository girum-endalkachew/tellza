"use client";

import React, { useState } from "react";
import { useTheme } from "./theme-provider";
import { motion, AnimatePresence } from "motion/react";
import { Sun, Moon, Monitor } from "lucide-react";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [isHovered, setIsHovered] = useState(false);

  const cycleTheme = () => {
    if (theme === "system") setTheme("dark");
    else if (theme === "dark") setTheme("light");
    else setTheme("system");
  };

  const isDark = resolvedTheme === "dark";

  return (
    <motion.button
      onClick={cycleTheme}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileTap={{ scale: 0.94 }}
      type="button"
      title={`Current appearance: ${theme} (${resolvedTheme})`}
      className={`relative inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-xl 
                 bg-secondary/70 hover:bg-secondary text-foreground 
                 border border-border/80 shadow-2xs transition-colors cursor-pointer select-none overflow-hidden ${className}`}
    >
      {/* Ambient Celestial Glow behind icon */}
      <AnimatePresence mode="wait">
        <motion.div
          key={resolvedTheme}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: isHovered ? 0.35 : 0.2, scale: 1 }}
          exit={{ opacity: 0, scale: 1.5 }}
          transition={{ duration: 0.4 }}
          className={`absolute left-2.5 w-6 h-6 rounded-full blur-md pointer-events-none ${
            isDark ? "bg-amber-400" : "bg-sky-400"
          }`}
        />
      </AnimatePresence>

      {/* Orbital Morphing Icon */}
      <div className="relative w-4 h-4 flex items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          {theme === "dark" ? (
            <motion.div
              key="moon"
              initial={{ rotate: -90, scale: 0, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 90, scale: 0, opacity: 0 }}
              transition={{
                type: "spring",
                stiffness: 400,
                damping: 22,
              }}
              className="text-amber-400"
            >
              <Moon className="w-3.5 h-3.5 fill-amber-400/20" />
            </motion.div>
          ) : theme === "light" ? (
            <motion.div
              key="sun"
              initial={{ rotate: 90, scale: 0, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: -90, scale: 0, opacity: 0 }}
              transition={{
                type: "spring",
                stiffness: 400,
                damping: 22,
              }}
              className="text-amber-500"
            >
              <Sun className="w-3.5 h-3.5 fill-amber-500/20" />
            </motion.div>
          ) : (
            <motion.div
              key="system"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{
                type: "spring",
                stiffness: 400,
                damping: 22,
              }}
              className="text-primary"
            >
              <Monitor className="w-3.5 h-3.5" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Label with micro-slide transition */}
      <AnimatePresence mode="wait">
        <motion.span
          key={theme}
          initial={{ y: -6, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 6, opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="capitalize font-mono text-[11px]"
        >
          {theme}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
