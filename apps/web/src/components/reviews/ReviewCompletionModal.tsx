"use client";

import React, { useState } from "react";
import { client } from "../../lib/axios";

interface ReviewCompletionModalProps {
  isOpen: boolean;
  bookingId: string;
  serviceName?: string;
  onClose: () => void;
  onSubmitted?: () => void;
}

export const ReviewCompletionModal: React.FC<ReviewCompletionModalProps> = ({
  isOpen,
  bookingId,
  serviceName,
  onClose,
  onSubmitted,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await client.post("/reviews", {
        bookingId,
        rating,
        comment,
      });
      if (onSubmitted) onSubmitted();
      onClose();
    } catch (err) {
      const errorMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || "Failed to submit review";
      alert(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="bg-card rounded-2xl max-w-md w-full p-6 shadow-2xl border border-divider animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center pb-3 border-b border-divider">
          <div>
            <h3 className="text-lg font-bold text-foreground">How was your service?</h3>
            <p className="text-xs text-muted-foreground">{serviceName || `Booking ID: ${bookingId}`}</p>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-text-secondary text-lg font-bold p-1 rounded-lg hover:bg-secondary"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="flex flex-col items-center justify-center py-2">
            <span className="text-xs font-semibold text-muted-foreground mb-2">Tap to Rate</span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating ?? rating);
                return (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    className="text-3xl transition-transform hover:scale-125 focus:outline-hidden"
                  >
                    <span className={active ? "text-amber-400" : "text-[#E5DFD3]"}>★</span>
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-bold text-[var(--status-warning)] mt-1">
              {rating === 5 ? "Excellent (5/5)" : rating === 4 ? "Very Good (4/5)" : rating === 3 ? "Average (3/5)" : rating === 2 ? "Below Average (2/5)" : "Poor (1/5)"}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">
              Your Review / Feedback
            </label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share details of your experience to help future customers..."
              className="w-full px-3 py-2 border border-border-strong rounded-lg text-xs focus:ring-2 focus:ring-[#141416]/20 focus:border-role-accent"
            />
          </div>

          <div className="pt-3 border-t border-divider flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-secondary rounded-lg transition-colors"
            >
              Skip for Now
            </button>
            <button
              type="submit"
              disabled={submitting || !comment.trim()}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#141416] hover:bg-[#1F2127] rounded-lg disabled:opacity-50 transition-colors shadow-sm"
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
