import React from "react";
import Image from "next/image";

interface TellzaLogoProps {
  size?: number;
  className?: string;
  showText?: boolean;
  textClassName?: string;
}

export function TellzaLogo({
  size = 32,
  className = "",
  showText = false,
  textClassName = "",
}: TellzaLogoProps) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div
        className="relative overflow-hidden rounded-xl shrink-0 flex items-center justify-center bg-white shadow-xs border border-border/40"
        style={{ width: size, height: size }}
      >
        <Image
          src="/logo.jpg"
          alt="Tellza Logo"
          width={size * 2}
          height={size * 2}
          className="object-contain w-full h-full p-0.5"
          priority
        />
      </div>
      {showText && (
        <span className={`font-semibold tracking-tight text-foreground font-sans ${textClassName}`}>
          tellza
        </span>
      )}
    </div>
  );
}
