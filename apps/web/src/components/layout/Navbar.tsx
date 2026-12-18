"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Zap, ShieldCheck, ArrowRight } from "lucide-react";
import { useAuthStore } from "../../stores/auth-store";
import { Button } from "../ui/button";
import { ThemeToggle } from "../ui/ThemeToggle";
import { EcivreSLogo } from "../brand/EcivreSLogo";
import { UserNav } from "./UserNav";
import { NotificationBell } from "./NotificationBell";

export function Navbar() {
  const pathname = usePathname();
  const { isAuthenticated, user } = useAuthStore();

  if (
    pathname?.startsWith("/customer") ||
    pathname?.startsWith("/provider") ||
    pathname?.startsWith("/admin")
  ) {
    return null;
  }

  const portalHref =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN"
      ? "/admin"
      : user?.role === "PROVIDER"
        ? "/provider"
        : "/customer";

  return (
    <header className="sticky top-0 z-50 border-b border-border glass-panel">
      <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="group transition-transform hover:scale-[1.02]">
            <EcivreSLogo variant="compact" size="sm" subtitle="Discover · Connect · Trade" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            <Link
              href="/customer/instant-booking"
              className="inline-flex items-center gap-1.5 hover:text-role-accent transition-colors"
            >
              <Zap className="h-3.5 w-3.5 text-role-accent" />
              Instant Dispatch
            </Link>
            <Link href="/customer/services" className="hover:text-foreground transition-colors">
              Marketplace
            </Link>
            <Link href="/login/provider" className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-brass" />
              Partner Portal
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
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
                <Button variant="brand" size="sm">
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
