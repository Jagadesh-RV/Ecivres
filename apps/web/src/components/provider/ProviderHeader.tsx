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
    <header className="bg-slate-950/95 backdrop-blur-md border-b border-slate-800 text-white px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <div>
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate max-w-[180px] sm:max-w-none">
            {title}
          </h1>
          <p className="text-[11px] text-slate-400 hidden sm:block">
            Live Dispatch, Service Listings & Revenue Controls
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <NotificationBellDropdown />

        <Link
          href="/provider/instant-dispatch"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl text-amber-300 bg-amber-500/15 border border-amber-400/25 hover:bg-amber-500/25 transition-colors whitespace-nowrap"
        >
          <Zap className="h-3.5 w-3.5" />
          Instant Console
        </Link>

        <Link
          href="/provider/services/create"
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-xs whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Service
        </Link>

        <div className="flex items-center gap-2.5 border-l pl-3 border-slate-800">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
            {title.substring(0, 2)}
          </div>
          <button
            onClick={() => logout()}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-red-400 transition-colors hidden sm:inline-flex cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};
