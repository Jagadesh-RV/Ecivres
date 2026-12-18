"use client";

import React, { useState } from "react";
import { client } from "../../lib/axios";
import { Button } from "../ui/button";

interface PayoutRequestModalProps {
  isOpen: boolean;
  maxAmount: number;
  onClose: () => void;
  onSuccess: () => void;
}

export const PayoutRequestModal: React.FC<PayoutRequestModalProps> = ({
  isOpen,
  maxAmount,
  onClose,
  onSuccess,
}) => {
  const [amount, setAmount] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      await client.post("/payouts/request", {
        amount: parseFloat(amount),
        bankAccountName,
        accountNumber,
        routingNumber,
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to submit payout request");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-card rounded-2xl max-w-md w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-divider pb-3">
          <h3 className="text-base font-bold text-foreground">Request Bank Payout</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-text-secondary text-lg leading-none">
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 text-xs bg-[var(--status-error-soft)] text-[var(--status-error)] rounded-lg border border-[var(--status-error)]/30">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-text-secondary">Withdrawal Amount ($)</label>
              <span className="text-[11px] font-bold text-role-accent">
                Max: ${maxAmount.toFixed(2)}
              </span>
            </div>
            <input
              type="number"
              step="0.01"
              max={maxAmount}
              placeholder="e.g. 250.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25 font-semibold"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">Bank Account Holder Name</label>
            <input
              type="text"
              placeholder="e.g. Acme Services LLC"
              value={bankAccountName}
              onChange={(e) => setBankAccountName(e.target.value)}
              className="w-full px-3.5 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary">Account Number</label>
              <input
                type="text"
                placeholder="123456789"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25 font-mono"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary">Routing Number</label>
              <input
                type="text"
                placeholder="987654321"
                value={routingNumber}
                onChange={(e) => setRoutingNumber(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25 font-mono"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-text-secondary hover:text-foreground border border-border-strong rounded-lg"
            >
              Cancel
            </button>
            <Button type="submit" disabled={isSubmitting} size="sm">
              {isSubmitting ? "Submitting..." : "Submit Payout"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
