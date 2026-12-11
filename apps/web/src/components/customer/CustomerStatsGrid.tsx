import React from "react";
import { Clock, CheckCircle2, CreditCard, Bell } from "lucide-react";

export interface CustomerStats {
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  unreadNotifications: number;
  totalSpent: number;
}

interface CustomerStatsGridProps {
  stats: CustomerStats;
}

export const CustomerStatsGrid: React.FC<CustomerStatsGridProps> = ({ stats }) => {
  const cards = [
    {
      title: "Active Bookings",
      value: stats.activeBookings,
      icon: Clock,
      badgeClass: "bg-indigo-50 text-indigo-600 border-indigo-100",
      description: "Pending & confirmed appointments",
    },
    {
      title: "Completed Services",
      value: stats.completedBookings,
      icon: CheckCircle2,
      badgeClass: "bg-emerald-50 text-emerald-600 border-emerald-100",
      description: "Successfully fulfilled",
    },
    {
      title: "Total Spent",
      value: `$${stats.totalSpent.toFixed(2)}`,
      icon: CreditCard,
      badgeClass: "bg-amber-50 text-amber-600 border-amber-100",
      description: "Lifetime service payments",
    },
    {
      title: "Unread Alerts",
      value: stats.unreadNotifications,
      icon: Bell,
      badgeClass: "bg-violet-50 text-violet-600 border-violet-100",
      description: "Dispatch & booking notifications",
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
