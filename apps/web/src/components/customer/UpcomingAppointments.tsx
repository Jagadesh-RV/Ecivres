import React from "react";
import Link from "next/link";
import { Calendar, ArrowRight } from "lucide-react";
import { BookingItem } from "./CustomerBookingsTable";

interface UpcomingAppointmentsProps {
  bookings: BookingItem[];
}

export const UpcomingAppointments: React.FC<UpcomingAppointmentsProps> = ({ bookings }) => {
  const upcoming = bookings.filter((b) => b.status === "PENDING" || b.status === "CONFIRMED");

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-extrabold text-slate-900">Upcoming Schedule</h3>
        <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">
          {upcoming.length} Active
        </span>
      </div>

      {upcoming.length === 0 ? (
        <div className="text-center py-8 px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-3">
          <Calendar className="h-7 w-7 text-slate-400 mx-auto" />
          <p className="text-xs text-slate-500">No upcoming service appointments scheduled.</p>
          <Link
            href="/customer/instant-booking"
            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline"
          >
            Book Instantly Now <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {upcoming.slice(0, 5).map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50/70 to-white flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Calendar className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 truncate">{item.service?.name}</h4>
                  <p className="text-xs text-slate-500 truncate">
                    {item.service?.provider?.businessName || "Provider"} •{" "}
                    {new Date(item.scheduledAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
              <span className="text-xs font-extrabold text-indigo-700 bg-indigo-100/80 px-2.5 py-1 rounded-full shrink-0 tabular-nums">
                ${item.service?.price?.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
