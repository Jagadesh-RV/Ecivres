"use client";

import React from "react";
import Link from "next/link";
import { Menu, Plus, Zap, LogOut } from "lucide-react";
import { useAuthStore } from "../../stores/auth-store";
import { ThemeToggle } from "../ui/ThemeToggle";
import { NotificationBellDropdown } from "../notifications/NotificationBellDropdown";
import { EcivreSEmblemSvg } from "../brand/EcivreSLogo";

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
    <header className="glass-panel border-b border-border text-foreground px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-text-secondary hover:bg-secondary hover:text-foreground transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <EcivreSEmblemSvg size={30} appIcon className="md:hidden" />
        <div>
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-foreground truncate max-w-[180px] sm:max-w-none">
            {title}
          </h1>
          <p className="text-[11px] text-muted-foreground hidden sm:block">
            Live Dispatch, Service Listings &amp; Revenue Controls
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <NotificationBellDropdown />

        <Link
          href="/provider/instant-dispatch"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-full text-role-deep bg-role-soft border border-role-accent/25 hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <Zap className="h-3.5 w-3.5 text-role-accent" />
          Instant Console
        </Link>

        <Link
          href="/provider/services/create"
          className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-bold rounded-full text-role-on-accent bg-role-accent hover:bg-role-strong transition-colors shadow-xs whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Service
        </Link>

        <div className="flex items-center gap-2.5 border-l pl-3 border-border">
          <div className="w-8 h-8 rounded-full bg-role-soft border border-role-accent/30 text-role-deep flex items-center justify-center font-bold text-xs uppercase shrink-0">
            {title.substring(0, 2)}
          </div>
          <button
            onClick={() => logout()}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-[var(--status-error)] transition-colors hidden sm:inline-flex cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};
