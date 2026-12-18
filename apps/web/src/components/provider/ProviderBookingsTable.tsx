"use client";

import React, { useState } from "react";
import { Calendar, CheckCircle2, Clock, Mail, XCircle, MapPin, KeyRound, MessageSquare } from "lucide-react";
import { Badge } from "../ui/badge";

export interface ProviderBookingItem {
  id: string;
  customerId?: string;
  status: "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  scheduledAt: string;
  bookingType?: string;
  pinVerified?: boolean;
  pinVerifiedAt?: string | null;
  problemDescription?: string | null;
  photoUrls?: string[] | null;
  serviceAddress?: string | null;
  landmark?: string | null;
  instructions?: string | null;
  customerLat?: number | null;
  customerLng?: number | null;
  service?: {
    name: string;
    price: number;
  };
  customer?: {
    email?: string;
    customerProfile?: {
      firstName?: string;
      lastName?: string;
      phone?: string;
    };
    user?: {
      email: string;
    };
    firstName?: string;
    lastName?: string;
  };
}

interface ProviderBookingsTableProps {
  bookings: ProviderBookingItem[];
  onUpdateStatus?: (id: string, status: string) => void;
  onAccept?: (id: string) => void;
  onReject?: (id: string) => void;
  onReschedule?: (booking: ProviderBookingItem) => void;
  onVerifyPin?: (booking: ProviderBookingItem) => void;
  onOpenChat?: (booking: ProviderBookingItem) => void;
}

export const ProviderBookingsTable: React.FC<ProviderBookingsTableProps> = ({
  bookings,
  onUpdateStatus,
  onAccept,
  onReject,
  onReschedule,
  onVerifyPin,
  onOpenChat,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const filtered = bookings.filter((b) => {
    if (statusFilter === "ALL") return true;
    return b.status === statusFilter;
  });

  const getBadgeVariant = (status: string) => {
    switch (status) {
      case "CONFIRMED":
        return "success";
      case "PENDING":
        return "warning";
      case "COMPLETED":
        return "primary";
      case "CANCELLED":
        return "danger";
      default:
        return "secondary";
    }
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-2xs overflow-hidden">
      <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-extrabold text-foreground">Client Booking Requests</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Confirm incoming bookings, reschedule, or mark complete</p>
        </div>
        <div className="flex items-center flex-wrap gap-1.5">
          {["ALL", "PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"].map((st) => {
            const count =
              st === "ALL" ? bookings.length : bookings.filter((b) => b.status === st).length;
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                  statusFilter === st
                    ? "bg-role-accent text-role-on-accent border-role-accent"
                    : "bg-secondary text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-muted-foreground text-sm">
          No client bookings found for filter <span className="font-bold">{statusFilter}</span>.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[680px]">
            <thead className="bg-secondary border-b border-border text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Scheduled Time</th>
                <th className="px-5 py-3.5">Revenue</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {filtered.map((b) => {
                const customerName = b.customer?.customerProfile?.firstName
                  ? `${b.customer.customerProfile.firstName} ${b.customer.customerProfile.lastName || ""}`.trim()
                  : null;
                const customerEmail = b.customer?.email || b.customer?.user?.email;

                return (
                  <tr key={b.id} className="hover:bg-secondary transition-colors">
                    <td className="px-5 py-4 space-y-1.5 max-w-xs">
                      <p className="font-bold text-foreground">{b.service?.name || "Service Listing"}</p>
                      {b.bookingType === "INSTANT" && (
                        <span className="text-[10px] font-bold uppercase text-[var(--status-warning)] bg-[var(--status-warning-soft)] px-2 py-0.5 rounded-full">
                          ⚡ Instant
                        </span>
                      )}
                      {b.problemDescription && (
                        <p className="text-xs text-text-secondary line-clamp-2">{b.problemDescription}</p>
                      )}
                      {b.serviceAddress && (
                        <p className="text-[11px] text-muted-foreground inline-flex items-start gap-1">
                          <MapPin className="h-3 w-3 text-role-accent shrink-0 mt-0.5" />
                          <span>
                            {b.serviceAddress}
                            {b.landmark ? ` • ${b.landmark}` : ""}
                            {b.instructions ? ` • Note: ${b.instructions}` : ""}
                          </span>
                        </p>
                      )}
                      {typeof b.customerLat === "number" && typeof b.customerLng === "number" && (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${b.customerLat}&mlon=${b.customerLng}#map=16/${b.customerLat}/${b.customerLng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-semibold text-role-accent hover:underline block"
                        >
                          View Customer Pin ({b.customerLat.toFixed(4)}, {b.customerLng.toFixed(4)}) →
                        </a>
                      )}
                      {Array.isArray(b.photoUrls) && b.photoUrls.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {b.photoUrls.slice(0, 4).map((url, idx) => (
                            <a
                              key={idx}
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="h-9 w-9 rounded-md overflow-hidden border border-border block"
                            >
                              <img src={url} alt={`Issue ${idx + 1}`} className="h-full w-full object-cover" />
                            </a>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-full bg-role-surface text-role-deep border border-role-accent/25 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {(customerName || customerEmail || "CU").substring(0, 2)}
                        </div>
                        <div className="min-w-0">
                          {customerName && (
                            <p className="font-semibold text-foreground text-xs truncate">{customerName}</p>
                          )}
                          <p className="text-xs text-muted-foreground inline-flex items-center gap-1 truncate">
                            <Mail className="h-3 w-3 shrink-0" />
                            {customerEmail || "Customer"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-text-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        {new Date(b.scheduledAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-extrabold text-foreground tabular-nums">
                      ${b.service?.price?.toFixed(2) || "0.00"}
                    </td>
                    <td className="px-5 py-4">
                      <Badge label={b.status} variant={getBadgeVariant(b.status)} size="sm" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        {b.status === "PENDING" && (
                          <>
                            <button
                              onClick={() => (onAccept ? onAccept(b.id) : onUpdateStatus?.(b.id, "CONFIRMED"))}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors cursor-pointer shadow-2xs"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                            </button>
                            <button
                              onClick={() => (onReject ? onReject(b.id) : onUpdateStatus?.(b.id, "CANCELLED"))}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[var(--status-error)] bg-[var(--status-error-soft)] hover:bg-red-100 rounded-lg transition-colors border border-[var(--status-error)]/30 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </button>
                          </>
                        )}
                        {(b.status === "PENDING" || b.status === "CONFIRMED") && onReschedule && (
                          <button
                            onClick={() => onReschedule(b)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[var(--status-warning)] bg-[var(--status-warning-soft)] hover:bg-amber-100 rounded-lg transition-colors border border-[var(--status-warning)]/30 cursor-pointer"
                          >
                            <Clock className="h-3.5 w-3.5" /> Reschedule
                          </button>
                        )}
                        {b.status === "CONFIRMED" && onVerifyPin && !b.pinVerified && (
                          <button
                            onClick={() => onVerifyPin(b)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-role-deep bg-role-surface hover:bg-role-soft rounded-lg transition-colors border border-role-accent/30 cursor-pointer"
                          >
                            <KeyRound className="h-3.5 w-3.5" /> Verify PIN
                          </button>
                        )}
                        {(b.status === "CONFIRMED" || b.status === "IN_PROGRESS") && onUpdateStatus && (
                          <button
                            onClick={() => onUpdateStatus(b.id, "COMPLETED")}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#141416] rounded-lg hover:bg-role-strong transition-colors cursor-pointer shadow-2xs"
                          >
                            Mark Completed
                          </button>
                        )}
                        {onOpenChat && (
                          <button
                            onClick={() => onOpenChat(b)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-foreground bg-secondary hover:bg-card rounded-lg transition-colors border border-border cursor-pointer"
                            title="Open reservation chat"
                          >
                            <MessageSquare className="h-3.5 w-3.5" /> Chat
                          </button>
                        )}
                        {b.status === "COMPLETED" && (
                          <span className="text-xs font-bold text-emerald-600">✓ Payout Credited</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
