"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { client } from "../../../lib/axios";
import { ProviderApplicationsTable, PendingProviderItem } from "../../../components/admin/ProviderApplicationsTable";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";

export default function AdminProvidersPage() {
  const [providers, setProviders] = useState<PendingProviderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProviders = async () => {
    try {
      setIsLoading(true);
      const res = await client.get("/providers");
      setProviders(res.data || []);
    } catch (err) {
      toast.error("Failed to load providers.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  const handleApprove = async (id: string) => {
    try {
      await client.patch(`/admin/providers/${id}/approve`);
      toast.success("Provider approved! Instant Dispatch unlocked.");
      fetchProviders();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to approve provider");
    }
  };

  const handleReject = async (id: string) => {
    try {
      await client.patch(`/admin/providers/${id}/reject`);
      toast.info("Provider verification rejected.");
      fetchProviders();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to reject provider");
    }
  };

  if (isLoading) {
    return <PageSkeleton rows={3} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        variant="dark"
        badge="Partner Verification"
        title="Provider Onboarding & Verification"
        description="Approve verified partners so they can receive live instant dispatch requests and appear with trusted badges."
      />

      <ProviderApplicationsTable
        providers={providers}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </div>
  );
}
