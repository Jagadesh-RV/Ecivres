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
    <div className="p-6 bg-white border border-[#E5DFD3] rounded-xl shadow-sm space-y-4">
      <h3 className="text-lg font-semibold text-[#141416]">Stripe Connect Earnings & Payouts</h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 bg-[#FAF8F4] rounded-lg">
          <p className="text-xs text-[#66635B] font-medium">Available Payout</p>
          <p className="text-2xl font-bold text-emerald-600">${availableBalanceUSD.toFixed(2)}</p>
        </div>
        <div className="p-4 bg-[#FAF8F4] rounded-lg">
          <p className="text-xs text-[#66635B] font-medium">Pending Processing</p>
          <p className="text-2xl font-bold text-[#3F3C36]">${pendingBalanceUSD.toFixed(2)}</p>
        </div>
      </div>
      {lastPayoutDate && (
        <p className="text-xs text-[#8A857B]">Last automatic payout completed on {lastPayoutDate}</p>
      )}
    </div>
  );
};
