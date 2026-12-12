"use client";

import React from "react";
import Link from "next/link";
import { Menu, Zap, LogOut } from "lucide-react";
import { useAuthStore } from "../../stores/auth-store";
import { NotificationBellDropdown } from "../notifications/NotificationBellDropdown";

interface CustomerHeaderProps {
  title?: string;
  onToggleMobileMenu?: () => void;
}

export const CustomerHeader: React.FC<CustomerHeaderProps> = ({
  title = "Customer Workspace",
  onToggleMobileMenu,
}) => {
  const { user, logout } = useAuthStore();

  const fullName = user?.customerProfile
    ? `${user.customerProfile.firstName} ${user.customerProfile.lastName}`
    : user?.email || "Customer";

  return (
    <header className="glass-panel border-b border-[#E5DFD3] px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-[#141416] hover:bg-[#EFECE4] transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <div>
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-[#141416] truncate max-w-[180px] sm:max-w-none">
            {title}
          </h1>
          <p className="text-[11px] text-[#66635B] hidden sm:block font-medium">
            Signed in as {fullName}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <NotificationBellDropdown />

        <Link
          href="/customer/instant-booking"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-full text-white bg-[#E14D2A] hover:bg-[#C93F1E] transition-colors shadow-xs shadow-[#E14D2A]/25 whitespace-nowrap"
        >
          <Zap className="h-3.5 w-3.5" />
          Book Instantly
        </Link>

        <div className="flex items-center gap-2.5 border-l pl-3 border-[#E5DFD3]">
          <div className="w-8 h-8 rounded-full bg-[#141416] text-[#FAF8F4] flex items-center justify-center font-bold text-xs uppercase shrink-0">
            {fullName.substring(0, 2)}
          </div>
          <button
            onClick={() => logout()}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#66635B] hover:text-red-600 transition-colors hidden sm:inline-flex cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};
