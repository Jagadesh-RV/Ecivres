"use client";

import React from "react";
import Link from "next/link";
import { Menu, Plus, Zap, LogOut } from "lucide-react";
import { useAuthStore } from "../../stores/auth-store";
import { NotificationBellDropdown } from "../notifications/NotificationBellDropdown";

interface ProviderHeaderProps {
  businessName?: string;
  onToggleMobileMenu?: () => void;
}

export const ProviderHeader: React.FC<ProviderHeaderProps> = ({
  businessName,
  onToggleMobileMenu,
}) => {
  const { user, logout } = useAuthStore();

  const title = businessName || user?.providerProfile?.businessName || "Provider Workspace";

  return (
    <header className="bg-[#121316]/95 backdrop-blur-md border-b border-[#26282E] text-[#FAF8F4] px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-[#C5C1B8] hover:bg-[#1E2026] hover:text-white transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <div>
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate max-w-[180px] sm:max-w-none">
            {title}
          </h1>
          <p className="text-[11px] text-[#A19E95] hidden sm:block">
            Live Dispatch, Service Listings & Revenue Controls
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <NotificationBellDropdown />

        <Link
          href="/provider/instant-dispatch"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-full text-amber-300 bg-amber-500/15 border border-amber-400/25 hover:bg-amber-500/25 transition-colors whitespace-nowrap"
        >
          <Zap className="h-3.5 w-3.5" />
          Instant Console
        </Link>

        <Link
          href="/provider/services/create"
          className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-bold rounded-full text-white bg-[#E14D2A] hover:bg-[#C93F1E] transition-colors shadow-xs whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Service
        </Link>

        <div className="flex items-center gap-2.5 border-l pl-3 border-[#26282E]">
          <div className="w-8 h-8 rounded-full bg-[#272930] border border-[#3B3E47] text-[#FAF8F4] flex items-center justify-center font-bold text-xs uppercase shrink-0">
            {title.substring(0, 2)}
          </div>
          <button
            onClick={() => logout()}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#A19E95] hover:text-red-400 transition-colors hidden sm:inline-flex cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};
