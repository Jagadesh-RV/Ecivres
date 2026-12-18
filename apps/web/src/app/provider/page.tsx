"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Zap, Plus, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../lib/axios";
import { ProviderStatsGrid, ProviderStats } from "../../components/provider/ProviderStatsGrid";
import { ProviderBookingsTable, ProviderBookingItem } from "../../components/provider/ProviderBookingsTable";
import { Button } from "../../components/ui/button";
import { HERO_VISUALS } from "../../lib/brand-visuals";

export default function ProviderDashboardPage() {
  const [stats, setStats] = useState<ProviderStats>({
    activeServicesCount: 0,
    totalBookingsCount: 0,
    pendingBookingsCount: 0,
    totalEarnings: 0,
  });
  const [bookings, setBookings] = useState<ProviderBookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [statsRes, bookingsRes] = await Promise.all([
        client.get("/providers/dashboard-stats"),
        client.get("/bookings/provider"),
      ]);
      setStats(statsRes.data);
      setBookings(bookingsRes.data || []);
    } catch (err) {
      console.error("Failed to load provider dashboard stats", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await client.patch(`/bookings/${id}/status`, { status });
      toast.success(`Booking status updated to ${status}`);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update booking status");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-3xl bg-divider" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-secondary" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-secondary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl obsidian-panel text-[#FAF8F4] p-6 sm:p-7 shadow-xl border border-[#26282E] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <img
          src={HERO_VISUALS.provider}
          alt="Provider studio backdrop"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#141819]/95 via-[#141819]/80 to-[#141819]/45" />
        <div className="relative z-10 space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-300 bg-amber-500/15 border border-amber-400/25 px-3 py-1 rounded-full">
            Partner Command Center
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Provider Performance & Revenue
          </h2>
          <p className="text-xs sm:text-sm text-[#C7C9C4]">
            Accept live instant dispatch offers or manage scheduled appointments across your service listings.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <Link href="/provider/instant-dispatch">
            <Button variant="accent" size="lg" className="rounded-full">
              <Zap className="h-4 w-4" />
              Open Instant Dispatch
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/provider/services/create">
            <Button
              size="lg"
              variant="outline"
              className="rounded-full bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
            >
              <Plus className="h-4 w-4" />
              Add Service
            </Button>
          </Link>
        </div>
      </div>

      <ProviderStatsGrid stats={stats} />

      <ProviderBookingsTable bookings={bookings} onUpdateStatus={handleUpdateStatus} />
    </div>
  );
}
