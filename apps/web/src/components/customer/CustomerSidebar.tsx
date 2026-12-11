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
        <div className="px-2 py-2 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
              E
            </span>
            <div>
              <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider leading-none">
                EcivreS
              </h2>
              <span className="text-[10px] text-slate-400 font-semibold">Customer Portal</span>
            </div>
          </div>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden text-slate-400 hover:text-slate-700 p-1 rounded-lg"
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
                    ? "bg-indigo-600 text-white font-semibold shadow-sm shadow-indigo-600/20"
                    : item.highlight
                      ? "text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/80"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? "text-white"
                        : item.highlight
                          ? "text-indigo-600"
                          : "text-slate-400 group-hover:text-slate-700"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isActive ? "bg-white text-indigo-700" : "bg-indigo-600 text-white"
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

      <div className="p-3.5 bg-gradient-to-br from-slate-50 to-indigo-50/50 rounded-2xl border border-slate-200/80 mt-6">
        <p className="text-xs text-slate-800 font-bold">24/7 Customer Desk</p>
        <p className="text-[11px] text-slate-500 mt-0.5">Instant dispatch help & disputes</p>
        <a
          href="mailto:support@ecivres.local"
          className="mt-2 inline-block text-xs font-semibold text-indigo-600 hover:underline"
        >
          support@ecivres.local
        </a>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200/80 shrink-0 min-h-[calc(100vh-65px)]">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-white h-full shadow-2xl flex flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
