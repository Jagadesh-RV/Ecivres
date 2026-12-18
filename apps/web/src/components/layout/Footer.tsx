"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { EcivreSLogo } from "../brand/EcivreSLogo";

export function Footer() {
  const pathname = usePathname();
  if (
    pathname?.startsWith("/customer") ||
    pathname?.startsWith("/provider") ||
    pathname?.startsWith("/admin")
  ) {
    return null;
  }

  const currentYear = new Date().getFullYear();
  const env = process.env.NEXT_PUBLIC_ENVIRONMENT || process.env.NODE_ENV || "staging";
  const version = process.env.NEXT_PUBLIC_APP_VERSION || "porcelain-ink";

  return (
    <footer className="border-t border-border bg-secondary py-10 mt-auto">
      <div className="container mx-auto px-4 sm:px-6 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <EcivreSLogo variant="compact" size="xs" showTagline={false} />
          <span className="hidden sm:inline text-border-strong">•</span>
          <p className="text-xs sm:text-sm">© {currentYear} EcivreS Marketplace. Discover · Connect · Trade.</p>
          <span className="hidden sm:inline text-border-strong">•</span>
          <span className="inline-flex items-center gap-1.5 text-[11px] bg-surface border border-border px-2.5 py-0.5 rounded-full text-foreground font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-online)] inline-block animate-pulse" />
            {env} · {version}
          </span>
        </div>
        <div className="flex gap-5 text-xs sm:text-sm font-semibold">
          <Link href="/customer/instant-booking" className="hover:text-role-accent transition-colors">
            Instant Dispatch
          </Link>
          <Link href="/customer/services" className="hover:text-foreground transition-colors">
            Marketplace
          </Link>
          <Link href="/login/provider" className="hover:text-foreground transition-colors">
            Partner Console
          </Link>
          <Link href="/login/customer" className="hover:text-foreground transition-colors">
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}
