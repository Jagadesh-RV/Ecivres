"use client";

import React from "react";
import Link from "next/link";
import { Menu, Zap, LogOut } from "lucide-react";
import { useAuthStore } from "../../stores/auth-store";
import { ThemeToggle } from "../ui/ThemeToggle";
import { NotificationBellDropdown } from "../notifications/NotificationBellDropdown";
import { EcivreSEmblemSvg } from "../brand/EcivreSLogo";

interface CustomerHeaderProps {
  title?: string;
  onToggleMobileMenu?: () => void;
}

export const CustomerHeader: React.FC<CustomerHeaderProps> = ({
  title = "Customer Workspace",
  onToggleMobileMenu,
}) => {
  const { user, logout } = useAuthStore();

  const fullName = user?.customerProfile
    ? `${user.customerProfile.firstName} ${user.customerProfile.lastName}`
    : user?.email || "Customer";

  return (
    <header className="glass-panel border-b border-border px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-foreground hover:bg-secondary transition-colors"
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
          <p className="text-[11px] text-muted-foreground hidden sm:block font-medium">
            Signed in as {fullName}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <NotificationBellDropdown />

        <Link
          href="/customer/instant-booking"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-full text-role-on-accent bg-role-accent hover:bg-role-strong transition-colors shadow-xs whitespace-nowrap"
        >
          <Zap className="h-3.5 w-3.5" />
          Book Instantly
        </Link>

        <div className="flex items-center gap-2.5 border-l pl-3 border-border">
          <div className="w-8 h-8 rounded-full bg-role-soft text-role-deep border border-role-accent/30 flex items-center justify-center font-bold text-xs uppercase shrink-0">
            {fullName.substring(0, 2)}
          </div>
          <button
            onClick={() => logout()}
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-[var(--status-error)] transition-colors hidden sm:inline-flex cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};
