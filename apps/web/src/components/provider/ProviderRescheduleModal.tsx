"use client";

import React, { useState } from "react";

interface ProviderRescheduleModalProps {
  isOpen: boolean;
  bookingId: string;
  currentDate?: string;
  onClose: () => void;
  onReschedule: (bookingId: string, newScheduledAt: string) => Promise<void>;
}

export const ProviderRescheduleModal: React.FC<ProviderRescheduleModalProps> = ({
  isOpen,
  bookingId,
  currentDate,
  onClose,
  onReschedule,
}) => {
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("10:00");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDate) return;
    setSubmitting(true);
    try {
      const scheduledAt = new Date(`${newDate}T${newTime}:00Z`).toISOString();
      await onReschedule(bookingId, scheduledAt);
      onClose();
    } catch (err) {
      console.error("Reschedule failed:", err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#EFECE4] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center pb-4 border-b border-[#EFECE4]">
          <div>
            <h3 className="text-lg font-bold text-[#141416]">Reschedule Booking</h3>
            <p className="text-xs text-[#66635B]">Booking ID: {bookingId}</p>
          </div>
          <button
            onClick={onClose}
            className="text-[#8A857B] hover:text-[#57534E] text-lg font-bold p-1 rounded-lg hover:bg-[#EFECE4]"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {currentDate && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
              <span className="font-semibold">Current Schedule:</span>{" "}
              {new Date(currentDate).toLocaleString()}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#3F3C36] mb-1">
              Select New Date
            </label>
            <input
              type="date"
              required
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full px-3 py-2 border border-[#DDD6C8] rounded-lg text-sm focus:ring-2 focus:ring-[#141416]/20 focus:border-[#141416]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3F3C36] mb-1">
              Select New Time
            </label>
            <input
              type="time"
              required
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="w-full px-3 py-2 border border-[#DDD6C8] rounded-lg text-sm focus:ring-2 focus:ring-[#141416]/20 focus:border-[#141416]"
            />
          </div>

          <div className="pt-4 border-t border-[#EFECE4] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#57534E] hover:bg-[#EFECE4] rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !newDate}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#141416] rounded-lg hover:bg-[#1F2127] disabled:opacity-50 transition-colors"
            >
              {submitting ? "Updating..." : "Confirm Reschedule"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
