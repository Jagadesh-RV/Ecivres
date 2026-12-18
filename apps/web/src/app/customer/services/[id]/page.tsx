"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Clock, ShieldCheck, Zap, Calendar } from "lucide-react";
import { client } from "../../../../lib/axios";
import { Button } from "../../../../components/ui/button";
import { RatingStars } from "../../../../components/ui/RatingStars";
import { PageSkeleton } from "../../../../components/ui/page-header";

export default function ServiceDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();

  const [service, setService] = useState<any>(null);
  const [scheduledAt, setScheduledAt] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    client
      .get(`/services/${resolvedParams.id}`)
      .then((res) => setService(res.data))
      .catch((err) => console.error("Failed to load service", err))
      .finally(() => setIsLoading(false));
  }, [resolvedParams.id]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduledAt) {
      setError("Please select a date and time for the appointment");
      return;
    }

    setIsBooking(true);
    setError("");
    try {
      await client.post("/bookings", {
        serviceId: resolvedParams.id,
        scheduledAt: new Date(scheduledAt).toISOString(),
      });
      toast.success("Scheduled booking confirmed!");
      router.push("/customer/bookings");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to book service");
    } finally {
      setIsBooking(false);
    }
  };

  if (isLoading) {
    return <PageSkeleton rows={3} />;
  }

  if (!service) {
    return (
      <div className="p-8 text-center text-muted-foreground text-sm rounded-3xl bg-card border border-border">
        Service listing not found.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link href="/customer/services" className="inline-block">
        <Button variant="ghost" size="sm" className="-ml-2">
          <ArrowLeft className="h-4 w-4" /> Back to Services
        </Button>
      </Link>

      <div className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-divider pb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-role-accent bg-role-surface border border-role-accent/25 px-3 py-1 rounded-full">
              {service.category?.name || "Professional Service"}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mt-3">
              {service.name}
            </h1>
            <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
              Offered by{" "}
              <span className="font-bold text-foreground inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                {service.provider?.businessName || "Verified Provider"}
              </span>
            </p>
          </div>
          <div className="rounded-2xl obsidian-panel text-[#FAF8F4] px-5 py-4 text-left md:text-right shrink-0">
            <span className="text-3xl font-extrabold tabular-nums">₹{service.price?.toFixed(2)}</span>
            <p className="text-xs text-[#C5C1B8] mt-1 inline-flex md:justify-end items-center gap-1 w-full">
              <Clock className="h-3.5 w-3.5 text-[#FF8A6B]" /> {service.duration} mins duration
            </p>
          </div>
        </div>

        <div className="border-b border-divider pb-6 space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
            Service Description
          </h3>
          <p className="text-sm text-text-secondary leading-relaxed">{service.description}</p>
          <div className="flex items-center gap-2 pt-1">
            <RatingStars rating={4.9} />
            <span className="text-xs text-muted-foreground font-semibold">(24 verified customer reviews)</span>
          </div>
        </div>

        <form onSubmit={handleBook} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4 text-role-accent" /> Schedule Appointment
            </h3>
            <Link href="/customer/instant-booking">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-role-accent hover:underline">
                <Zap className="h-3.5 w-3.5" /> Need it right now? Book Instantly →
              </span>
            </Link>
          </div>

          {error && (
            <div className="p-3.5 text-xs text-[var(--status-error)] bg-[var(--status-error-soft)] rounded-xl border border-[var(--status-error)]/30 font-medium">
              {error}
            </div>
          )}

          <div className="space-y-1.5 max-w-sm">
            <label className="text-xs font-semibold text-text-secondary">Select Date & Time</label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full h-10 px-3.5 text-sm border border-border-strong bg-secondary rounded-xl focus:bg-card focus:outline-none focus:border-role-accent"
              required
            />
          </div>

          <Button type="submit" disabled={isBooking} className="w-full sm:w-auto px-8">
            {isBooking ? "Confirming Booking..." : "Confirm Scheduled Reservation"}
          </Button>
        </form>
      </div>
    </div>
  );
}
