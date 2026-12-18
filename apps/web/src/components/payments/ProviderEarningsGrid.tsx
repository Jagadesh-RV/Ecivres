import React from "react";

export interface EarningsSummary {
  grossRevenue: number;
  platformFeeRate: number;
  totalPlatformFees: number;
  netEarnings: number;
  completedTransactionsCount: number;
}

interface ProviderEarningsGridProps {
  summary: EarningsSummary;
}

export const ProviderEarningsGrid: React.FC<ProviderEarningsGridProps> = ({ summary }) => {
  const cards = [
    {
      title: "Gross Sales Revenue",
      value: `$${summary.grossRevenue.toFixed(2)}`,
      icon: "💵",
      color: "bg-[var(--status-success-soft)] text-[var(--status-success)] border-emerald-100",
      description: "Total completed client payments",
    },
    {
      title: "Net Earnings (Payouts)",
      value: `$${summary.netEarnings.toFixed(2)}`,
      icon: "💰",
      color: "bg-role-surface text-role-deep border-role-accent/25",
      description: "Available for instant bank payout",
    },
    {
      title: "Platform Fees (10%)",
      value: `$${summary.totalPlatformFees.toFixed(2)}`,
      icon: "🏛️",
      color: "bg-[var(--status-warning-soft)] text-[var(--status-warning)] border-amber-100",
      description: "Marketplace commission fees",
    },
    {
      title: "Paid Orders",
      value: summary.completedTransactionsCount,
      icon: "🧾",
      color: "bg-blue-50 text-blue-700 border-blue-100",
      description: "Successful payment transactions",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => (
        <div
          key={index}
          className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground">{card.title}</span>
            <span className={`p-2 rounded-lg text-lg ${card.color}`}>{card.icon}</span>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{card.description}</p>
          </div>
        </div>
      ))}
    </div>
  );
};
