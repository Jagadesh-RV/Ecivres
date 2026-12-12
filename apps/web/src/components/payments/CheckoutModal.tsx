"use client";

import React, { useState } from "react";
import { Button } from "../ui/button";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceName: string;
  amount: number;
  bookingId: string;
  onPaymentSuccess?: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  serviceName,
  amount,
  bookingId,
  onPaymentSuccess,
}) => {
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardNumber || !expiry || !cvc) {
      setError("Please complete all payment card fields.");
      return;
    }

    setIsProcessing(true);
    setError("");

    try {
      // Simulate payment processing latency
      await new Promise((resolve) => setTimeout(resolve, 1500));
      alert(`Payment of $${amount.toFixed(2)} confirmed for ${serviceName}!`);
      if (onPaymentSuccess) onPaymentSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || "Payment processing failed. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#E5DFD3] max-w-md w-full p-6 shadow-xl space-y-6">
        <div className="flex items-center justify-between border-b border-[#EFECE4] pb-4">
          <div>
            <h3 className="text-lg font-bold text-[#141416]">Secure Payment Checkout</h3>
            <p className="text-xs text-[#66635B]">Powered by Stripe Encrypted Gateway</p>
          </div>
          <button
            onClick={onClose}
            className="text-[#8A857B] hover:text-[#57534E] font-bold text-lg"
          >
            ✕
          </button>
        </div>

        <div className="bg-[#FAF8F4] p-4 rounded-xl border border-[#E5DFD3] space-y-2">
          <div className="flex justify-between text-xs font-semibold text-[#57534E]">
            <span>Service:</span>
            <span className="text-[#141416] font-bold">{serviceName}</span>
          </div>
          <div className="flex justify-between text-sm font-bold text-[#141416] pt-2 border-t border-[#E5DFD3]">
            <span>Total Payable:</span>
            <span className="text-[#E14D2A] font-extrabold text-lg">${amount.toFixed(2)}</span>
          </div>
        </div>

        <form onSubmit={handlePay} className="space-y-4">
          {error && (
            <div className="p-3 text-xs text-red-700 bg-red-50 rounded-lg border border-red-200">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#3F3C36]">Card Number</label>
            <input
              type="text"
              placeholder="4242 •••• •••• 4242"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              className="w-full px-3.5 py-2 text-xs border border-[#DDD6C8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
              maxLength={19}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#3F3C36]">Expiry (MM/YY)</label>
              <input
                type="text"
                placeholder="12/28"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-[#DDD6C8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
                maxLength={5}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#3F3C36]">CVC</label>
              <input
                type="text"
                placeholder="123"
                value={cvc}
                onChange={(e) => setCvc(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-[#DDD6C8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
                maxLength={4}
                required
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end space-x-3">
            <Button type="button" variant="outline" onClick={onClose} disabled={isProcessing}>
              Cancel
            </Button>
            <Button type="submit" disabled={isProcessing} className="bg-[#141416] hover:bg-[#C93F1E]">
              {isProcessing ? "Processing..." : `Pay $${amount.toFixed(2)}`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
