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
        <div className="h-32 rounded-2xl bg-slate-200/80" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200/70" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Dual-Path Command Hero */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white p-6 sm:p-7 shadow-lg border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-0.5 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Ready When You Are
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Need help right now or planning ahead?
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Launch real-time 1 → 40 km instant matching to get a verified specialist fast, or browse full listings to reserve a preferred date and time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/customer/instant-booking">
            <Button size="lg" className="bg-indigo-500 hover:bg-indigo-400 text-white shadow-md shadow-indigo-500/30">
              <Zap className="h-4 w-4 text-amber-300" />
              Book Instantly
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/customer/services">
            <Button
              size="lg"
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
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
