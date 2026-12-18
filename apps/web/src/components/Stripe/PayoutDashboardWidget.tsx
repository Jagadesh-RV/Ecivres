import React from 'react';

interface PayoutDashboardWidgetProps {
  availableBalanceUSD: number;
  pendingBalanceUSD: number;
  lastPayoutDate?: string;
}

export const PayoutDashboardWidget: React.FC<PayoutDashboardWidgetProps> = ({
  availableBalanceUSD,
  pendingBalanceUSD,
  lastPayoutDate,
}) => {
  return (
    <div className="p-6 bg-card border border-border rounded-xl shadow-sm space-y-4">
      <h3 className="text-lg font-semibold text-foreground">Stripe Connect Earnings & Payouts</h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 bg-secondary rounded-lg">
          <p className="text-xs text-muted-foreground font-medium">Available Payout</p>
          <p className="text-2xl font-bold text-emerald-600">${availableBalanceUSD.toFixed(2)}</p>
        </div>
        <div className="p-4 bg-secondary rounded-lg">
          <p className="text-xs text-muted-foreground font-medium">Pending Processing</p>
          <p className="text-2xl font-bold text-text-secondary">${pendingBalanceUSD.toFixed(2)}</p>
        </div>
      </div>
      {lastPayoutDate && (
        <p className="text-xs text-muted-foreground">Last automatic payout completed on {lastPayoutDate}</p>
      )}
    </div>
  );
};
