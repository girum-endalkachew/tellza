import React from "react";
import Image from "next/image";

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
  priority = true,
}: TellzaLogoProps) {
  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      <div
        className="relative shrink-0 flex items-center justify-center transition-transform hover:scale-105 duration-200"
        style={{ width: size, height: size }}
      >
        <Image
          src="/logo.png"
          alt="Tellza Logo"
          width={Math.round(size * 2)}
          height={Math.round(size * 2)}
          className="object-contain w-full h-full drop-shadow-xs"
          priority={priority}
        />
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
