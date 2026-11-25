import React from "react";

interface TellzaLogoProps {
  size?: number;
  className?: string;
  showText?: boolean;
  textClassName?: string;
  priority?: boolean;
}

export function TellzaLogo({
  size = 40,
  className = "",
  showText = false,
  textClassName = "",
}: TellzaLogoProps) {
  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      <div
        className="relative shrink-0 flex items-center justify-center transition-transform hover:scale-105 duration-200 text-foreground"
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 100 100"
          fill="none"
          aria-label="Tellza Logo"
          role="img"
          className="w-full h-full drop-shadow-xs"
        >
          <path d="M 0 0 L 50 0 L 50 50 A 50 50 0 0 1 0 0 Z" fill="currentColor" />
          <path d="M 50 50 A 50 50 0 0 1 100 100 L 50 100 Z" fill="currentColor" />
          <ellipse
            cx="75.5"
            cy="24.5"
            rx="26.2"
            ry="17.8"
            transform="rotate(45 75.5 24.5)"
            fill="currentColor"
          />
          <ellipse
            cx="24.5"
            cy="75.5"
            rx="26.2"
            ry="17.8"
            transform="rotate(45 24.5 75.5)"
            fill="currentColor"
          />
        </svg>
      </div>
      {showText && (
        <span
          className={`font-bold tracking-tight text-foreground font-sans ${textClassName || "text-2xl"}`}
        >
          tellza
        </span>
      )}
    </div>
  );
}
