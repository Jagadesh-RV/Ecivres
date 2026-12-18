"use client";

import React from "react";

export interface PaymentMethodItem {
  id: string;
  cardholderName: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
}

interface SavedPaymentMethodsListProps {
  methods: PaymentMethodItem[];
  onSetDefault: (id: string) => void;
  onDelete: (id: string) => void;
}

export const SavedPaymentMethodsList: React.FC<SavedPaymentMethodsListProps> = ({
  methods,
  onSetDefault,
  onDelete,
}) => {
  const getBrandIcon = (brand: string) => {
    switch (brand.toLowerCase()) {
      case "visa":
        return "💳 Visa";
      case "mastercard":
        return "💳 Mastercard";
      case "amex":
        return "💳 Amex";
      default:
        return "💳 Card";
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {methods.map((pm) => (
        <div
          key={pm.id}
          className={`bg-card rounded-xl border p-5 shadow-sm space-y-3 transition-all ${
            pm.isDefault ? "border-role-accent ring-2 ring-[#FAD4C8]" : "border-border"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-text-secondary bg-secondary px-2.5 py-1 rounded-md">
              {getBrandIcon(pm.brand)}
            </span>
            {pm.isDefault ? (
              <span className="text-[10px] font-bold text-role-deep bg-role-surface px-2.5 py-0.5 rounded-full border border-role-accent/25">
                Default Source
              </span>
            ) : (
              <button
                onClick={() => onSetDefault(pm.id)}
                className="text-xs font-semibold text-muted-foreground hover:text-role-accent underline"
              >
                Set as Default
              </button>
            )}
          </div>

          <div>
            <p className="text-base font-mono font-bold text-foreground tracking-wider">
              •••• •••• •••• {pm.last4}
            </p>
            <div className="flex justify-between items-center text-xs text-muted-foreground mt-2">
              <span>{pm.cardholderName}</span>
              <span>
                Exp {String(pm.expMonth).padStart(2, "0")}/{pm.expYear}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-divider flex justify-end">
            <button
              onClick={() => onDelete(pm.id)}
              className="text-xs font-semibold text-[var(--status-error)] hover:text-[var(--status-error)]"
            >
              Remove Card
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
