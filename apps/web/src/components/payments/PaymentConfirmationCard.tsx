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
    <div className="bg-card rounded-2xl border border-border p-6 shadow-sm max-w-md w-full">
      <div className="flex items-center justify-between pb-4 border-b border-divider">
        <div>
          <h3 className="text-base font-bold text-foreground">Payment Summary</h3>
          <p className="text-xs text-muted-foreground">{serviceName || `Booking ID: ${bookingId}`}</p>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
            isPaid ? "bg-emerald-100 text-[var(--status-success)]" : "bg-amber-100 text-[var(--status-warning)]"
          }`}
        >
          {isPaid ? "PAID" : "UNPAID"}
        </span>
      </div>

      <div className="my-6 space-y-2 text-xs">
        <div className="flex justify-between text-text-secondary">
          <span>Service Amount:</span>
          <span className="font-semibold text-foreground">${amount.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-text-secondary">
          <span>Platform Fee (0% demo):</span>
          <span className="font-semibold text-foreground">$0.00</span>
        </div>
        <div className="pt-2 border-t border-divider flex justify-between text-sm font-bold text-foreground">
          <span>Total Charged:</span>
          <span className="text-[var(--status-success)]">${amount.toFixed(2)}</span>
        </div>
        {transactionId && (
          <div className="pt-2 text-[11px] text-muted-foreground font-mono">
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
        <div className="bg-[var(--status-success-soft)] border border-[var(--status-success)]/30 rounded-xl p-3 text-center text-xs text-[var(--status-success)] font-semibold">
          ✓ Payment Processed & Confirmed
        </div>
      )}
    </div>
  );
};
