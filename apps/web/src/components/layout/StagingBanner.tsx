"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";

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
      className="bg-[#141416] text-[#D6D2C9] px-4 py-1 text-[11px] font-medium flex items-center justify-between border-b border-[#26282E]"
    >
      <div className="flex items-center gap-2 mx-auto sm:mx-0">
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#E14D2A]/15 text-[#FF8A6B] border border-[#E14D2A]/30 text-[10px] font-bold uppercase tracking-wider">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-400 animate-pulse" />
          {env}
        </span>
        <span className="truncate">
          EcivreS Platform Sandbox · Real-Time Dispatch & Scheduled Marketplace Active
        </span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="hidden sm:inline-flex items-center gap-1 text-[#A19E95] hover:text-white px-2 py-0.5 rounded text-[11px] transition-colors cursor-pointer"
        aria-label="Dismiss banner"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
