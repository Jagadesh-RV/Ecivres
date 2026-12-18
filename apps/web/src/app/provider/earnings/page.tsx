"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { client } from "../../../lib/axios";
import { ProviderEarningsGrid, EarningsSummary } from "../../../components/payments/ProviderEarningsGrid";
import { TransactionHistoryTable, TransactionRecord } from "../../../components/payments/TransactionHistoryTable";
import { PayoutSummaryCards } from "../../../components/provider/PayoutSummaryCards";
import { PayoutRequestModal } from "../../../components/provider/PayoutRequestModal";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";

export default function ProviderEarningsPage() {
  const [summary, setSummary] = useState<EarningsSummary>({
    grossRevenue: 0,
    platformFeeRate: 0.1,
    totalPlatformFees: 0,
    netEarnings: 0,
    completedTransactionsCount: 0,
  });
  const [payoutSummary, setPayoutSummary] = useState<{
    availableBalance: number;
    pendingAmount: number;
    paidOutAmount: number;
    history?: any[];
  }>({
    availableBalance: 0,
    pendingAmount: 0,
    paidOutAmount: 0,
    history: [],
  });
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchEarningsAndPayouts = async () => {
    try {
      setIsLoading(true);
      const [earningsRes, payoutsRes] = await Promise.all([
        client.get("/payments/provider/earnings"),
        client.get("/payouts/summary"),
      ]);
      setSummary(earningsRes.data);
      setTransactions(earningsRes.data.recentPayments || []);
      setPayoutSummary(payoutsRes.data);
    } catch (err) {
      toast.error("Failed to load earnings ledger.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEarningsAndPayouts();
  }, []);

  if (isLoading) {
    return <PageSkeleton rows={3} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        variant="dark"
        badge="Partner Ledger"
        title="Revenue & Instant Payouts"
        description="Track gross earnings, 10% platform commission splits, cash collections, and bank settlements."
      />

      <PayoutSummaryCards
        availableBalance={payoutSummary.availableBalance}
        pendingAmount={payoutSummary.pendingAmount}
        paidOutAmount={payoutSummary.paidOutAmount}
        onRequestPayout={() => setIsModalOpen(true)}
      />

      <ProviderEarningsGrid summary={summary} />

      {Array.isArray(payoutSummary.history) && payoutSummary.history.length > 0 && (
        <div className="bg-card rounded-2xl border border-border p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-foreground">Withdrawal &amp; Payout Requests</h3>
          <div className="divide-y divide-divider">
            {payoutSummary.history.map((item: any) => (
              <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-foreground tabular-nums">
                    ${Number(item.amount || 0).toFixed(2)}
                  </span>{" "}
                  <span className="text-muted-foreground">
                    to {item.bankAccountName} (•••• {item.accountLast4})
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground">
                    {new Date(item.requestedAt).toLocaleDateString()}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full font-bold bg-role-surface text-role-deep border border-role-accent/25">
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <TransactionHistoryTable transactions={transactions} showProviderName={false} />

      <PayoutRequestModal
        isOpen={isModalOpen}
        maxAmount={payoutSummary.availableBalance}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          toast.success("Payout request submitted!");
          fetchEarningsAndPayouts();
        }}
      />
    </div>
  );
}
