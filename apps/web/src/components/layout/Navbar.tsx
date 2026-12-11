"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Zap, ShieldCheck, ArrowRight } from "lucide-react";
import { useAuthStore } from "../../stores/auth-store";
import { Button } from "../ui/button";
import { UserNav } from "./UserNav";
import { NotificationBell } from "./NotificationBell";

export function Navbar() {
  const pathname = usePathname();
  const { isAuthenticated, user } = useAuthStore();

  // Hide global marketing navbar inside role portals where dedicated workspace headers are active
  if (
    pathname?.startsWith("/customer") ||
    pathname?.startsWith("/provider") ||
    pathname?.startsWith("/admin")
  ) {
    return null;
  }

  const portalHref =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "PROVIDER"
        ? "/provider"
        : "/customer";

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 glass-panel">
      <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 text-white flex items-center justify-center font-black text-base shadow-sm shadow-indigo-600/30 group-hover:scale-105 transition-transform">
              E
            </span>
            <div className="flex flex-col">
              <span className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                EcivreS
              </span>
              <span className="text-[10px] font-semibold tracking-wider uppercase text-indigo-600">
                On-Demand Marketplace
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link
              href="/customer/instant-booking"
              className="inline-flex items-center gap-1.5 hover:text-indigo-600 transition-colors"
            >
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              Instant Dispatch
            </Link>
            <Link href="/customer/services" className="hover:text-slate-900 transition-colors">
              Scheduled Services
            </Link>
            <Link href="/provider" className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Become a Partner
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link href={portalHref} className="hidden sm:inline-flex">
                <Button size="sm" variant="outline">
                  Open Workspace <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
              <NotificationBell />
              <UserNav />
            </>
          ) : (
            <>
              <Link href="/login/customer">
                <Button variant="ghost" size="sm">
                  Customer Login
                </Button>
              </Link>
              <Link href="/login/provider">
                <Button variant="outline" size="sm">
                  Provider Login
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">
                  Get Started <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
