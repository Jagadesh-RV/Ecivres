"use client";

import React from "react";
import { Menu, ShieldCheck, LogOut } from "lucide-react";
import { useAuthStore } from "../../stores/auth-store";

interface AdminHeaderProps {
  onToggleMobileMenu?: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({ onToggleMobileMenu }) => {
  const { user, logout } = useAuthStore();

  return (
    <header className="bg-[#0E0F12]/95 backdrop-blur-md border-b border-[#26282E] text-[#FAF8F4] px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-[#C5C1B8] hover:bg-[#1B1D22] hover:text-white transition-colors"
            aria-label="Toggle Governance Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
            <ShieldCheck className="h-4 w-4 text-rose-400" />
          </div>
          <div>
            <h1 className="text-sm sm:text-lg font-extrabold tracking-tight text-white truncate max-w-[180px] sm:max-w-none">
              Governance Console
            </h1>
            <p className="text-[11px] text-[#A19E95] hidden sm:block">
              System Monitoring, Dispatch Telemetry & Verification
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-500/10 text-teal-300 border border-teal-500/20 whitespace-nowrap">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-400 animate-pulse" />
          <span className="hidden sm:inline">All Systems Operational</span>
        </span>

        <div className="flex items-center gap-2.5 border-l pl-3 border-[#26282E]">
          <div className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
            AD
          </div>
          <span className="text-xs text-[#D6D2C9] font-medium hidden lg:inline">
            {user?.email || "Admin User"}
          </span>
          <button
            onClick={() => logout()}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#A19E95] hover:text-red-400 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};
