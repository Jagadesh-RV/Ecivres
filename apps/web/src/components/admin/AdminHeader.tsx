"use client";

import React from "react";
import { Menu, ShieldCheck, LogOut } from "lucide-react";
import { useAuthStore } from "../../stores/auth-store";
import { ThemeToggle } from "../ui/ThemeToggle";
import { EcivreSEmblemSvg } from "../brand/EcivreSLogo";

interface AdminHeaderProps {
  onToggleMobileMenu?: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({ onToggleMobileMenu }) => {
  const { user, logout } = useAuthStore();

  return (
    <header className="glass-panel border-b border-border text-foreground px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-text-secondary hover:bg-secondary hover:text-foreground transition-colors"
            aria-label="Toggle Governance Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <div className="flex items-center gap-2.5">
          <EcivreSEmblemSvg size={30} appIcon className="md:hidden" />
          <div className="hidden md:flex h-8 w-8 rounded-xl bg-role-soft border border-role-accent/30 items-center justify-center">
            <ShieldCheck className="h-4 w-4 text-role-accent" />
          </div>
          <div>
            <h1 className="text-sm sm:text-lg font-extrabold tracking-tight text-foreground truncate max-w-[180px] sm:max-w-none">
              Governance Console
            </h1>
            <p className="text-[11px] text-muted-foreground hidden sm:block">
              System Monitoring, Dispatch Telemetry &amp; Verification
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3.5">
        <ThemeToggle />

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--status-success-soft)] text-[var(--status-success)] border border-[var(--status-success)]/25 whitespace-nowrap">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-online)] animate-pulse" />
          <span className="hidden sm:inline">All Systems Operational</span>
        </span>

        <div className="flex items-center gap-2.5 border-l pl-3 border-border">
          <div className="w-8 h-8 rounded-full bg-role-accent text-role-on-accent flex items-center justify-center font-bold text-xs shrink-0">
            AD
          </div>
          <span className="text-xs text-text-secondary font-medium hidden lg:inline">
            {user?.email || "Admin User"}
          </span>
          <button
            onClick={() => logout()}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-[var(--status-error)] transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};
