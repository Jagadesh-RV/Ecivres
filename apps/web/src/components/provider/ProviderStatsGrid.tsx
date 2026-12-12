import React from "react";
import { Wallet, BellRing, BarChart3, Wrench } from "lucide-react";

export interface ProviderStats {
  activeServicesCount: number;
  totalBookingsCount: number;
  pendingBookingsCount: number;
  totalEarnings: number;
}

interface ProviderStatsGridProps {
  stats: ProviderStats;
}

export const ProviderStatsGrid: React.FC<ProviderStatsGridProps> = ({ stats }) => {
  const cards = [
    {
      title: "Total Revenue",
      value: `$${stats.totalEarnings.toFixed(2)}`,
      icon: Wallet,
      badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
      description: "Completed booking settlements",
    },
    {
      title: "Pending Requests",
      value: stats.pendingBookingsCount,
      icon: BellRing,
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      description: "Awaiting confirmation",
    },
    {
      title: "Total Bookings",
      value: stats.totalBookingsCount,
      icon: BarChart3,
      badgeClass: "bg-[#F4EFE6] text-[#141416] border-[#E5DFD3]",
      description: "All scheduled & instant orders",
    },
    {
      title: "Active Listings",
      value: stats.activeServicesCount,
      icon: Wrench,
      badgeClass: "bg-[#FFF1ED] text-[#E14D2A] border-[#FAD4C8]",
      description: "Published marketplace services",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <div
            key={index}
            className="p-5 rounded-2xl border border-[#E5DFD3] bg-white shadow-2xs hover:shadow-md hover:border-[#141416]/25 transition-all duration-200 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#66635B]">
                {card.title}
              </span>
              <span className={`h-9 w-9 rounded-xl border flex items-center justify-center ${card.badgeClass}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-extrabold text-[#141416] tabular-nums">
                {card.value}
              </p>
              <p className="text-xs text-[#8A857B] mt-1">{card.description}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
