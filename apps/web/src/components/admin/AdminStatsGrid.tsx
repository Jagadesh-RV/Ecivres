import React from "react";
import { Users, DollarSign, Clock, ClipboardCheck } from "lucide-react";

export interface AdminStats {
  totalUsersCount: number;
  totalCustomersCount: number;
  totalProvidersCount: number;
  verifiedProvidersCount: number;
  pendingProvidersCount: number;
  totalBookingsCount: number;
  platformGrossVolume: number;
}

interface AdminStatsGridProps {
  stats: AdminStats;
}

export const AdminStatsGrid: React.FC<AdminStatsGridProps> = ({ stats }) => {
  const cards = [
    {
      title: "Total Platform Users",
      value: stats.totalUsersCount,
      icon: Users,
      badgeClass: "bg-sky-50 text-sky-600 border-sky-100",
      description: `${stats.totalCustomersCount} Customers · ${stats.totalProvidersCount} Providers`,
    },
    {
      title: "Gross Platform Volume",
      value: `$${stats.platformGrossVolume.toFixed(2)}`,
      icon: DollarSign,
      badgeClass: "bg-emerald-50 text-emerald-600 border-emerald-100",
      description: "Completed transaction volume",
    },
    {
      title: "Pending Verification",
      value: stats.pendingProvidersCount,
      icon: Clock,
      badgeClass: "bg-amber-50 text-amber-600 border-amber-100",
      description: "Partners awaiting approval",
    },
    {
      title: "Service Reservations",
      value: stats.totalBookingsCount,
      icon: ClipboardCheck,
      badgeClass: "bg-indigo-50 text-indigo-600 border-indigo-100",
      description: "Scheduled & instant bookings",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <div
            key={index}
            className="p-5 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200 flex flex-col justify-between"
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
