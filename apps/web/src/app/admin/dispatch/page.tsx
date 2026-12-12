"use client";

import React, { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Activity, Radio, AlertTriangle, Compass, RefreshCw, Sliders } from "lucide-react";
import { instantBookingApi } from "../../../lib/api/instant-booking";
import { Button } from "../../../components/ui/button";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";

export default function AdminDispatchMonitorPage() {
  const [overview, setOverview] = useState<any>(null);
  const [strategy, setStrategy] = useState<"CONTROLLED_SIMULTANEOUS" | "SEQUENTIAL">(
    "CONTROLLED_SIMULTANEOUS",
  );
  const [urgentFee, setUrgentFee] = useState<string>("50");
  const [maxBatch, setMaxBatch] = useState<string>("5");
  const [maxConcurrentJobs, setMaxConcurrentJobs] = useState<string>("3");
  const [cancelPenaltyFee, setCancelPenaltyFee] = useState<string>("50");
  const [isLoading, setIsLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    try {
      const data = await instantBookingApi.getAdminOverview();
      setOverview(data);
      const p = data?.effectiveDefaultPolicy;
      if (p) {
        setStrategy(p.dispatchStrategy || "CONTROLLED_SIMULTANEOUS");
        setUrgentFee(String(p.urgentFeeAmount ?? 50));
        setMaxBatch(String(p.maxOfferBatchSize ?? 5));
        setMaxConcurrentJobs(String(p.maxConcurrentJobs ?? 3));
        setCancelPenaltyFee(String(p.cancelPenaltyFee ?? 50));
      }
    } catch (err) {
      toast.error("Failed loading admin dispatch telemetry.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await instantBookingApi.updateAdminPolicy({
        dispatchStrategy: strategy,
        urgentFeeAmount: Number(urgentFee),
        maxOfferBatchSize: Number(maxBatch),
        maxConcurrentJobs: Math.min(3, Number(maxConcurrentJobs) || 3),
        cancelPenaltyFee: Number(cancelPenaltyFee),
      });
      toast.success("Global dispatch policy updated live!");
      loadOverview();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed updating policy");
    }
  };

  if (isLoading) {
    return <PageSkeleton rows={4} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        variant="dark"
        badge="Real-Time Telemetry"
        title="Instant Dispatch Control Center"
        description="Inspect active dispatch waves, online verified providers, radius expansion, and live policy configuration."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              loadOverview();
              toast.info("Telemetry refreshed.");
            }}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Telemetry
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#E5DFD3] shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#66635B]">
            <span>ACTIVE REQUESTS</span>
            <Activity className="h-4 w-4 text-[#E14D2A]" />
          </div>
          <p className="text-3xl font-extrabold text-[#141416] mt-3 tabular-nums">
            {overview?.activeRequests?.length || 0}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E5DFD3] shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#66635B]">
            <span>ONLINE PROVIDERS</span>
            <Radio className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-3xl font-extrabold text-teal-700 mt-3 tabular-nums">
            {overview?.onlineProvidersCount || 0}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E5DFD3] shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#66635B]">
            <span>UNMATCHED / CANCELLED</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-3xl font-extrabold text-amber-700 mt-3 tabular-nums">
            {overview?.recentFailures?.length || 0}
          </p>
        </div>

        <div className="p-5 rounded-2xl obsidian-panel text-[#FAF8F4] border border-[#26282E] shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#A19E95]">
            <span>RADIUS LADDER</span>
            <Compass className="h-4 w-4 text-[#FF8A6B]" />
          </div>
          <p className="text-sm font-extrabold text-white mt-4 tabular-nums">
            {(overview?.effectiveDefaultPolicy?.radiusStepsKm || [1, 3, 5, 10, 20, 40]).join(" → ")} km
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-[#E5DFD3] p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-[#E14D2A]" />
          <h3 className="text-base font-extrabold text-[#141416]">Dispatch Strategy & Fee Policy</h3>
        </div>
        <form onSubmit={handleSavePolicy} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          <div className="lg:col-span-2">
            <label className="font-semibold text-[#57534E] block mb-1.5">Strategy</label>
            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value as any)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6C8] bg-[#FAF8F4]/70 font-medium text-[#141416]"
            >
              <option value="CONTROLLED_SIMULTANEOUS">Controlled Simultaneous</option>
              <option value="SEQUENTIAL">Sequential</option>
            </select>
          </div>
          <div>
            <label className="font-semibold text-[#57534E] block mb-1.5">Urgent Fee (₹)</label>
            <input
              type="number"
              value={urgentFee}
              onChange={(e) => setUrgentFee(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6C8] bg-[#FAF8F4]/70 text-[#141416] tabular-nums"
            />
          </div>
          <div>
            <label className="font-semibold text-[#57534E] block mb-1.5">Max Batch</label>
            <input
              type="number"
              value={maxBatch}
              onChange={(e) => setMaxBatch(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6C8] bg-[#FAF8F4]/70 text-[#141416] tabular-nums"
            />
          </div>
          <div>
            <label className="font-semibold text-[#57534E] block mb-1.5">Queue / Pro</label>
            <input
              type="number"
              min={1}
              max={3}
              value={maxConcurrentJobs}
              onChange={(e) => setMaxConcurrentJobs(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6C8] bg-[#FAF8F4]/70 text-[#141416] tabular-nums"
            />
          </div>
          <div className="flex flex-col justify-end">
            <Button type="submit" size="default" className="w-full">
              Save Policy
            </Button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-3xl border border-[#E5DFD3] p-6 shadow-xs space-y-3">
        <h3 className="text-base font-extrabold text-[#141416]">Live Instant Booking Requests</h3>
        {overview?.activeRequests?.length ? (
          <div className="divide-y divide-[#EFECE4] text-xs">
            {overview.activeRequests.map((req: any) => (
              <div key={req.id} className="py-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="text-sm text-[#141416]">{req.service?.name}</strong>
                    <span className="text-[#8A857B]">({req.service?.category?.name})</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#141416] text-[#FAF8F4] font-bold text-[10px]">
                      {req.status}
                    </span>
                  </div>
                  <p className="text-[#66635B] mt-1">
                    Customer: {req.customer?.email} · Radius: {req.currentRadiusKm} km · Offers:{" "}
                    {req.offers?.length || 0} · Assigned:{" "}
                    {req.assignedProvider?.businessName || "Matching..."}
                  </p>
                </div>
                <span className="text-sm font-extrabold text-[#141416] tabular-nums">
                  ₹{req.estimatedTotal}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#66635B] py-4">No active instant requests right now.</p>
        )}
      </div>
    </div>
  );
}
