"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Zap } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../../lib/axios";
import { CustomerBookingsTable, BookingItem } from "../../../components/customer/CustomerBookingsTable";
import { RescheduleBookingModal } from "../../../components/bookings/RescheduleBookingModal";
import { CancelBookingModal } from "../../../components/bookings/CancelBookingModal";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";
import { Button } from "../../../components/ui/button";

export default function CustomerBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [reschedulingBooking, setReschedulingBooking] = useState<BookingItem | null>(null);
  const [cancellingBooking, setCancellingBooking] = useState<BookingItem | null>(null);

  const fetchBookings = async () => {
    try {
      setIsLoading(true);
      const res = await client.get("/bookings");
      setBookings(res.data || []);
    } catch (err) {
      toast.error("Failed to load bookings.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  if (isLoading) {
    return <PageSkeleton rows={3} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Reservations & History"
        title="My Bookings Management"
        description="Track live appointments, reschedule timeslots, or review completed service receipts."
        action={
          <Link href="/customer/instant-booking">
            <Button size="sm">
              <Zap className="h-3.5 w-3.5 text-amber-300" />
              New Instant Booking
            </Button>
          </Link>
        }
      />

      <CustomerBookingsTable
        bookings={bookings}
        onRescheduleBooking={(b) => setReschedulingBooking(b)}
        onCancelBooking={(b) => setCancellingBooking(b)}
      />

      {reschedulingBooking && (
        <RescheduleBookingModal
          bookingId={reschedulingBooking.id}
          serviceName={reschedulingBooking.service?.name || "Service"}
          currentDate={reschedulingBooking.scheduledAt}
          isOpen={!!reschedulingBooking}
          onClose={() => setReschedulingBooking(null)}
          onSuccess={() => {
            toast.success("Booking rescheduled successfully.");
            fetchBookings();
          }}
        />
      )}

      {cancellingBooking && (
        <CancelBookingModal
          bookingId={cancellingBooking.id}
          serviceName={cancellingBooking.service?.name || "Service"}
          isOpen={!!cancellingBooking}
          onClose={() => setCancellingBooking(null)}
          onSuccess={() => {
            toast.success("Booking cancelled.");
            fetchBookings();
          }}
        />
      )}
    </div>
  );
}
