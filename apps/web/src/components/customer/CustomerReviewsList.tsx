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
    <div className="bg-white rounded-xl border border-[#E5DFD3] shadow-sm overflow-hidden">
      <div className="p-4 border-b border-[#E5DFD3] flex items-center justify-between">
        <h3 className="text-base font-bold text-[#141416]">Submitted Ratings & Reviews</h3>
        <span className="text-xs text-[#66635B] font-medium">{reviews.length} Reviews Written</span>
      </div>

      {reviews.length === 0 ? (
        <div className="p-8 text-center text-[#66635B] text-sm">
          You haven't written any reviews yet. Complete a service booking to leave feedback!
        </div>
      ) : (
        <div className="divide-y divide-[#EFECE4]">
          {reviews.map((item) => (
            <div key={item.id} className="p-5 hover:bg-[#FAF8F4]/60 transition-colors">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-bold text-[#141416]">
                    {item.booking?.service?.name || "Service"}
                  </h4>
                  <p className="text-xs text-[#66635B] mt-0.5">
                    Provider: {item.booking?.service?.provider?.businessName || "Service Provider"}
                  </p>
                </div>
                <span className="text-[11px] text-[#8A857B] font-medium">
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
                <p className="mt-2 text-xs text-[#57534E] bg-[#FAF8F4] p-3 rounded-lg border border-[#EFECE4]">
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
