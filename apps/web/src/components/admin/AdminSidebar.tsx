"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Zap,
  Users,
  Building2,
  Tags,
  Ticket,
  ShieldAlert,
  Scale,
  BarChart3,
  Receipt,
  FileSearch,
  Settings,
  X,
} from "lucide-react";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface AdminSidebarProps {
  pendingApplicationsCount?: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  pendingApplicationsCount = 0,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const pathname = usePathname();

  const navItems: AdminNavItem[] = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Instant Dispatch Monitor", href: "/admin/dispatch", icon: Zap },
    { label: "User Accounts", href: "/admin/users", icon: Users },
    {
      label: "Provider Verification",
      href: "/admin/providers",
      icon: Building2,
      badge: pendingApplicationsCount > 0 ? pendingApplicationsCount : undefined,
    },
    { label: "Category Management", href: "/admin/categories", icon: Tags },
    { label: "Promotions & Coupons", href: "/admin/coupons", icon: Ticket },
    { label: "Review Moderation", href: "/admin/reviews", icon: ShieldAlert },
    { label: "Disputes & Support", href: "/admin/disputes", icon: Scale },
    { label: "Revenue & Analytics", href: "/admin/analytics", icon: BarChart3 },
    { label: "Transaction Ledger", href: "/admin/transactions", icon: Receipt },
    { label: "Security Audit Logs", href: "/admin/audit", icon: FileSearch },
    { label: "Platform Settings", href: "/admin/settings", icon: Settings },
  ];

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full p-4">
      <div className="space-y-5">
        <div className="px-2 py-2 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-rose-600 to-red-700 text-white flex items-center justify-center font-black text-xs">
              E
            </span>
            <div>
              <h2 className="text-xs font-extrabold text-white uppercase tracking-wider leading-none">
                EcivreS Ops
              </h2>
              <span className="text-[10px] text-rose-400 font-semibold">Governance Console</span>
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
                    ? "bg-rose-600 text-white font-semibold shadow-sm shadow-rose-600/25"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-white" : "text-slate-400 group-hover:text-white"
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

      <div className="p-3.5 bg-slate-900 rounded-2xl border border-slate-800 mt-6">
        <p className="text-xs text-slate-200 font-semibold">Super Admin Mode</p>
        <p className="text-[11px] text-slate-500 mt-0.5">Governance & Audit Active</p>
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
