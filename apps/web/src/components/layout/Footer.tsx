"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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
  const version = process.env.NEXT_PUBLIC_APP_VERSION || "v31-instant-dispatch";

  return (
    <footer className="border-t border-slate-200/80 bg-slate-50/80 py-10 mt-auto">
      <div className="container mx-auto px-4 sm:px-6 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-slate-500">
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <span className="font-bold text-slate-900">EcivreS</span>
          <span className="hidden sm:inline text-slate-300">•</span>
          <p className="text-xs sm:text-sm">© {currentYear} EcivreS Platform. All rights reserved.</p>
          <span className="hidden sm:inline text-slate-300">•</span>
          <span className="inline-flex items-center gap-1.5 text-[11px] bg-white border border-slate-200 px-2.5 py-0.5 rounded-full text-slate-600 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
            {env} · {version}
          </span>
        </div>
        <div className="flex gap-5 text-xs sm:text-sm font-medium">
          <Link href="/customer/instant-booking" className="hover:text-indigo-600 transition-colors">
            Instant Dispatch
          </Link>
          <Link href="/customer/services" className="hover:text-slate-900 transition-colors">
            Marketplace
          </Link>
          <Link href="/provider" className="hover:text-slate-900 transition-colors">
            Partner Portal
          </Link>
          <Link href="/login" className="hover:text-slate-900 transition-colors">
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}
