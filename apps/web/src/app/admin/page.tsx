"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Zap, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../lib/axios";
import { AdminStatsGrid, AdminStats } from "../../components/admin/AdminStatsGrid";
import { ProviderApplicationsTable, PendingProviderItem } from "../../components/admin/ProviderApplicationsTable";
import { Button } from "../../components/ui/button";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats>({
    totalUsersCount: 0,
    totalCustomersCount: 0,
    totalProvidersCount: 0,
    verifiedProvidersCount: 0,
    pendingProvidersCount: 0,
    totalBookingsCount: 0,
    platformGrossVolume: 0,
  });
  const [pendingProviders, setPendingProviders] = useState<PendingProviderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const res = await client.get("/admin/dashboard-stats");
      setStats(res.data);
      setPendingProviders(res.data.pendingApplications || []);
    } catch (err) {
      console.error("Failed to load admin dashboard stats", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApprove = async (id: string) => {
    try {
      await client.patch(`/admin/providers/${id}/approve`);
      toast.success("Provider verified & unlocked for instant dispatch!");
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to approve provider");
    }
  };

  const handleReject = async (id: string) => {
    try {
      await client.patch(`/admin/providers/${id}/reject`);
      toast.info("Provider verification rejected.");
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to reject provider");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-3xl bg-[#EAE4D7]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#EFEAE0]" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-[#EFEAE0]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl obsidian-panel text-[#FAF8F4] p-6 shadow-xl border border-[#26282E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Platform Governance & Telemetry
          </h2>
          <p className="text-xs sm:text-sm text-[#A19E95] mt-1">
            Monitor marketplace volume, verify pending partner applications, and tune real-time dispatch policies.
          </p>
        </div>
        <Link href="/admin/dispatch">
          <Button size="sm" className="bg-rose-600 hover:bg-rose-500 text-white rounded-full">
            <Zap className="h-4 w-4" />
            Dispatch Monitor
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      <AdminStatsGrid stats={stats} />

      <ProviderApplicationsTable
        providers={pendingProviders}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </div>
  );
}
