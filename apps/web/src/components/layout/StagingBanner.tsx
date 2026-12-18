"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { EcivreSEmblemSvg } from "../brand/EcivreSLogo";

export function StagingBanner() {
  const [mounted, setMounted] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const env = process.env.NEXT_PUBLIC_ENVIRONMENT || process.env.NODE_ENV || "staging";
  const isStagingOrDev = env === "staging" || env === "development";

  if (!mounted || !isStagingOrDev || dismissed) {
    return null;
  }

  return (
    <div
      role="banner"
      aria-label="Environment Indicator"
      className="bg-brand-ink text-brand-porcelain px-4 py-1 text-[11px] font-medium flex items-center justify-between border-b border-white/10"
    >
      <div className="flex items-center gap-2 mx-auto sm:mx-0">
        <EcivreSEmblemSvg size={16} tone="dark" />
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/10 text-brand-porcelain border border-white/15 text-[10px] font-bold uppercase tracking-wider">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-online)] animate-pulse" />
          {env}
        </span>
        <span className="truncate text-[#C7C9C4]">
          EcivreS Platform Sandbox · Real-Time Dispatch &amp; Scheduled Marketplace Active
        </span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="hidden sm:inline-flex items-center gap-1 text-[#949B98] hover:text-white px-2 py-0.5 rounded text-[11px] transition-colors cursor-pointer"
        aria-label="Dismiss banner"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
