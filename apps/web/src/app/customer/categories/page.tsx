"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Tags, ArrowRight, Zap } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../../lib/axios";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";
import { EmptyState } from "../../../components/ui/EmptyState";
import { Button } from "../../../components/ui/button";

export interface CategoryItem {
  id: string;
  name: string;
  description?: string;
  _count?: {
    services: number;
  };
}

export default function CustomerCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    client
      .get("/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => toast.error("Failed to load service categories."))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return <PageSkeleton rows={3} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Service Verticals"
        title="Browse Service Categories"
        description="Every category supports both instant on-demand matching and scheduled appointments."
        action={
          <Link href="/customer/instant-booking">
            <Button size="sm">
              <Zap className="h-3.5 w-3.5 text-amber-300" />
              Book Instantly
            </Button>
          </Link>
        }
      />

      {categories.length === 0 ? (
        <EmptyState
          title="No categories available yet"
          description="Service categories will appear here as soon as providers or administrators publish them."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="group bg-card rounded-2xl border border-border p-6 shadow-xs hover:shadow-lg hover:border-role-accent/25 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-xl bg-role-surface border border-role-accent/25 text-role-accent flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Tags className="h-5 w-5" />
                </div>
                <h3 className="text-base font-extrabold text-foreground group-hover:text-role-deep transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-1.5 line-clamp-3 leading-relaxed">
                  {cat.description || "Top-rated verified professionals available in this category."}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-divider flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                  {cat._count?.services || 0} Services Listed
                </span>
                <Link href={`/customer/services?categoryId=${cat.id}`}>
                  <Button size="xs">
                    Explore <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
