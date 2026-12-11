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
        <div className="px-2 py-2 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center font-black text-xs">
              E
            </span>
            <div>
              <h2 className="text-xs font-extrabold text-white uppercase tracking-wider leading-none">
                EcivreS Pro
              </h2>
              <span className="text-[10px] text-indigo-400 font-semibold">Partner Portal</span>
            </div>
          </div>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden text-slate-400 hover:text-white p-1"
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
                    ? "bg-indigo-600 text-white font-semibold shadow-sm shadow-indigo-600/30"
                    : item.highlight
                      ? "bg-amber-500/10 text-amber-300 border border-amber-500/20 hover:bg-amber-500/20"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? "text-white"
                        : item.highlight
                          ? "text-amber-400"
                          : "text-slate-400 group-hover:text-white"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="bg-amber-500 text-slate-950 text-[11px] font-bold px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-3.5 bg-slate-800/80 rounded-2xl border border-slate-700/80 mt-6 flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-xs text-slate-200 font-semibold">Partner Dispatch Suite</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Live GPS & Instant Payouts</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:flex flex-col w-64 bg-slate-950 text-white border-r border-slate-800 shrink-0 min-h-[calc(100vh-65px)]">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-slate-950 text-white h-full shadow-2xl flex flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
