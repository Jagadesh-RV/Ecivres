"use client";

import React from "react";

export interface CategoryOption {
  id: string;
  name: string;
}

interface CategoryFilterPillsProps {
  categories: CategoryOption[];
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
}

export const CategoryFilterPills: React.FC<CategoryFilterPillsProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
}) => {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
      <button
        onClick={() => onSelectCategory("all")}
        className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
          selectedCategoryId === "all"
            ? "bg-role-accent text-role-on-accent border-role-accent shadow-xs"
            : "bg-card text-muted-foreground border-border hover:border-[#141416]/30 hover:text-foreground"
        }`}
      >
        All Categories
      </button>
      {categories.map((cat) => {
        const isSelected = selectedCategoryId === cat.id;
        return (
          <button
            key={cat.id}
            onClick={() => onSelectCategory(cat.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
              isSelected
                ? "bg-role-accent text-role-on-accent border-role-accent shadow-xs"
                : "bg-card text-muted-foreground border-border hover:border-[#141416]/30 hover:text-foreground"
            }`}
          >
            {cat.name}
          </button>
        );
      })}
    </div>
  );
};
