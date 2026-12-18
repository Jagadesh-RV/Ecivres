"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { client } from "../../../../../lib/axios";
import { Button } from "../../../../../components/ui/button";
import { PageHeader, PageSkeleton } from "../../../../../components/ui/page-header";
import { BookingTimeline, BookingLifecycleStatus } from "../../../../../components/bookings/BookingTimeline";

export default function CustomerBookingStatusPage() {
  const params = useParams();
  const router = useRouter();
  const bookingId = params.id as string;

  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) return;

    const fetchBooking = async () => {
      try {
        setLoading(true);
        const res = await client.get(`/bookings/${bookingId}`);
        setBooking(res.data);
      } catch (err) {
        console.error("Failed to fetch booking details", err);
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
  }, [bookingId]);

  if (loading) {
    return <PageSkeleton rows={3} />;
  }

  if (!booking) {
    return (
      <div className="p-8 text-center text-muted-foreground bg-card rounded-3xl border border-border space-y-4">
        <p className="text-sm font-medium">Booking not found.</p>
        <Button size="sm" onClick={() => router.push("/customer/bookings")}>
          Back to Bookings
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.push("/customer/bookings")}
        className="-ml-2"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Bookings
      </Button>

      <PageHeader
        badge="Reservation Telemetry"
        title="Booking Status Tracker"
        description={`Booking Reference: ${booking.id}`}
      />

      <BookingTimeline currentStatus={booking.status as BookingLifecycleStatus} />

      <div className="bg-card border border-border rounded-3xl p-6 shadow-xs space-y-4">
        <h3 className="text-xs font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
          Booking Overview
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-secondary p-4 rounded-2xl border border-border">
            <span className="text-muted-foreground block">Service</span>
            <span className="font-bold text-foreground text-sm mt-1 block">
              {booking.service?.name || "Service"}
            </span>
          </div>

          <div className="bg-secondary p-4 rounded-2xl border border-border">
            <span className="text-muted-foreground block">Scheduled Time</span>
            <span className="font-bold text-foreground text-sm mt-1 block tabular-nums">
              {new Date(booking.scheduledAt).toLocaleString()}
            </span>
          </div>

          <div className="bg-secondary p-4 rounded-2xl border border-border">
            <span className="text-muted-foreground block">Total Amount</span>
            <span className="font-extrabold text-[var(--status-success)] text-sm mt-1 block tabular-nums">
              ₹{booking.service?.price?.toFixed(2) || "0.00"}
            </span>
          </div>

          <div className="obsidian-panel text-[#FAF8F4] p-4 rounded-2xl border border-[#26282E]">
            <span className="text-[#A19E95] block">Current Status</span>
            <span className="font-extrabold uppercase text-[#FF8A6B] text-sm mt-1 block">
              {booking.status}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
