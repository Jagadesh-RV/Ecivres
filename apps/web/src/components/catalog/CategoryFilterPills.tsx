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
        className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
          selectedCategoryId === "all"
            ? "bg-indigo-600 text-white border-indigo-600 shadow-xs shadow-indigo-600/20"
            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900"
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
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
              isSelected
                ? "bg-indigo-600 text-white border-indigo-600 shadow-xs shadow-indigo-600/20"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900"
            }`}
          >
            {cat.name}
          </button>
        );
      })}
    </div>
  );
};
