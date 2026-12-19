"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, FileText, Printer, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../../../../lib/axios";
import { Button } from "../../../../../components/ui/button";
import { PageHeader, PageSkeleton } from "../../../../../components/ui/page-header";
import { BookingTimeline, BookingLifecycleStatus } from "../../../../../components/bookings/BookingTimeline";
import { BookingChatPanel } from "../../../../../components/chat/BookingChatPanel";

export default function CustomerBookingStatusPage() {
  const params = useParams();
  const router = useRouter();
  const bookingId = params.id as string;

  const [booking, setBooking] = useState<any>(null);
  const [invoice, setInvoice] = useState<any>(null);
  const [sosRecord, setSosRecord] = useState<any>(null);
  const [triggeringSos, setTriggeringSos] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) return;

    const fetchBooking = async () => {
      try {
        setLoading(true);
        const [bookingRes, invoiceRes] = await Promise.all([
          client.get(`/bookings/${bookingId}`),
          client.get(`/bookings/${bookingId}/invoice`).catch(() => ({ data: null })),
        ]);
        setBooking(bookingRes.data);
        setInvoice(invoiceRes.data);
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

  const handleEmergencySos = async () => {
    setTriggeringSos(true);
    try {
      const res = await client.post("/emergency-sos/dispatch", {
        customerId: booking.customerId || "customer",
        serviceCategory: booking.service?.category?.name || booking.service?.name || "Safety Assistance",
        latitude: typeof booking.customerLat === "number" ? booking.customerLat : 12.9716,
        longitude: typeof booking.customerLng === "number" ? booking.customerLng : 77.5946,
      });
      setSosRecord(res.data);
      toast.success(`Safety SOS alert ${res.data?.sosId || "dispatched"}! Operations team notified.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to dispatch Safety SOS");
    } finally {
      setTriggeringSos(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/customer/bookings")}
          className="-ml-2"
        >
          <ArrowLeft className="h-4 w-4" /> Back to My Bookings
        </Button>

        {booking.status !== "CANCELLED" && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleEmergencySos}
            disabled={triggeringSos}
            className="rounded-full"
          >
            <ShieldAlert className="h-4 w-4" />
            {triggeringSos ? "Dispatching SOS..." : sosRecord ? `SOS Active (${sosRecord.sosId})` : "Safety SOS"}
          </Button>
        )}
      </div>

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

          {booking.servicePin && (
            <div className="bg-role-surface border border-role-accent/30 p-4 rounded-2xl md:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-role-deep block">
                  Arrival Verification PIN
                </span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Share this 4-digit security code with your specialist at arrival to verify and start the service.
                </p>
              </div>
              <span className="font-mono text-2xl font-extrabold tracking-[0.25em] text-role-deep bg-card border border-role-accent/30 px-4 py-2 rounded-xl text-center">
                {booking.servicePin}
              </span>
            </div>
          )}

          {booking.problemDescription && (
            <div className="bg-secondary p-4 rounded-2xl border border-border md:col-span-2">
              <span className="text-muted-foreground block">Problem Description</span>
              <span className="font-medium text-foreground text-sm mt-1 block">
                {booking.problemDescription}
              </span>
            </div>
          )}

          {booking.serviceAddress && (
            <div className="bg-secondary p-4 rounded-2xl border border-border md:col-span-2">
              <span className="text-muted-foreground block">Service Address &amp; Location</span>
              <span className="font-semibold text-foreground text-sm mt-1 block">
                {booking.serviceAddress}
                {booking.landmark ? ` (${booking.landmark})` : ""}
              </span>
              {booking.instructions && (
                <span className="text-muted-foreground block mt-1">Notes: {booking.instructions}</span>
              )}
              {typeof booking.customerLat === "number" && typeof booking.customerLng === "number" && (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${booking.customerLat}&mlon=${booking.customerLng}#map=16/${booking.customerLat}/${booking.customerLng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-role-accent font-semibold hover:underline inline-block mt-1"
                >
                  View Map Pin ({booking.customerLat.toFixed(4)}, {booking.customerLng.toFixed(4)}) →
                </a>
              )}
            </div>
          )}

          {Array.isArray(booking.photoUrls) && booking.photoUrls.length > 0 && (
            <div className="bg-secondary p-4 rounded-2xl border border-border md:col-span-2">
              <span className="text-muted-foreground block mb-2">Customer Attached Issue Photos</span>
              <div className="flex flex-wrap gap-2">
                {booking.photoUrls.map((url: string, idx: number) => (
                  <a
                    key={idx}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="h-16 w-16 rounded-xl overflow-hidden border border-border block"
                  >
                    <img src={url} alt={`Issue ${idx + 1}`} className="h-full w-full object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {booking.completionProof && (
            <div className="bg-role-surface p-4 rounded-2xl border border-role-accent/30 md:col-span-2 space-y-2">
              <span className="text-role-deep font-bold text-xs uppercase tracking-wider block">
                Provider Work Completion Proof
              </span>
              {booking.completionProof.notes && (
                <p className="text-xs text-foreground leading-relaxed">
                  {booking.completionProof.notes}
                </p>
              )}
              {Array.isArray(booking.completionProof.photoUrls) &&
                booking.completionProof.photoUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {booking.completionProof.photoUrls.map((url: string, idx: number) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="h-16 w-16 rounded-xl overflow-hidden border border-role-accent/30 block"
                      >
                        <img src={url} alt={`Completion ${idx + 1}`} className="h-full w-full object-cover" />
                      </a>
                    ))}
                  </div>
                )}
            </div>
          )}
        </div>
      </div>

      <BookingChatPanel
        bookingId={booking.id}
        recipientId={booking.service?.provider?.userId}
        recipientLabel={booking.service?.provider?.businessName || "Assigned Specialist"}
      />

      {invoice && (
        <div className="bg-card border border-border rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-divider pb-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-role-surface border border-role-accent/25 text-role-accent flex items-center justify-center">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-foreground">
                  Itemized Tax Invoice · {invoice.invoiceNumber}
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Issued {new Date(invoice.issuedAt).toLocaleString()} · {invoice.paymentMethod} ({invoice.paymentStatus})
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => typeof window !== "undefined" && window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              Print Receipt
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-secondary p-3 rounded-xl border border-border">
              <span className="text-muted-foreground block">Base Service</span>
              <span className="font-bold text-foreground tabular-nums">${Number(invoice.subtotal || 0).toFixed(2)}</span>
            </div>
            <div className="bg-secondary p-3 rounded-xl border border-border">
              <span className="text-muted-foreground block">Urgent / Cancel Fees</span>
              <span className="font-bold text-foreground tabular-nums">
                ${(Number(invoice.urgentFee || 0) + Number(invoice.cancellationFeeApplied || 0)).toFixed(2)}
              </span>
            </div>
            <div className="bg-secondary p-3 rounded-xl border border-border">
              <span className="text-muted-foreground block">Tax ({invoice.taxRatePercent}%)</span>
              <span className="font-bold text-foreground tabular-nums">${Number(invoice.taxAmount || 0).toFixed(2)}</span>
            </div>
            <div className="bg-role-surface p-3 rounded-xl border border-role-accent/30">
              <span className="text-role-deep block font-semibold">Total Billed</span>
              <span className="font-extrabold text-role-deep text-sm tabular-nums">
                ${Number(invoice.totalAmount || 0).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
