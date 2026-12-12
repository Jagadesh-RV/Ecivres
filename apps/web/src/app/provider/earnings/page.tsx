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
  }>({
    availableBalance: 0,
    pendingAmount: 0,
    paidOutAmount: 0,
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
