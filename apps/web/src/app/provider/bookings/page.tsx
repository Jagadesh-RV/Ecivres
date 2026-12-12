"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Zap } from "lucide-react";
import { client } from "../../../lib/axios";
import { ProviderBookingsTable, ProviderBookingItem } from "../../../components/provider/ProviderBookingsTable";
import { ProviderRescheduleModal } from "../../../components/provider/ProviderRescheduleModal";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";
import { Button } from "../../../components/ui/button";

export default function ProviderBookingsPage() {
  const [bookings, setBookings] = useState<ProviderBookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [rescheduleBooking, setRescheduleBooking] = useState<ProviderBookingItem | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const fetchBookings = async () => {
    try {
      setIsLoading(true);
      const res = await client.get("/bookings/provider");
      setBookings(res.data || []);
    } catch (err) {
      toast.error("Failed to load client bookings.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await client.patch(`/bookings/${id}/status`, { status });
      toast.success(`Booking status updated to ${status}`);
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleAccept = async (id: string) => {
    try {
      await client.patch(`/bookings/${id}/accept`);
      toast.success("Booking accepted & customer notified!");
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to accept booking");
    }
  };

  const submitReject = async () => {
    if (!rejectingId) return;
    try {
      await client.patch(`/bookings/${rejectingId}/reject`, {
        reason: rejectReason.trim() || undefined,
      });
      toast.success("Booking rejected.");
      setRejectingId(null);
      setRejectReason("");
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to reject booking");
    }
  };

  const handleRescheduleSubmit = async (id: string, scheduledAt: string) => {
    try {
      await client.patch(`/bookings/${id}/reschedule`, { scheduledAt });
      toast.success("Booking rescheduled.");
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to reschedule booking");
    }
  };

  if (isLoading) {
    return <PageSkeleton rows={3} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        variant="dark"
        badge="Partner Operations"
        title="Client Bookings Management"
        description="Review incoming booking requests, confirm appointments, reschedule, and credit payouts upon completion."
        action={
          <Link href="/provider/instant-dispatch">
            <Button size="sm" className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold">
              <Zap className="h-3.5 w-3.5" />
              Open Instant Dispatch
            </Button>
          </Link>
        }
      />

      <ProviderBookingsTable
        bookings={bookings}
        onUpdateStatus={handleUpdateStatus}
        onAccept={handleAccept}
        onReject={(id) => {
          setRejectingId(id);
          setRejectReason("");
        }}
        onReschedule={(b) => setRescheduleBooking(b)}
      />

      {rejectingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-extrabold text-slate-900">Reject Booking Request</h3>
            <p className="text-xs text-slate-500">
              Optionally share why this time slot isn&apos;t available so the customer can rebook smoothly.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for declining (optional)..."
              className="w-full min-h-[88px] p-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setRejectingId(null)}>
                Cancel
              </Button>
              <Button variant="destructive" size="sm" onClick={submitReject}>
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}

      {rescheduleBooking && (
        <ProviderRescheduleModal
          isOpen={true}
          bookingId={rescheduleBooking.id}
          currentDate={rescheduleBooking.scheduledAt}
          onClose={() => setRescheduleBooking(null)}
          onReschedule={handleRescheduleSubmit}
        />
      )}
    </div>
  );
}
