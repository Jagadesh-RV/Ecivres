"use client";

import React, { useId } from "react";
import { useThemeEngine } from "@/providers/theme-provider";

export type EcivreSLogoVariant = "emblem" | "app-icon" | "compact" | "full";
export type EcivreSLogoTone = "auto" | "light" | "dark";
export type EcivreSLogoSize = "xs" | "sm" | "md" | "lg" | "xl";

interface EcivreSLogoProps {
  variant?: EcivreSLogoVariant;
  tone?: EcivreSLogoTone;
  size?: EcivreSLogoSize;
  subtitle?: string;
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP: Record<EcivreSLogoSize, { icon: number; titleClass: string; subClass: string }> = {
  xs: { icon: 28, titleClass: "text-sm", subClass: "text-[9px]" },
  sm: { icon: 34, titleClass: "text-base", subClass: "text-[10px]" },
  md: { icon: 42, titleClass: "text-lg", subClass: "text-[10px]" },
  lg: { icon: 54, titleClass: "text-2xl", subClass: "text-[11px]" },
  xl: { icon: 72, titleClass: "text-3xl", subClass: "text-xs" },
};

export function EcivreSEmblemSvg({
  size = 40,
  tone = "auto",
  appIcon = false,
  className = "",
}: {
  size?: number;
  tone?: EcivreSLogoTone;
  appIcon?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const { resolvedAppearance } = useThemeEngine();
  const isDark = appIcon ? true : tone === "dark" || (tone === "auto" && resolvedAppearance === "dark");

  const wingInkGrad = `${uid}-wing-ink`;
  const wingCreamGrad = `${uid}-wing-cream`;
  const brassGrad = `${uid}-brass`;
  const ringFrontGrad = `${uid}-ring`;
  const squircleGrad = `${uid}-squircle`;

  const emblemCore = (
    <>
      <defs>
        <linearGradient id={squircleGrad} x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#252B2C" />
          <stop offset="55%" stopColor="#171C1D" />
          <stop offset="100%" stopColor="#0E1213" />
        </linearGradient>
        <linearGradient id={wingInkGrad} x1="18" y1="22" x2="96" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#363D3E" />
          <stop offset="50%" stopColor="#222829" />
          <stop offset="100%" stopColor="#111516" />
        </linearGradient>
        <linearGradient id={wingCreamGrad} x1="28" y1="18" x2="84" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDF9F0" />
          <stop offset="55%" stopColor="#E7CEAA" />
          <stop offset="100%" stopColor="#A68253" />
        </linearGradient>
        <linearGradient id={brassGrad} x1="14" y1="88" x2="104" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#85633A" />
          <stop offset="30%" stopColor="#D8B88C" />
          <stop offset="55%" stopColor="#FFF2DA" />
          <stop offset="80%" stopColor="#C7A77B" />
          <stop offset="100%" stopColor="#7D5E36" />
        </linearGradient>
        <linearGradient id={ringFrontGrad} x1="12" y1="84" x2="108" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9A784C" />
          <stop offset="30%" stopColor="#F9E7C9" />
          <stop offset="58%" stopColor="#C7A77B" />
          <stop offset="100%" stopColor="#7D5E36" />
        </linearGradient>
      </defs>

      {appIcon && (
        <rect
          x="2"
          y="2"
          width="116"
          height="116"
          rx="28"
          fill={`url(#${squircleGrad})`}
          stroke="#A1845C"
          strokeOpacity="0.45"
          strokeWidth="2"
        />
      )}

      <g transform={appIcon ? "translate(4 4) scale(0.93)" : undefined}>
        {/* Orbital ring continuous back arc */}
        <ellipse
          cx="59"
          cy="62"
          rx="45"
          ry="19"
          transform="rotate(-26 59 62)"
          stroke={`url(#${brassGrad})`}
          strokeWidth="3"
          opacity="0.88"
        />

        {/* Deep Ink inner recess so the white shopping bag & home pop cleanly */}
        <ellipse cx="60" cy="64" rx="23" ry="19" fill="#171C1D" />

        {/* Upper feather wing */}
        <path
          d="M 27 54 C 31 32, 54 19, 85 18 C 78 27, 74 31, 61 36 C 48 41, 41 48, 37 58 Z"
          fill={isDark ? `url(#${wingCreamGrad})` : `url(#${wingInkGrad})`}
        />

        {/* Lower crescent wing */}
        <path
          d="M 28 73 C 33 88, 45 96, 56 105 C 53 97, 57 93, 66 94 C 81 94, 93 83, 98 69 C 87 77, 76 80, 62 79 C 47 78, 38 73, 35 67 Z"
          fill={isDark ? "#1E2526" : `url(#${wingInkGrad})`}
          stroke={isDark ? "#A1845C" : undefined}
          strokeWidth={isDark ? "0.9" : undefined}
        />

        {/* Middle diagonal brass swoop */}
        <path
          d="M 17 70 C 27 51, 52 40, 89 31 C 78 39, 68 45, 51 52 C 37 58, 28 65, 22 75 Z"
          fill={`url(#${brassGrad})`}
        />

        {/* Shopping Bag */}
        <path
          d="M 48.5 58 C 48.5 52.2, 56.5 52.2, 56.5 58"
          stroke="#F8F7F4"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M 44.5 58 H 60.5 L 62.2 76.8 C 62.3 78.1, 61.3 79.2, 60 79.2 H 45 C 43.7 79.2, 42.7 78.1, 42.8 76.8 Z"
          fill="#F8F7F4"
        />

        {/* House / Home with 2x2 window */}
        <path
          d="M 60.5 60.5 L 72.5 50.5 L 84.5 60.5 L 82.6 62.5 L 72.5 54.1 L 62.4 62.5 Z"
          fill="#F8F7F4"
        />
        <rect x="78.5" y="52.4" width="2.8" height="5" rx="0.5" fill="#F8F7F4" />
        <path
          d="M 64.5 61.2 L 72.5 54.5 L 80.5 61.2 V 75.5 C 80.5 76.4, 79.8 77.1, 78.9 77.1 H 66.1 C 65.2 77.1, 64.5 76.4, 64.5 75.5 Z"
          fill="#EAE4D9"
        />
        <rect x="69.1" y="64" width="2.6" height="2.6" rx="0.4" fill="#171C1D" />
        <rect x="73.1" y="64" width="2.6" height="2.6" rx="0.4" fill="#171C1D" />
        <rect x="69.1" y="67.8" width="2.6" height="2.6" rx="0.4" fill="#171C1D" />
        <rect x="73.1" y="67.8" width="2.6" height="2.6" rx="0.4" fill="#171C1D" />

        {/* Orbital ring front luminous arc */}
        <g transform="rotate(-26 59 62)">
          <path
            d="M 104 62 A 45 19 0 0 1 14 62"
            stroke={`url(#${ringFrontGrad})`}
            strokeWidth="3"
            strokeLinecap="butt"
          />
          <path
            d="M 41 79.4 A 45 19 0 0 1 19.2 70.1"
            stroke="#FFFBF2"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.95"
          />
        </g>

        {/* Primary 4-point sparkle star */}
        <path
          d="M 92 10 L 94 15.8 L 99.8 17.8 L 94 19.8 L 92 25.6 L 90 19.8 L 84.2 17.8 L 90 15.8 Z"
          fill={`url(#${brassGrad})`}
        />
        {isDark && (
          <path
            d="M 93 80 L 94.4 84 L 98.4 85.4 L 94.4 86.8 L 93 90.8 L 91.6 86.8 L 87.6 85.4 L 91.6 84 Z"
            fill={`url(#${brassGrad})`}
            opacity="0.95"
          />
        )}
      </g>
    </>
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {emblemCore}
    </svg>
  );
}

export function EcivreSLogo({
  variant = "compact",
  tone = "auto",
  size = "md",
  subtitle = "Discover · Connect · Trade",
  showTagline = true,
  className = "",
}: EcivreSLogoProps) {
  const uid = useId().replace(/:/g, "");
  const { resolvedAppearance } = useThemeEngine();
  const isDark = tone === "dark" || (tone === "auto" && resolvedAppearance === "dark");
  const cfg = SIZE_MAP[size];

  if (variant === "emblem" || variant === "app-icon") {
    return (
      <EcivreSEmblemSvg
        size={cfg.icon}
        tone={tone}
        appIcon={variant === "app-icon"}
        className={className}
      />
    );
  }

  if (variant === "full") {
    const wordmarkHeight = Math.round(cfg.icon * 0.88);
    const wordmarkWidth = Math.round(wordmarkHeight * 2.55);
    return (
      <div className={`inline-flex items-center gap-3 ${className}`}>
        <EcivreSEmblemSvg size={cfg.icon} tone={tone} />
        <div className="flex flex-col leading-none">
          <svg
            width={wordmarkWidth}
            height={Math.round(wordmarkHeight * 0.72)}
            viewBox="0 0 185 52"
            fill="none"
            aria-label="EcivreS"
          >
            <defs>
              <linearGradient id={`${uid}-arc`} x1="65" y1="8" x2="155" y2="20" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#8C6B40" />
                <stop offset="50%" stopColor="#F2D7B0" />
                <stop offset="100%" stopColor="#A1845C" />
              </linearGradient>
              <linearGradient id={`${uid}-word`} x1="0" y1="12" x2="180" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={isDark ? "#F7F5EF" : "#1F2425"} />
                <stop offset="72%" stopColor={isDark ? "#EAE4D9" : "#252B2C"} />
                <stop offset="100%" stopColor={isDark ? "#C7A77B" : "#644F35"} />
              </linearGradient>
            </defs>
            {/* Orbital crown arc & sparkle star over "i" */}
            <path
              d="M 70 15 C 90 1, 134 1, 148 18"
              stroke={`url(#${uid}-arc)`}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M 67 6 L 68.5 10.6 L 73.1 12.1 L 68.5 13.6 L 67 18.2 L 65.5 13.6 L 60.9 12.1 L 65.5 10.6 Z"
              fill={isDark ? "#E7CCA4" : "#A1845C"}
            />
            <text
              x="2"
              y="46"
              fill={`url(#${uid}-word)`}
              fontFamily="Georgia, 'Times New Roman', serif"
              fontSize="41"
              fontWeight="700"
              letterSpacing="-0.8"
            >
              EcivreS
            </text>
          </svg>
          {showTagline && (
            <span
              className={`${cfg.subClass} font-semibold tracking-[0.2em] uppercase mt-1 ${
                isDark ? "text-[#C7C9C4]" : "text-muted-foreground"
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      </div>
    );
  }

  // compact variant (Navbar, Sidebars, Footer)
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <EcivreSEmblemSvg size={cfg.icon} tone={tone} appIcon />
      <div className="flex flex-col leading-none">
        <span
          className={`${cfg.titleClass} font-bold tracking-[-0.02em] ${
            isDark ? "text-[#F1F0EA]" : "text-foreground"
          }`}
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          EcivreS
        </span>
        {showTagline && subtitle && (
          <span className={`${cfg.subClass} font-bold tracking-[0.09em] uppercase text-brand-brass mt-0.5`}>
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
