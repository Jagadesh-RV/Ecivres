import React from "react";
import { RatingStars } from "../ui/RatingStars";

export interface CustomerReviewItem {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  booking?: {
    service?: {
      name: string;
      provider?: {
        businessName: string;
      };
    };
  };
}

interface CustomerReviewsListProps {
  reviews: CustomerReviewItem[];
}

export const CustomerReviewsList: React.FC<CustomerReviewsListProps> = ({ reviews }) => {
  return (
    <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <h3 className="text-base font-bold text-foreground">Submitted Ratings & Reviews</h3>
        <span className="text-xs text-muted-foreground font-medium">{reviews.length} Reviews Written</span>
      </div>

      {reviews.length === 0 ? (
        <div className="p-8 text-center text-muted-foreground text-sm">
          You haven't written any reviews yet. Complete a service booking to leave feedback!
        </div>
      ) : (
        <div className="divide-y divide-divider">
          {reviews.map((item) => (
            <div key={item.id} className="p-5 hover:bg-[#FAF8F4]/60 transition-colors">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-bold text-foreground">
                    {item.booking?.service?.name || "Service"}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Provider: {item.booking?.service?.provider?.businessName || "Service Provider"}
                  </p>
                </div>
                <span className="text-[11px] text-muted-foreground font-medium">
                  {new Date(item.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>

              <div className="mt-3 flex items-center space-x-2">
                <RatingStars rating={item.rating} />
              </div>

              {item.comment && (
                <p className="mt-2 text-xs text-text-secondary bg-secondary p-3 rounded-lg border border-divider">
                  "{item.comment}"
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
