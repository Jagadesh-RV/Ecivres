"use client";

import React from "react";
import { Search, RotateCcw, SlidersHorizontal } from "lucide-react";

interface ServiceFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  minPrice: string;
  onMinPriceChange: (val: string) => void;
  maxPrice: string;
  onMaxPriceChange: (val: string) => void;
  sortBy: string;
  onSortByChange: (val: string) => void;
  onResetFilters: () => void;
}

export const ServiceFilterBar: React.FC<ServiceFilterBarProps> = ({
  search,
  onSearchChange,
  minPrice,
  onMinPriceChange,
  maxPrice,
  onMaxPriceChange,
  sortBy,
  onSortByChange,
  onResetFilters,
}) => {
  return (
    <div className="bg-card rounded-2xl border border-border p-4 shadow-2xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="relative flex-1 w-full">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search verified electricians, movers, cleaning, plumbing..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-10 pl-10 pr-4 text-xs sm:text-sm bg-secondary border border-border rounded-xl focus:bg-card focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25 focus:border-[#E14D2A] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-1.5 bg-secondary px-3 py-1.5 rounded-xl border border-border">
            <span className="text-[11px] font-semibold text-muted-foreground shrink-0">Price $</span>
            <input
              type="number"
              placeholder="Min"
              value={minPrice}
              onChange={(e) => onMinPriceChange(e.target.value)}
              className="w-16 px-2 py-1 text-xs bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25 tabular-nums"
              min={0}
            />
            <span className="text-xs text-[#A19E95]">–</span>
            <input
              type="number"
              placeholder="Max"
              value={maxPrice}
              onChange={(e) => onMaxPriceChange(e.target.value)}
              className="w-16 px-2 py-1 text-xs bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25 tabular-nums"
              min={0}
            />
          </div>

          <div className="flex items-center gap-1.5 bg-secondary px-3 py-1.5 rounded-xl border border-border">
            <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value)}
              className="text-xs font-semibold text-foreground bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating_desc">Top Rated</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground bg-card border border-border hover:bg-secondary rounded-xl transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};
