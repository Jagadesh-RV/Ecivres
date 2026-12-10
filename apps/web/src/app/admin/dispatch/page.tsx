"use client";

import React, { useCallback, useEffect, useState } from "react";
import { instantBookingApi } from "../../../lib/api/instant-booking";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";

export default function AdminDispatchMonitorPage() {
  const [overview, setOverview] = useState<any>(null);
  const [strategy, setStrategy] = useState<"CONTROLLED_SIMULTANEOUS" | "SEQUENTIAL">(
    "CONTROLLED_SIMULTANEOUS",
  );
  const [urgentFee, setUrgentFee] = useState<string>("50");
  const [maxBatch, setMaxBatch] = useState<string>("5");
  const [maxConcurrentJobs, setMaxConcurrentJobs] = useState<string>("3");
  const [cancelPenaltyFee, setCancelPenaltyFee] = useState<string>("50");
  const [saveMsg, setSaveMsg] = useState("");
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
      console.error("Failed loading admin dispatch overview", err);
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
      setSaveMsg("Global dispatch policy updated successfully.");
      loadOverview();
    } catch (err: any) {
      setSaveMsg(err.response?.data?.message || "Failed updating policy");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-red-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">⚡ Real-Time Instant Dispatch Monitor</h1>
          <p className="text-xs text-gray-500 mt-1">
            Observe live dispatch waves, radius expansion, outbox queue, provider availability, and policy rules.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadOverview}>
          🔄 Refresh Telemetry
        </Button>
      </div>

      {saveMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
          {saveMsg}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-gray-500">Active Requests</p>
            <p className="text-2xl font-bold">{overview?.activeRequests?.length || 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-gray-500">Online Providers</p>
            <p className="text-2xl font-bold text-emerald-600">
              {overview?.onlineProvidersCount || 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-gray-500">Unmatched / Cancelled</p>
            <p className="text-2xl font-bold text-amber-600">
              {overview?.recentFailures?.length || 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-gray-500">Radius Ladder</p>
            <p className="text-sm font-bold text-indigo-700 mt-1">
              {(overview?.effectiveDefaultPolicy?.radiusStepsKm || [1, 3, 5, 10, 20, 40]).join(" → ")} km
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dispatch Strategy & Pricing Policy</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSavePolicy} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Strategy</label>
              <select
                value={strategy}
                onChange={(e) => setStrategy(e.target.value as any)}
                className="w-full h-9 px-2 rounded border border-gray-300 bg-white"
              >
                <option value="CONTROLLED_SIMULTANEOUS">Controlled Simultaneous</option>
                <option value="SEQUENTIAL">Sequential</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Urgent Fee (₹)</label>
              <input
                type="number"
                value={urgentFee}
                onChange={(e) => setUrgentFee(e.target.value)}
                className="w-full h-9 px-2 rounded border border-gray-300"
              />
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Max Offer Batch</label>
              <input
                type="number"
                value={maxBatch}
                onChange={(e) => setMaxBatch(e.target.value)}
                className="w-full h-9 px-2 rounded border border-gray-300"
              />
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Max Queue / Provider</label>
              <input
                type="number"
                min={1}
                max={3}
                value={maxConcurrentJobs}
                onChange={(e) => setMaxConcurrentJobs(e.target.value)}
                className="w-full h-9 px-2 rounded border border-gray-300"
              />
            </div>
            <div className="flex flex-col justify-end">
              <Button type="submit" size="sm">
                Save Policy
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Live Instant Booking Requests</CardTitle>
        </CardHeader>
        <CardContent className="divide-y text-xs">
          {overview?.activeRequests?.length ? (
            overview.activeRequests.map((req: any) => (
              <div key={req.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <strong>{req.service?.name}</strong> ({req.service?.category?.name}) —{" "}
                  <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold">
                    {req.status}
                  </span>
                  <p className="text-gray-500 mt-0.5">
                    Customer: {req.customer?.email} · Radius: {req.currentRadiusKm} km · Offers:{" "}
                    {req.offers?.length || 0} · Assigned:{" "}
                    {req.assignedProvider?.businessName || "Unassigned"}
                  </p>
                </div>
                <span className="font-bold">₹{req.estimatedTotal}</span>
              </div>
            ))
          ) : (
            <p className="text-gray-500">No active instant requests right now.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
