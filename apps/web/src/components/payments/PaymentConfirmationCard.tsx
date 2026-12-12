"use client";

import React, { useState } from "react";

interface PaymentConfirmationCardProps {
  bookingId: string;
  amount: number;
  serviceName?: string;
  paymentStatus?: string;
  transactionId?: string;
  onMockPay?: (bookingId: string) => Promise<void>;
}

export const PaymentConfirmationCard: React.FC<PaymentConfirmationCardProps> = ({
  bookingId,
  amount,
  serviceName,
  paymentStatus = "PENDING",
  transactionId,
  onMockPay,
}) => {
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    if (!onMockPay) return;
    setLoading(true);
    try {
      await onMockPay(bookingId);
    } catch (err) {
      console.error("Payment settlement error:", err);
    } finally {
      setLoading(false);
    }
  };

  const isPaid = paymentStatus === "SUCCESS" || paymentStatus === "COMPLETED";

  return (
    <div className="bg-white rounded-2xl border border-[#E5DFD3] p-6 shadow-sm max-w-md w-full">
      <div className="flex items-center justify-between pb-4 border-b border-[#EFECE4]">
        <div>
          <h3 className="text-base font-bold text-[#141416]">Payment Summary</h3>
          <p className="text-xs text-[#66635B]">{serviceName || `Booking ID: ${bookingId}`}</p>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
            isPaid ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
          }`}
        >
          {isPaid ? "PAID" : "UNPAID"}
        </span>
      </div>

      <div className="my-6 space-y-2 text-xs">
        <div className="flex justify-between text-[#57534E]">
          <span>Service Amount:</span>
          <span className="font-semibold text-[#141416]">${amount.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-[#57534E]">
          <span>Platform Fee (0% demo):</span>
          <span className="font-semibold text-[#141416]">$0.00</span>
        </div>
        <div className="pt-2 border-t border-[#EFECE4] flex justify-between text-sm font-bold text-[#141416]">
          <span>Total Charged:</span>
          <span className="text-emerald-700">${amount.toFixed(2)}</span>
        </div>
        {transactionId && (
          <div className="pt-2 text-[11px] text-[#8A857B] font-mono">
            TX: {transactionId}
          </div>
        )}
      </div>

      {!isPaid ? (
        <button
          onClick={handlePay}
          disabled={loading}
          className="w-full py-3 bg-[#141416] hover:bg-[#1F2127] text-white font-bold rounded-xl text-xs transition-colors disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
        >
          {loading ? (
            <span>Processing Mock Settlement...</span>
          ) : (
            <>
              <span>💳 Confirm & Settle Payment (${amount.toFixed(2)})</span>
            </>
          )}
        </button>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center text-xs text-emerald-800 font-semibold">
          ✓ Payment Processed & Confirmed
        </div>
      )}
    </div>
  );
};
