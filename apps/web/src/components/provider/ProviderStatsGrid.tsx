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
      badgeClass: "bg-emerald-50 text-emerald-600 border-emerald-100",
      description: "Completed booking settlements",
    },
    {
      title: "Pending Requests",
      value: stats.pendingBookingsCount,
      icon: BellRing,
      badgeClass: "bg-amber-50 text-amber-600 border-amber-100",
      description: "Awaiting confirmation",
    },
    {
      title: "Total Bookings",
      value: stats.totalBookingsCount,
      icon: BarChart3,
      badgeClass: "bg-sky-50 text-sky-600 border-sky-100",
      description: "All scheduled & instant orders",
    },
    {
      title: "Active Listings",
      value: stats.activeServicesCount,
      icon: Wrench,
      badgeClass: "bg-indigo-50 text-indigo-600 border-indigo-100",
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
            className="p-5 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:shadow-md hover:border-indigo-200 transition-all duration-200 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {card.title}
              </span>
              <span className={`h-9 w-9 rounded-xl border flex items-center justify-center ${card.badgeClass}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
                {card.value}
              </p>
              <p className="text-xs text-slate-400 mt-1">{card.description}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
