"use client";

import React, { useState } from "react";
import { Badge } from "../ui/badge";
import { Calendar, Clock, Building2 } from "lucide-react";

export interface BookingItem {
  id: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  scheduledAt: string;
  bookingType?: string;
  service: {
    id: string;
    name: string;
    price: number;
    provider?: {
      businessName: string;
    };
  };
}

interface CustomerBookingsTableProps {
  bookings: BookingItem[];
  onRescheduleBooking?: (booking: BookingItem) => void;
  onCancelBooking?: (booking: any) => void;
}

export const CustomerBookingsTable: React.FC<CustomerBookingsTableProps> = ({
  bookings,
  onRescheduleBooking,
  onCancelBooking,
}) => {
  const [filter, setFilter] = useState<string>("ALL");

  const filteredBookings = bookings.filter((b) => {
    if (filter === "ALL") return true;
    return b.status === filter;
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
          <h3 className="text-base font-extrabold text-[#141416]">Service Bookings History</h3>
          <p className="text-xs text-[#66635B] mt-0.5">Filter by reservation status</p>
        </div>
        <div className="flex items-center flex-wrap gap-1.5">
          {["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].map((st) => {
            const count =
              st === "ALL" ? bookings.length : bookings.filter((b) => b.status === st).length;
            return (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                  filter === st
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

      {filteredBookings.length === 0 ? (
        <div className="p-10 text-center text-[#66635B] text-sm">
          No bookings found for status <span className="font-bold">{filter}</span>.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[680px]">
            <thead className="bg-[#FAF8F4] border-b border-[#E5DFD3] text-[11px] font-bold text-[#66635B] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Provider</th>
                <th className="px-5 py-3.5">Scheduled Date</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-bold text-slate-900">{b.service?.name || "Service"}</div>
                    {b.bookingType === "INSTANT" && (
                      <span className="text-[10px] font-bold uppercase text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                        ⚡ Instant
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      {b.service?.provider?.businessName || "Service Provider"}
                    </span>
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
                  <td className="px-5 py-4 text-right space-x-2">
                    {(b.status === "PENDING" || b.status === "CONFIRMED") && (
                      <>
                        {onRescheduleBooking && (
                          <button
                            onClick={() => onRescheduleBooking(b)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <Clock className="h-3 w-3" /> Reschedule
                          </button>
                        )}
                        {onCancelBooking && (
                          <button
                            onClick={() => onCancelBooking(b)}
                            className="px-2.5 py-1 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </>
                    )}
                    {b.status === "COMPLETED" && (
                      <span className="text-xs font-semibold text-emerald-600">✓ Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
