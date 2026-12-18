"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, ArrowRight, Zap } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../lib/axios";
import { CustomerStatsGrid, CustomerStats } from "../../components/customer/CustomerStatsGrid";
import { UpcomingAppointments } from "../../components/customer/UpcomingAppointments";
import { CustomerBookingsTable, BookingItem } from "../../components/customer/CustomerBookingsTable";
import { Button } from "../../components/ui/button";
import { HERO_VISUALS } from "../../lib/brand-visuals";

export default function CustomerDashboardPage() {
  const [stats, setStats] = useState<CustomerStats>({
    totalBookings: 0,
    activeBookings: 0,
    completedBookings: 0,
    unreadNotifications: 0,
    totalSpent: 0,
  });
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [statsRes, bookingsRes] = await Promise.all([
        client.get("/users/customer/dashboard-stats"),
        client.get("/bookings"),
      ]);
      setStats(statsRes.data);
      setBookings(bookingsRes.data || []);
    } catch (err) {
      console.error("Failed to load customer dashboard data", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCancelBooking = async (bookingItemOrId: any) => {
    const id = typeof bookingItemOrId === "string" ? bookingItemOrId : bookingItemOrId?.id;
    if (!id) return;
    try {
      await client.post(`/bookings/${id}/cancel`, {
        reason: "Customer cancelled from dashboard",
      });
      toast.success("Booking cancelled.");
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to cancel booking");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 rounded-3xl bg-divider" />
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
      {/* Obsidian Dual-Path Command Hero */}
      <div className="relative overflow-hidden rounded-3xl obsidian-panel text-[#FAF8F4] p-6 sm:p-7 shadow-xl border border-[#26282E] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <img
          src={HERO_VISUALS.customer}
          alt="Customer concierge backdrop"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#141819]/95 via-[#141819]/80 to-[#141819]/45" />
        <div className="relative z-10 space-y-2 max-w-xl">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-teal-300 bg-teal-500/15 border border-teal-400/25 px-3 py-1 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-400 animate-pulse" />
            Ready When You Are
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Need help right now or planning ahead?
          </h2>
          <p className="text-xs sm:text-sm text-[#C7C9C4] leading-relaxed">
            Launch real-time 1 → 40 km instant matching to get a verified specialist fast, or browse full listings to reserve a preferred date and time.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <Link href="/customer/instant-booking">
            <Button variant="accent" size="lg" className="rounded-full">
              <Zap className="h-4 w-4" />
              Book Instantly
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/customer/services">
            <Button
              size="lg"
              variant="outline"
              className="rounded-full bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
            >
              <Calendar className="h-4 w-4" />
              Schedule a Service
            </Button>
          </Link>
        </div>
      </div>

      <CustomerStatsGrid stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <CustomerBookingsTable bookings={bookings} onCancelBooking={handleCancelBooking} />
        </div>
        <div>
          <UpcomingAppointments bookings={bookings} />
        </div>
      </div>
    </div>
  );
}
