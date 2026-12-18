import React from "react";

export interface ReviewItem {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  author?: {
    email: string;
  };
  booking?: {
    service?: {
      name: string;
    };
  };
}

interface ReviewsListProps {
  reviews: ReviewItem[];
}

export const ReviewsList: React.FC<ReviewsListProps> = ({ reviews }) => {
  if (reviews.length === 0) {
    return (
      <div className="bg-card rounded-xl border border-border p-8 text-center text-sm text-muted-foreground">
        No customer reviews written yet.
      </div>
    );
  }

  const averageRating = (
    reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
  ).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="bg-amber-50/50 border border-[var(--status-warning)]/30 rounded-xl p-5 flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-[var(--status-warning)] uppercase tracking-wider">
            Overall Client Rating
          </span>
          <div className="flex items-center space-x-2 mt-1">
            <span className="text-3xl font-extrabold text-foreground">{averageRating}</span>
            <div className="text-amber-400 text-xl">
              {"★".repeat(Math.round(Number(averageRating)))}
              <span className="text-[#C5C1B8]">
                {"★".repeat(5 - Math.round(Number(averageRating)))}
              </span>
            </div>
          </div>
        </div>
        <span className="text-xs font-bold text-text-secondary bg-card px-3 py-1.5 rounded-lg border border-[var(--status-warning)]/30 shadow-sm">
          {reviews.length} Total Reviews
        </span>
      </div>

      <div className="space-y-4">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="bg-card rounded-xl border border-border p-5 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-foreground">
                  {rev.author?.email || "Verified Customer"}
                </p>
                {rev.booking?.service?.name && (
                  <p className="text-xs text-muted-foreground">Service: {rev.booking.service.name}</p>
                )}
              </div>
              <div className="flex items-center space-x-1 text-amber-400 text-sm font-bold">
                <span>{"★".repeat(rev.rating)}</span>
                <span className="text-xs text-muted-foreground font-semibold ml-1">({rev.rating}/5)</span>
              </div>
            </div>

            <p className="text-xs text-text-secondary leading-relaxed bg-secondary p-3 rounded-lg border border-divider">
              "{rev.comment}"
            </p>

            <span className="text-[10px] text-muted-foreground block text-right">
              {new Date(rev.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
