import React from "react";

interface TemurLangLogoProps {
  size?: number;
  className?: string;
  showText?: boolean;
  subtitle?: boolean;
}

export function TemurLangLogo({
  size = 40,
  className = "",
  showText = false,
  subtitle = false,
}: TemurLangLogoProps) {
  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="TemurLang Chess Emblem"
        className="shrink-0 drop-shadow-[0_2px_10px_rgba(212,175,55,0.35)]"
      >
        <defs>
          <linearGradient id="tlGold" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF0B3" />
            <stop offset="45%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#8E6B15" />
          </linearGradient>
          <linearGradient id="tlObsidian" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1A1A24" />
            <stop offset="100%" stopColor="#0B0B0F" />
          </linearGradient>
        </defs>

        {/* Imperial octagonal crest */}
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="14"
          fill="url(#tlObsidian)"
          stroke="url(#tlGold)"
          strokeWidth="2.2"
        />

        {/* Subtle inner Timurid frame */}
        <rect
          x="7.5"
          y="7.5"
          width="49"
          height="49"
          rx="10"
          stroke="#D4AF37"
          strokeOpacity="0.28"
          strokeWidth="1"
        />

        {/* King cross finial */}
        <path
          d="M32 10.5V18.5M28.2 14.3H35.8"
          stroke="url(#tlGold)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Subtle 3-point imperial crown integrated into King's head */}
        <path
          d="M19.5 28.5L23.5 20L29.2 24.2L32 18.2L34.8 24.2L40.5 20L44.5 28.5H19.5Z"
          fill="url(#tlGold)"
          stroke="#0B0B0F"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />

        {/* King collar & royal silhouette */}
        <path
          d="M21 31.5H43L40.5 41.5H23.5L21 31.5Z"
          fill="url(#tlGold)"
          fillOpacity="0.92"
        />
        <path
          d="M23.5 41.5L19.5 48.5H44.5L40.5 41.5H23.5Z"
          fill="url(#tlGold)"
        />
        {/* Base plinth */}
        <rect x="17" y="49.5" width="30" height="4" rx="2" fill="url(#tlGold)" />
        {/* Jewel accent */}
        <circle cx="32" cy="36.5" r="2.1" fill="#0B0B0F" />
      </svg>

      {showText && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-lg sm:text-xl font-bold tracking-[0.14em] bg-gradient-to-r from-[#FFF0B3] via-[#D4AF37] to-[#B59024] bg-clip-text text-transparent">
            TEMURLANG
          </span>
          <span className="text-[10px] sm:text-[11px] font-semibold tracking-[0.34em] text-[#D4AF37]/80 mt-0.5">
            {subtitle ? "CHESS • THINK. MOVE. CONQUER." : "CHESS"}
          </span>
        </div>
      )}
    </div>
  );
}
