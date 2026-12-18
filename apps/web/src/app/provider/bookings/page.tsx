"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Zap, Camera, X } from "lucide-react";
import { client } from "../../../lib/axios";
import { uploadMediaFile } from "../../../lib/storage";
import { ProviderBookingsTable, ProviderBookingItem } from "../../../components/provider/ProviderBookingsTable";
import { ProviderRescheduleModal } from "../../../components/provider/ProviderRescheduleModal";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";
import { Button } from "../../../components/ui/button";
import { BookingChatPanel } from "../../../components/chat/BookingChatPanel";

export default function ProviderBookingsPage() {
  const [bookings, setBookings] = useState<ProviderBookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [rescheduleBooking, setRescheduleBooking] = useState<ProviderBookingItem | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [verifyingBooking, setVerifyingBooking] = useState<ProviderBookingItem | null>(null);
  const [pinInput, setPinInput] = useState("");
  const [chatBooking, setChatBooking] = useState<ProviderBookingItem | null>(null);
  const [completingBooking, setCompletingBooking] = useState<ProviderBookingItem | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");
  const [completionPhotos, setCompletionPhotos] = useState<string[]>([]);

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
    if (status === "COMPLETED") {
      const target = bookings.find((b) => b.id === id);
      if (target) {
        setCompletingBooking(target);
        setCompletionNotes("");
        setCompletionPhotos([]);
        return;
      }
    }
    try {
      await client.patch(`/bookings/${id}/status`, { status });
      toast.success(`Booking status updated to ${status}`);
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleCompletionFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const remaining = 4 - completionPhotos.length;
    try {
      const urls = await Promise.all(
        files.slice(0, remaining).map((f) => uploadMediaFile(f, "attachment")),
      );
      setCompletionPhotos((prev) => [...prev, ...urls].slice(0, 4));
    } catch {
      toast.error("Failed to attach completion photo.");
    } finally {
      e.target.value = "";
    }
  };

  const submitCompletionWithProof = async () => {
    if (!completingBooking) return;
    try {
      await client.patch(`/bookings/${completingBooking.id}/complete`, {
        notes: completionNotes.trim() || undefined,
        completionPhotoUrls: completionPhotos,
      });
      toast.success("Service marked COMPLETED and payout ledger credited!");
      setCompletingBooking(null);
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to complete booking");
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

  const submitPinVerification = async () => {
    if (!verifyingBooking) return;
    if (!/^\d{4}$/.test(pinInput.trim())) {
      toast.error("Please enter the customer's 4-digit PIN.");
      return;
    }
    try {
      await client.post(`/bookings/${verifyingBooking.id}/verify-pin`, {
        pin: pinInput.trim(),
      });
      toast.success("Arrival PIN verified! Booking is now IN_PROGRESS.");
      setVerifyingBooking(null);
      setPinInput("");
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Invalid arrival PIN");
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
            <Button size="sm" className="bg-amber-500 hover:bg-amber-400 text-foreground font-bold">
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
        onVerifyPin={(b) => {
          setVerifyingBooking(b);
          setPinInput("");
        }}
        onOpenChat={(b) => setChatBooking(b)}
      />

      {rejectingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141416]/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-extrabold text-foreground">Reject Booking Request</h3>
            <p className="text-xs text-muted-foreground">
              Optionally share why this time slot isn&apos;t available so the customer can rebook smoothly.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for declining (optional)..."
              className="w-full min-h-[88px] p-3 text-sm rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-ring/25"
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

      {verifyingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141416]/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-card border border-border p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-extrabold text-foreground">Verify Customer Arrival PIN</h3>
            <p className="text-xs text-muted-foreground">
              Ask the customer for their 4-digit security PIN for{" "}
              <span className="font-bold text-foreground">{verifyingBooking.service?.name}</span> to begin work.
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="0000"
              className="w-full text-center font-mono text-2xl tracking-[0.4em] p-3 rounded-xl border border-border bg-secondary text-foreground focus:outline-none focus:ring-2 focus:ring-ring/25"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setVerifyingBooking(null)}>
                Cancel
              </Button>
              <Button variant="brand" size="sm" onClick={submitPinVerification}>
                Verify &amp; Start
              </Button>
            </div>
          </div>
        </div>
      )}

      {chatBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141416]/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg space-y-3">
            <BookingChatPanel
              bookingId={chatBooking.id}
              recipientId={chatBooking.customerId}
              recipientLabel={
                chatBooking.customer?.customerProfile?.firstName
                  ? `${chatBooking.customer.customerProfile.firstName} ${chatBooking.customer.customerProfile.lastName || ""}`.trim()
                  : chatBooking.customer?.email || "Customer"
              }
            />
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setChatBooking(null)}>
                Close Chat
              </Button>
            </div>
          </div>
        </div>
      )}

      {completingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141416]/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-extrabold text-foreground">Complete Job &amp; Upload Proof</h3>
            <p className="text-xs text-muted-foreground">
              Add completion notes and optional after-work photos for{" "}
              <span className="font-bold text-foreground">{completingBooking.service?.name}</span>.
            </p>
            <textarea
              value={completionNotes}
              onChange={(e) => setCompletionNotes(e.target.value)}
              placeholder="Summary of work completed, parts replaced, or care tips..."
              className="w-full min-h-[84px] p-3 text-xs sm:text-sm rounded-xl border border-border bg-secondary text-foreground focus:outline-none focus:ring-2 focus:ring-ring/25"
            />
            <div className="space-y-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-role-surface text-role-deep border border-role-accent/30 cursor-pointer">
                <Camera className="h-3.5 w-3.5" />
                Attach After-Work Photos (up to 4)
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleCompletionFiles}
                  className="hidden"
                />
              </label>
              {completionPhotos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {completionPhotos.map((src, idx) => (
                    <div key={idx} className="relative h-14 w-14 rounded-lg overflow-hidden border border-border">
                      <img src={src} alt={`After work ${idx + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setCompletionPhotos((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-black/70 text-white flex items-center justify-center"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setCompletingBooking(null)}>
                Cancel
              </Button>
              <Button variant="brand" size="sm" onClick={submitCompletionWithProof}>
                Confirm Completion
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
