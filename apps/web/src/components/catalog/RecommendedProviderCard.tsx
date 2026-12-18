'use client';

import React from 'react';
import { Star, ShieldCheck, MapPin, Award, CheckCircle, Zap } from 'lucide-react';

export interface RecommendedProviderProps {
  providerId: string;
  businessName: string;
  isVerified: boolean;
  score: number;
  breakdown: {
    ratingScore: number;
    completionScore: number;
    responseTimeScore: number;
    distanceScore: number;
    repeatCustomerScore: number;
  };
  distanceKm?: number;
  averageRating: number;
  completedBookingsCount: number;
  onSelect?: (providerId: string) => void;
}

export const RecommendedProviderCard: React.FC<RecommendedProviderProps> = React.memo(({
  providerId,
  businessName,
  isVerified,
  score,
  breakdown,
  distanceKm,
  averageRating,
  completedBookingsCount,
  onSelect,
}) => {
  const matchPercentage = Math.round(score * 100);

  return (
    <div className="relative group overflow-hidden rounded-2xl bg-[#141416]/80 border border-[#26282E] hover:border-[#E14D2A]/50 p-6 transition-all duration-300 hover:shadow-xl hover:shadow-[#E14D2A]/20">
      {/* AI Match Badge */}
      <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E14D2A]/10 border border-[#E14D2A]/30 text-role-accent text-xs font-semibold">
        <Zap className="w-3.5 h-3.5 fill-indigo-400" />
        <span>{matchPercentage}% AI Match</span>
      </div>

      <div className="flex items-start gap-4">
        {/* Avatar Placeholder */}
        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#141416] to-purple-600 flex items-center justify-center text-white font-bold text-xl shadow-md">
          {businessName.charAt(0).toUpperCase()}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-white truncate">{businessName}</h3>
            {isVerified && (
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            )}
          </div>

          <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
            <span className="flex items-center gap-1 text-amber-400 font-semibold">
              <Star className="w-4 h-4 fill-amber-400" />
              {averageRating}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              {completedBookingsCount} jobs completed
            </span>
            {distanceKm !== undefined && (
              <>
                <span>•</span>
                <span className="flex items-center gap-1 text-[#FF8A6B]">
                  <MapPin className="w-4 h-4" />
                  {distanceKm} km away
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* AI Recommendation Score Breakdown */}
      <div className="mt-5 pt-4 border-t border-[#2C2E35]/80 grid grid-cols-5 gap-2 text-center text-xs">
        <div className="bg-[#1C1D22]/40 rounded-lg p-2">
          <div className="text-muted-foreground mb-0.5">Rating</div>
          <div className="font-semibold text-[#E5DFD3]">{Math.round(breakdown.ratingScore * 100)}%</div>
        </div>
        <div className="bg-[#1C1D22]/40 rounded-lg p-2">
          <div className="text-muted-foreground mb-0.5">Completion</div>
          <div className="font-semibold text-[#E5DFD3]">{Math.round(breakdown.completionScore * 100)}%</div>
        </div>
        <div className="bg-[#1C1D22]/40 rounded-lg p-2">
          <div className="text-muted-foreground mb-0.5">Speed</div>
          <div className="font-semibold text-[#E5DFD3]">{Math.round(breakdown.responseTimeScore * 100)}%</div>
        </div>
        <div className="bg-[#1C1D22]/40 rounded-lg p-2">
          <div className="text-muted-foreground mb-0.5">Distance</div>
          <div className="font-semibold text-[#E5DFD3]">{Math.round(breakdown.distanceScore * 100)}%</div>
        </div>
        <div className="bg-[#1C1D22]/40 rounded-lg p-2">
          <div className="text-muted-foreground mb-0.5">Repeat</div>
          <div className="font-semibold text-[#E5DFD3]">{Math.round(breakdown.repeatCustomerScore * 100)}%</div>
        </div>
      </div>

      {/* Action Button */}
      <button
        onClick={() => onSelect?.(providerId)}
        className="w-full mt-4 py-2.5 px-4 rounded-xl bg-[#141416] hover:bg-role-accent text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[#141416]/15"
      >
        <Award className="w-4 h-4" />
        <span>View Recommended Services</span>
      </button>
    </div>
  );
});
