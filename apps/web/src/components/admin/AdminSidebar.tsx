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
        <div className="px-2 py-2 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-xl bg-role-accent text-role-on-accent flex items-center justify-center font-black text-xs">
              E
            </span>
            <div>
              <h2 className="text-xs font-extrabold text-foreground uppercase tracking-[0.08em] leading-none">
                EcivreS Ops
              </h2>
              <span className="text-[10px] text-role-accent font-semibold">Governance · Slate Indigo</span>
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
                    : "text-text-secondary hover:bg-secondary hover:text-foreground"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-role-on-accent" : "text-muted-foreground group-hover:text-foreground"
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

      <div className="p-3.5 bg-secondary rounded-2xl border border-border mt-6">
        <p className="text-xs text-foreground font-semibold">Governance &amp; Ops Console</p>
        <p className="text-[11px] text-muted-foreground mt-0.5">Role-scoped accents active</p>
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
