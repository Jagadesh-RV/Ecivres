"use client";

import React, { useEffect, useState } from "react";
import { client } from "../../lib/axios";

export const MarketplaceAnalyticsWidgets: React.FC = () => {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        setLoading(true);
        const res = await client.get("/admin/marketplace-metrics");
        setMetrics(res.data);
      } catch (err) {
        console.error("Failed to load marketplace metrics:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="bg-card rounded-2xl border border-border p-8 text-center text-xs text-muted-foreground">
        Loading real-time marketplace analytics...
      </div>
    );
  }

  const byStatus = metrics?.bookings?.byStatus || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-foreground">Marketplace Monitoring & Metrics</h3>
          <p className="text-xs text-muted-foreground">Live booking counts, completion rates, and platform volume</p>
        </div>
        <span className="px-3 py-1 bg-emerald-100 text-[var(--status-success)] text-xs font-bold rounded-full">
          Live System Health 100%
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[var(--status-warning-soft)] border border-[var(--status-warning)]/30 rounded-xl p-4">
          <span className="text-xs font-semibold text-[var(--status-warning)] block">Pending Requests</span>
          <span className="text-2xl font-extrabold text-[var(--status-warning)] mt-1 block">
            {byStatus.PENDING || 0}
          </span>
          <span className="text-[10px] text-[var(--status-warning)] block mt-1">Awaiting provider action</span>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <span className="text-xs font-semibold text-blue-700 block">Confirmed Bookings</span>
          <span className="text-2xl font-extrabold text-blue-900 mt-1 block">
            {byStatus.CONFIRMED || 0}
          </span>
          <span className="text-[10px] text-blue-700 block mt-1">Scheduled & locked</span>
        </div>

        <div className="bg-role-surface border border-role-accent/25 rounded-xl p-4">
          <span className="text-xs font-semibold text-role-deep block">In Progress Jobs</span>
          <span className="text-2xl font-extrabold text-foreground mt-1 block">
            {byStatus.IN_PROGRESS || 0}
          </span>
          <span className="text-[10px] text-role-deep block mt-1">Actively fulfilling</span>
        </div>

        <div className="bg-[var(--status-success-soft)] border border-[var(--status-success)]/30 rounded-xl p-4">
          <span className="text-xs font-semibold text-[var(--status-success)] block">Completed Jobs</span>
          <span className="text-2xl font-extrabold text-emerald-900 mt-1 block">
            {byStatus.COMPLETED || 0}
          </span>
          <span className="text-[10px] text-[var(--status-success)] block mt-1">Settled & paid</span>
        </div>

        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4">
          <span className="text-xs font-semibold text-rose-700 block">Cancelled Orders</span>
          <span className="text-2xl font-extrabold text-rose-900 mt-1 block">
            {byStatus.CANCELLED || 0}
          </span>
          <span className="text-[10px] text-rose-700 block mt-1">Refunded / released</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <span className="text-xs font-semibold text-muted-foreground block">Marketplace Completion Rate</span>
          <span className="text-3xl font-extrabold text-foreground mt-2 block">
            {metrics?.bookings?.completionRate || 0}%
          </span>
          <p className="text-xs text-muted-foreground mt-2">
            Percentage of total created bookings successfully completed.
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <span className="text-xs font-semibold text-muted-foreground block">Total Active Supply & Demand</span>
          <div className="flex items-center justify-between mt-3 text-xs">
            <div>
              <span className="text-muted-foreground block">Customers</span>
              <span className="text-lg font-bold text-foreground">{metrics?.marketplace?.totalCustomers || 0}</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Providers</span>
              <span className="text-lg font-bold text-foreground">{metrics?.marketplace?.totalProviders || 0}</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Services</span>
              <span className="text-lg font-bold text-foreground">{metrics?.marketplace?.totalServices || 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <span className="text-xs font-semibold text-muted-foreground block">Platform Revenue Cut (10%)</span>
          <span className="text-3xl font-extrabold text-emerald-600 mt-2 block">
            ${(metrics?.revenue?.platformCommission || 0).toFixed(2)}
          </span>
          <p className="text-xs text-muted-foreground mt-2">
            Net commission earned from gross volume of ${(metrics?.revenue?.grossVolume || 0).toFixed(2)}.
          </p>
        </div>
      </div>
    </div>
  );
};
