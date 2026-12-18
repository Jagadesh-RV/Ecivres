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
      badgeClass: "bg-secondary text-foreground border-border",
      description: `${stats.totalCustomersCount} Customers · ${stats.totalProvidersCount} Providers`,
    },
    {
      title: "Gross Platform Volume",
      value: `$${stats.platformGrossVolume.toFixed(2)}`,
      icon: DollarSign,
      badgeClass: "bg-[var(--status-success-soft)] text-[var(--status-success)] border-[var(--status-success)]/25",
      description: "Completed transaction volume",
    },
    {
      title: "Pending Verification",
      value: stats.pendingProvidersCount,
      icon: Clock,
      badgeClass: "bg-[var(--status-warning-soft)] text-[var(--status-warning)] border-[var(--status-warning)]/25",
      description: "Partners awaiting approval",
    },
    {
      title: "Service Reservations",
      value: stats.totalBookingsCount,
      icon: ClipboardCheck,
      badgeClass: "bg-role-soft text-role-deep border-role-accent/25",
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
            className="p-5 rounded-2xl border border-border bg-card shadow-2xs hover:shadow-md hover:border-role-accent/40 transition-all duration-200 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                {card.title}
              </span>
              <span className={`h-9 w-9 rounded-xl border flex items-center justify-center ${card.badgeClass}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums">
                {card.value}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{card.description}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
