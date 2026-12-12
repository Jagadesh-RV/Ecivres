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
  const version = process.env.NEXT_PUBLIC_APP_VERSION || "v31-obsidian-edition";

  return (
    <footer className="border-t border-[#E5DFD3] bg-[#EFECE4] py-10 mt-auto">
      <div className="container mx-auto px-4 sm:px-6 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-[#66635B]">
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <span className="font-extrabold tracking-tight text-[#141416]">EcivreS</span>
          <span className="hidden sm:inline text-[#C9C0AE]">•</span>
          <p className="text-xs sm:text-sm">© {currentYear} EcivreS Marketplace. Precision Service Dispatch.</p>
          <span className="hidden sm:inline text-[#C9C0AE]">•</span>
          <span className="inline-flex items-center gap-1.5 text-[11px] bg-white border border-[#E5DFD3] px-2.5 py-0.5 rounded-full text-[#141416] font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-600 inline-block animate-pulse" />
            {env} · {version}
          </span>
        </div>
        <div className="flex gap-5 text-xs sm:text-sm font-semibold">
          <Link href="/customer/instant-booking" className="hover:text-[#E14D2A] transition-colors">
            Instant Dispatch
          </Link>
          <Link href="/customer/services" className="hover:text-[#141416] transition-colors">
            Marketplace
          </Link>
          <Link href="/login/provider" className="hover:text-[#141416] transition-colors">
            Partner Console
          </Link>
          <Link href="/login/customer" className="hover:text-[#141416] transition-colors">
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}
