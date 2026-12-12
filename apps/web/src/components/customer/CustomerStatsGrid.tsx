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
      badgeClass: "bg-[#FFF1ED] text-[#E14D2A] border-[#FAD4C8]",
      description: "Pending & confirmed appointments",
    },
    {
      title: "Completed Services",
      value: stats.completedBookings,
      icon: CheckCircle2,
      badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
      description: "Successfully fulfilled",
    },
    {
      title: "Total Spent",
      value: `$${stats.totalSpent.toFixed(2)}`,
      icon: CreditCard,
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      description: "Lifetime service payments",
    },
    {
      title: "Unread Alerts",
      value: stats.unreadNotifications,
      icon: Bell,
      badgeClass: "bg-[#F4EFE6] text-[#141416] border-[#E5DFD3]",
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
