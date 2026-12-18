"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  TrendingUp,
  Zap,
  ClipboardList,
  Wrench,
  Clock,
  Wallet,
  Star,
  LifeBuoy,
  PlusCircle,
  ShieldCheck,
  X,
} from "lucide-react";

export interface ProviderNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  highlight?: boolean;
}

interface ProviderSidebarProps {
  pendingBookingsCount?: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const ProviderSidebar: React.FC<ProviderSidebarProps> = ({
  pendingBookingsCount = 0,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const pathname = usePathname();

  const navItems: ProviderNavItem[] = [
    { label: "Dashboard", href: "/provider", icon: TrendingUp },
    { label: "Instant Dispatch", href: "/provider/instant-dispatch", icon: Zap, highlight: true },
    {
      label: "Client Bookings",
      href: "/provider/bookings",
      icon: ClipboardList,
      badge: pendingBookingsCount > 0 ? pendingBookingsCount : undefined,
    },
    { label: "My Services", href: "/provider/services", icon: Wrench },
    { label: "Operating Hours", href: "/provider/availability", icon: Clock },
    { label: "Revenue & Payouts", href: "/provider/earnings", icon: Wallet },
    { label: "Client Reviews", href: "/provider/reviews", icon: Star },
    { label: "Partner Support", href: "/provider/support", icon: LifeBuoy },
    { label: "Add New Service", href: "/provider/services/create", icon: PlusCircle },
  ];

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full p-4">
      <div className="space-y-5">
        <div className="px-2 py-2 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-xl bg-role-accent text-role-on-accent flex items-center justify-center font-black text-xs">
              E
            </span>
            <div>
              <h2 className="text-xs font-extrabold text-foreground uppercase tracking-[0.08em] leading-none">
                EcivreS Pro
              </h2>
              <span className="text-[10px] text-role-accent font-semibold">Partner · Sage &amp; Moss</span>
            </div>
          </div>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden text-muted-foreground hover:text-foreground p-1"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-role-accent text-role-on-accent font-semibold shadow-xs"
                    : item.highlight
                      ? "bg-role-surface text-role-deep border border-role-accent/25 hover:bg-role-soft"
                      : "text-text-secondary hover:bg-secondary hover:text-foreground"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? "text-role-on-accent"
                        : item.highlight
                          ? "text-role-accent"
                          : "text-muted-foreground group-hover:text-foreground"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="bg-[var(--status-warning-soft)] text-[var(--status-warning)] text-[11px] font-bold px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-3.5 bg-secondary rounded-2xl border border-border mt-6 flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 text-[var(--status-success)] shrink-0 mt-0.5" />
        <div>
          <p className="text-xs text-foreground font-semibold">Partner Dispatch Suite</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">Live GPS &amp; Instant Payouts</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:flex flex-col w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border shrink-0 min-h-[calc(100vh-65px)]">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#141819]/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-sidebar text-sidebar-foreground h-full shadow-2xl flex flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
