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
        <div className="px-2 py-2 flex items-center justify-between border-b border-[#26282E]">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-xl bg-rose-600 text-white flex items-center justify-center font-black text-xs">
              E
            </span>
            <div>
              <h2 className="text-xs font-extrabold text-[#FAF8F4] uppercase tracking-[0.08em] leading-none">
                EcivreS Ops
              </h2>
              <span className="text-[10px] text-rose-400 font-semibold">Governance Console</span>
            </div>
          </div>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden text-[#A19E95] hover:text-white p-1"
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
                    ? "bg-rose-600 text-white font-semibold shadow-sm"
                    : "text-[#C5C1B8] hover:bg-[#1B1D22] hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-white" : "text-[#8A857B] group-hover:text-white"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="bg-amber-400 text-[#141416] text-[11px] font-bold px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-3.5 bg-[#1B1D22] rounded-2xl border border-[#2A2C34] mt-6">
        <p className="text-xs text-[#FAF8F4] font-semibold">Super Admin Mode</p>
        <p className="text-[11px] text-[#A19E95] mt-0.5">Governance & Audit Active</p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:flex flex-col w-64 bg-[#0E0F12] text-white border-r border-[#26282E] shrink-0 min-h-[calc(100vh-65px)]">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-[#0E0F12] text-white h-full shadow-2xl flex flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
