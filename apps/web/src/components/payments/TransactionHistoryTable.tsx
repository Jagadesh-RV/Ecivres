"use client";

import React from "react";
import { Badge } from "../ui/badge";

export interface TransactionRecord {
  id: string;
  amount: number;
  status: "PENDING" | "SUCCESS" | "FAILED";
  transactionId?: string;
  createdAt: string;
  booking?: {
    service?: {
      name: string;
      price: number;
      provider?: {
        businessName: string;
      };
    };
    customer?: {
      user?: {
        email: string;
      };
    };
  };
}

interface TransactionHistoryTableProps {
  transactions: TransactionRecord[];
  showProviderName?: boolean;
}

export const TransactionHistoryTable: React.FC<TransactionHistoryTableProps> = ({
  transactions,
  showProviderName = true,
}) => {
  return (
    <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
      <div className="p-4 border-b border-border">
        <h3 className="text-base font-bold text-foreground">Payment Audit Ledger</h3>
        <p className="text-xs text-muted-foreground">History of customer payments, receipts, and platform settlement status.</p>
      </div>

      {transactions.length === 0 ? (
        <div className="p-8 text-center text-muted-foreground text-sm">
          No payment transactions recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[640px]">
            <thead className="bg-secondary border-b border-border text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-6 py-3 font-semibold">Transaction ID</th>
                <th className="px-6 py-3 font-semibold">Service</th>
                {showProviderName && <th className="px-6 py-3 font-semibold">Provider / Client</th>}
                <th className="px-6 py-3 font-semibold">Amount</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-secondary transition-colors">
                  <td className="px-6 py-4 font-mono text-xs font-semibold text-text-secondary">
                    {tx.transactionId || tx.id.substring(0, 12)}
                  </td>
                  <td className="px-6 py-4 font-semibold text-foreground">
                    {tx.booking?.service?.name || "Service Payment"}
                  </td>
                  {showProviderName && (
                    <td className="px-6 py-4 text-xs text-text-secondary">
                      <div>
                        <p className="font-semibold text-foreground">
                          {tx.booking?.service?.provider?.businessName || "Provider"}
                        </p>
                        <p className="text-muted-foreground">
                          {tx.booking?.customer?.user?.email || "Customer"}
                        </p>
                      </div>
                    </td>
                  )}
                  <td className="px-6 py-4 font-bold text-foreground">
                    ${tx.amount.toFixed(2)}
                  </td>
                  <td className="px-6 py-4">
                    <Badge
                      label={tx.status}
                      variant={
                        tx.status === "SUCCESS"
                          ? "success"
                          : tx.status === "PENDING"
                          ? "warning"
                          : "danger"
                      }
                    />
                  </td>
                  <td className="px-6 py-4 text-right text-xs text-muted-foreground">
                    {new Date(tx.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
