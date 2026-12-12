"use client";

import React, { useState } from "react";
import { Calendar, CheckCircle2, Clock, Mail, XCircle } from "lucide-react";
import { Badge } from "../ui/badge";

export interface ProviderBookingItem {
  id: string;
  status: "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  scheduledAt: string;
  bookingType?: string;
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
}

export const ProviderBookingsTable: React.FC<ProviderBookingsTableProps> = ({
  bookings,
  onUpdateStatus,
  onAccept,
  onReject,
  onReschedule,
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
    <div className="bg-white rounded-2xl border border-[#E5DFD3] shadow-2xs overflow-hidden">
      <div className="p-5 border-b border-[#E5DFD3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-extrabold text-[#141416]">Client Booking Requests</h3>
          <p className="text-xs text-[#66635B] mt-0.5">Confirm incoming bookings, reschedule, or mark complete</p>
        </div>
        <div className="flex items-center flex-wrap gap-1.5">
          {["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].map((st) => {
            const count =
              st === "ALL" ? bookings.length : bookings.filter((b) => b.status === st).length;
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                  statusFilter === st
                    ? "bg-[#141416] text-[#FAF8F4] border-[#141416]"
                    : "bg-[#FAF8F4] text-[#66635B] border-[#E5DFD3] hover:text-[#141416]"
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-[#66635B] text-sm">
          No client bookings found for filter <span className="font-bold">{statusFilter}</span>.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[680px]">
            <thead className="bg-[#FAF8F4] border-b border-[#E5DFD3] text-[11px] font-bold text-[#66635B] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Scheduled Time</th>
                <th className="px-5 py-3.5">Revenue</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((b) => {
                const customerName = b.customer?.customerProfile?.firstName
                  ? `${b.customer.customerProfile.firstName} ${b.customer.customerProfile.lastName || ""}`.trim()
                  : null;
                const customerEmail = b.customer?.email || b.customer?.user?.email;

                return (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">{b.service?.name || "Service Listing"}</p>
                      {b.bookingType === "INSTANT" && (
                        <span className="text-[10px] font-bold uppercase text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                          ⚡ Instant
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {(customerName || customerEmail || "CU").substring(0, 2)}
                        </div>
                        <div className="min-w-0">
                          {customerName && (
                            <p className="font-semibold text-slate-900 text-xs truncate">{customerName}</p>
                          )}
                          <p className="text-xs text-slate-500 inline-flex items-center gap-1 truncate">
                            <Mail className="h-3 w-3 shrink-0" />
                            {customerEmail || "Customer"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {new Date(b.scheduledAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-extrabold text-slate-900 tabular-nums">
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
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors border border-red-200 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </button>
                          </>
                        )}
                        {(b.status === "PENDING" || b.status === "CONFIRMED") && onReschedule && (
                          <button
                            onClick={() => onReschedule(b)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors border border-amber-200 cursor-pointer"
                          >
                            <Clock className="h-3.5 w-3.5" /> Reschedule
                          </button>
                        )}
                        {b.status === "CONFIRMED" && onUpdateStatus && (
                          <button
                            onClick={() => onUpdateStatus(b.id, "COMPLETED")}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer shadow-2xs"
                          >
                            Mark Completed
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
