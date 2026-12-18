"use client";

import React from "react";
import Link from "next/link";
import { RatingStars } from "../ui/RatingStars";
import { resolveCategoryVisual } from "../../lib/brand-visuals";

export interface FavoriteServiceItem {
  id: string;
  name: string;
  description: string;
  price: number;
  duration: number;
  provider?: {
    businessName: string;
    rating?: number;
  };
}

interface FavoriteServicesGridProps {
  services: FavoriteServiceItem[];
  onRemoveFavorite?: (id: string) => void;
}

export const FavoriteServicesGrid: React.FC<FavoriteServicesGridProps> = ({
  services,
  onRemoveFavorite,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-foreground">Saved Favorites</h3>
        <span className="text-xs text-muted-foreground font-medium">{services.length} Saved Services</span>
      </div>

      {services.length === 0 ? (
        <div className="bg-card rounded-xl border border-border p-8 text-center text-muted-foreground text-sm">
          No saved favorite services yet. Browse services and click ❤️ to save them!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((item) => (
            <div
              key={item.id}
              className="group overflow-hidden bg-card rounded-xl border border-border shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="relative h-24 w-full overflow-hidden border-b border-border/60">
                  <img
                    src={resolveCategoryVisual(item.name)}
                    alt={item.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141819]/65 via-transparent to-transparent" />
                </div>
                <div className="p-5 pb-0">
                <div className="flex items-start justify-between">
                  <span className="text-xs font-semibold text-role-accent bg-role-surface px-2.5 py-1 rounded-full">
                    {item.provider?.businessName || "Verified Provider"}
                  </span>
                  {onRemoveFavorite && (
                    <button
                      onClick={() => onRemoveFavorite(item.id)}
                      className="text-red-500 hover:text-[var(--status-error)] text-lg transition-transform hover:scale-110"
                      title="Remove from favorites"
                    >
                      ❤️
                    </button>
                  )}
                </div>

                <h4 className="text-base font-bold text-foreground mt-3">{item.name}</h4>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{item.description}</p>

                {item.provider?.rating !== undefined && (
                  <div className="mt-3">
                    <RatingStars rating={item.provider.rating} />
                  </div>
                )}
                </div>
              </div>

              <div className="m-5 mt-5 pt-4 border-t border-divider flex items-center justify-between">
                <div>
                  <span className="text-lg font-bold text-foreground">${item.price.toFixed(2)}</span>
                  <span className="text-xs text-muted-foreground ml-1">/ {item.duration} mins</span>
                </div>
                <Link
                  href={`/customer/services/${item.id}`}
                  className="px-3.5 py-1.5 bg-[#141416] hover:bg-role-strong text-white font-semibold text-xs rounded-lg transition-colors shadow-sm"
                >
                  Schedule Now
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
