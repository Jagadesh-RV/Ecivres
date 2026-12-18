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
      <div className="bg-card rounded-2xl max-w-md w-full p-6 shadow-2xl border border-divider animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center pb-4 border-b border-divider">
          <div>
            <h3 className="text-lg font-bold text-foreground">Reschedule Booking</h3>
            <p className="text-xs text-muted-foreground">Booking ID: {bookingId}</p>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-text-secondary text-lg font-bold p-1 rounded-lg hover:bg-secondary"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {currentDate && (
            <div className="bg-[var(--status-warning-soft)] border border-[var(--status-warning)]/30 rounded-lg p-3 text-xs text-[var(--status-warning)]">
              <span className="font-semibold">Current Schedule:</span>{" "}
              {new Date(currentDate).toLocaleString()}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">
              Select New Date
            </label>
            <input
              type="date"
              required
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full px-3 py-2 border border-border-strong rounded-lg text-sm focus:ring-2 focus:ring-[#141416]/20 focus:border-role-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">
              Select New Time
            </label>
            <input
              type="time"
              required
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="w-full px-3 py-2 border border-border-strong rounded-lg text-sm focus:ring-2 focus:ring-[#141416]/20 focus:border-role-accent"
            />
          </div>

          <div className="pt-4 border-t border-divider flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-secondary rounded-lg transition-colors"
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
