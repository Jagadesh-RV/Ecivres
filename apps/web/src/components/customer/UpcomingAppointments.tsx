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
    <div className="bg-white rounded-2xl border border-[#E5DFD3] p-5 shadow-2xs space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-extrabold text-[#141416]">Upcoming Schedule</h3>
        <span className="text-xs font-bold text-[#C93F1E] bg-[#FFF1ED] border border-[#FAD4C8] px-2.5 py-0.5 rounded-full">
          {upcoming.length} Active
        </span>
      </div>

      {upcoming.length === 0 ? (
        <div className="text-center py-8 px-4 bg-[#FAF8F4] rounded-xl border border-dashed border-[#D8D0C1] space-y-3">
          <Calendar className="h-7 w-7 text-[#8A857B] mx-auto" />
          <p className="text-xs text-[#66635B]">No upcoming service appointments scheduled.</p>
          <Link
            href="/customer/instant-booking"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#E14D2A] hover:underline"
          >
            Book Instantly Now <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {upcoming.slice(0, 5).map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#141416] text-[#FAF8F4] flex items-center justify-center shrink-0">
                  <Calendar className="h-4 w-4 text-[#FF8A6B]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-[#141416] truncate">{item.service?.name}</h4>
                  <p className="text-xs text-[#66635B] truncate">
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
              <span className="text-xs font-extrabold text-[#141416] bg-white border border-[#E5DFD3] px-2.5 py-1 rounded-full shrink-0 tabular-nums">
                ${item.service?.price?.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
