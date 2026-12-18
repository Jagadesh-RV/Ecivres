"use client";

import React from "react";

interface ProviderEarningsLedgerCardProps {
  grossRevenue: number;
  platformFees: number;
  netEarnings: number;
  availableBalance: number;
  pendingBalance: number;
  onRequestPayout?: () => void;
}

export const ProviderEarningsLedgerCard: React.FC<ProviderEarningsLedgerCardProps> = ({
  grossRevenue,
  platformFees,
  netEarnings,
  availableBalance,
  pendingBalance,
  onRequestPayout,
}) => {
  return (
    <div className="bg-card rounded-2xl border border-border p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-divider pb-4">
        <div>
          <h3 className="text-lg font-bold text-foreground">Earnings & Financial Ledger</h3>
          <p className="text-xs text-muted-foreground">Real-time marketplace revenue and balance tracking</p>
        </div>
        {onRequestPayout && (
          <button
            onClick={onRequestPayout}
            disabled={availableBalance <= 0}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-colors shadow-sm"
          >
            Request Payout (${availableBalance.toFixed(2)})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-secondary border border-border rounded-xl p-4">
          <span className="text-xs font-semibold text-muted-foreground block">Available Balance</span>
          <span className="text-2xl font-extrabold text-foreground mt-1 block">
            ${availableBalance.toFixed(2)}
          </span>
          <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">
            Ready for instant payout
          </span>
        </div>

        <div className="bg-[var(--status-warning-soft)] border border-[var(--status-warning)]/30 rounded-xl p-4">
          <span className="text-xs font-semibold text-[var(--status-warning)] block">Pending Escrow Balance</span>
          <span className="text-2xl font-extrabold text-[var(--status-warning)] mt-1 block">
            ${pendingBalance.toFixed(2)}
          </span>
          <span className="text-[10px] text-[var(--status-warning)] mt-1 block">
            Releases upon service completion
          </span>
        </div>

        <div className="bg-role-surface border border-role-accent/25 rounded-xl p-4">
          <span className="text-xs font-semibold text-role-deep block">Lifetime Net Earnings</span>
          <span className="text-2xl font-extrabold text-foreground mt-1 block">
            ${netEarnings.toFixed(2)}
          </span>
          <span className="text-[10px] text-role-deep mt-1 block">After 10% commission</span>
        </div>

        <div className="bg-secondary border border-border rounded-xl p-4">
          <span className="text-xs font-semibold text-muted-foreground block">Gross Sales Volume</span>
          <span className="text-2xl font-extrabold text-foreground mt-1 block">
            ${grossRevenue.toFixed(2)}
          </span>
          <span className="text-[10px] text-muted-foreground mt-1 block">
            Fees: -${platformFees.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
};
