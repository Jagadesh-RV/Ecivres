"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Zap,
  CalendarPlus,
  CalendarCheck,
  Bell,
  Heart,
  MapPin,
  CreditCard,
  Star,
  LifeBuoy,
  Settings,
  X,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  highlight?: boolean;
}

interface CustomerSidebarProps {
  unreadCount?: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const CustomerSidebar: React.FC<CustomerSidebarProps> = ({
  unreadCount = 0,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const pathname = usePathname();

  const navItems: NavItem[] = [
    { label: "Overview", href: "/customer", icon: LayoutDashboard },
    { label: "Book Instantly", href: "/customer/instant-booking", icon: Zap, highlight: true },
    { label: "Schedule a Service", href: "/customer/services", icon: CalendarPlus },
    { label: "My Bookings", href: "/customer/bookings", icon: CalendarCheck },
    {
      label: "Notifications",
      href: "/customer/notifications",
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { label: "Saved Favorites", href: "/customer/favorites", icon: Heart },
    { label: "Saved Addresses", href: "/customer/addresses", icon: MapPin },
    { label: "Payment Methods", href: "/customer/payment-methods", icon: CreditCard },
    { label: "My Reviews", href: "/customer/reviews", icon: Star },
    { label: "Help & Support", href: "/customer/support", icon: LifeBuoy },
    { label: "Account Settings", href: "/customer/settings", icon: Settings },
  ];

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full p-4">
      <div className="space-y-5">
        <div className="px-2 py-2 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-2.5">
            <span className="relative h-8 w-8 rounded-xl bg-role-accent text-role-on-accent flex items-center justify-center font-black text-xs">
              E
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-brand-brass ring-2 ring-surface" />
            </span>
            <div>
              <h2 className="text-xs font-extrabold text-foreground uppercase tracking-[0.08em] leading-none">
                EcivreS
              </h2>
              <span className="text-[10px] text-role-accent font-semibold">Customer · Mineral Teal</span>
            </div>
          </div>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden text-muted-foreground hover:text-foreground p-1 rounded-lg"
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
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isActive ? "bg-surface text-foreground" : "bg-role-accent text-role-on-accent"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 bg-secondary rounded-2xl border border-border mt-6">
        <p className="text-xs text-foreground font-extrabold">24/7 Concierge Support</p>
        <p className="text-[11px] text-muted-foreground mt-0.5">Dispatch help &amp; dispute protection</p>
        <a
          href="mailto:support@ecivres.local"
          className="mt-2 inline-block text-xs font-bold text-role-accent hover:underline"
        >
          support@ecivres.local
        </a>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:flex flex-col w-64 bg-sidebar border-r border-sidebar-border shrink-0 min-h-[calc(100vh-65px)]">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#141819]/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-sidebar h-full shadow-2xl flex flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
