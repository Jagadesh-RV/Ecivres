"use client";

import React from "react";

interface PayoutSummaryCardsProps {
  availableBalance: number;
  pendingAmount: number;
  paidOutAmount: number;
  onRequestPayout: () => void;
}

export const PayoutSummaryCards: React.FC<PayoutSummaryCardsProps> = ({
  availableBalance,
  pendingAmount,
  paidOutAmount,
  onRequestPayout,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <div className="bg-gradient-to-br from-[#E14D2A] to-[#E14D2A] text-white rounded-2xl p-6 shadow-md space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#FF8A6B]">
            Available Balance
          </span>
          <span className="text-xl">💰</span>
        </div>
        <div>
          <p className="text-3xl font-extrabold">${availableBalance.toFixed(2)}</p>
          <p className="text-[11px] text-[#FF8A6B] mt-1">Ready for direct deposit bank payout</p>
        </div>
        <button
          onClick={onRequestPayout}
          disabled={availableBalance < 10}
          className="w-full py-2.5 bg-card hover:bg-role-surface text-foreground font-bold text-xs rounded-xl shadow transition-colors disabled:opacity-50"
        >
          Request Withdrawal
        </button>
      </div>

      <div className="bg-card rounded-2xl p-6 border border-border shadow-sm space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Pending Withdrawals
          </span>
          <span className="text-xl">⏳</span>
        </div>
        <p className="text-2xl font-bold text-[var(--status-warning)]">${pendingAmount.toFixed(2)}</p>
        <p className="text-xs text-muted-foreground">Currently processing with banking network</p>
      </div>

      <div className="bg-card rounded-2xl p-6 border border-border shadow-sm space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Lifetime Paid Out
          </span>
          <span className="text-xl">🏦</span>
        </div>
        <p className="text-2xl font-bold text-emerald-600">${paidOutAmount.toFixed(2)}</p>
        <p className="text-xs text-muted-foreground">Total funds successfully transferred</p>
      </div>
    </div>
  );
};
