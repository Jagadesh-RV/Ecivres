"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Zap, ShieldCheck, Clock, ArrowRight } from "lucide-react";
import { client } from "../../../lib/axios";
import { RatingStars } from "../../../components/ui/RatingStars";
import { FavoriteButton } from "../../../components/ui/FavoriteButton";
import { ServiceFilterBar } from "../../../components/services/ServiceFilterBar";
import { CategoryFilterPills } from "../../../components/catalog/CategoryFilterPills";
import { PageHeader } from "../../../components/ui/page-header";
import { EmptyState } from "../../../components/ui/EmptyState";
import { Button } from "../../../components/ui/button";

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  price: number;
  duration: number;
  category?: {
    name: string;
  };
  provider?: {
    businessName: string;
    isVerified?: boolean;
  };
}

export default function CustomerServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [search, setSearch] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [isLoading, setIsLoading] = useState(true);

  const fetchCategories = async () => {
    try {
      const res = await client.get("/categories");
      setCategories(res.data || []);
    } catch (err) {
      console.error("Failed to load categories", err);
    }
  };

  const fetchServices = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (search) params.search = search;
      if (selectedCategoryId !== "all") params.categoryId = selectedCategoryId;
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;
      if (sortBy) params.sortBy = sortBy;

      const res = await client.get("/services", { params });
      setServices(res.data || []);
    } catch (err) {
      toast.error("Could not load marketplace services. Check database connectivity.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchServices();
  }, [search, selectedCategoryId, minPrice, maxPrice, sortBy]);

  const handleReset = () => {
    setSearch("");
    setSelectedCategoryId("all");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("newest");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Scheduled & Instant Catalog"
        title="Services Marketplace"
        description="Explore verified professionals across all 17+ categories or switch to live instant dispatch."
        action={
          <Link href="/customer/instant-booking">
            <Button variant="accent" size="sm" className="rounded-full">
              <Zap className="h-3.5 w-3.5" />
              Book Instantly Instead
            </Button>
          </Link>
        }
      />

      <CategoryFilterPills
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
      />

      <ServiceFilterBar
        search={search}
        onSearchChange={setSearch}
        minPrice={minPrice}
        onMinPriceChange={setMinPrice}
        maxPrice={maxPrice}
        onMaxPriceChange={setMaxPrice}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        onResetFilters={handleReset}
      />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-card rounded-2xl border border-border p-6 space-y-4">
              <div className="h-5 bg-divider rounded-full w-1/2" />
              <div className="h-6 bg-divider rounded-lg w-3/4" />
              <div className="h-12 bg-secondary rounded-xl w-full" />
              <div className="h-9 bg-divider rounded-xl w-full" />
            </div>
          ))}
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          title="No services match your filters"
          description="Try resetting your price range or category selection, or launch instant dispatch to match nearby verified specialists."
          actionLabel="Reset All Filters"
          onAction={handleReset}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((item) => (
            <div
              key={item.id}
              className="group bg-card rounded-2xl border border-border p-5 shadow-2xs hover:shadow-lg hover:border-role-accent transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-foreground bg-secondary border border-border px-2.5 py-1 rounded-full truncate">
                    {item.provider?.isVerified && (
                      <ShieldCheck className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                    )}
                    <span className="truncate">{item.provider?.businessName || "Verified Provider"}</span>
                  </span>
                  <FavoriteButton
                    serviceId={item.id}
                    onToggle={(isFav) =>
                      toast.success(
                        isFav
                          ? `Saved "${item.name}" to Favorites`
                          : `Removed "${item.name}" from Favorites`,
                      )
                    }
                  />
                </div>

                {item.category?.name && (
                  <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground mt-3">
                    {item.category.name}
                  </p>
                )}

                <h3 className="text-base font-extrabold text-foreground mt-1 group-hover:text-role-accent transition-colors">
                  {item.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>

                <div className="mt-3.5 flex items-center justify-between">
                  <RatingStars rating={4.8} />
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-role-deep bg-role-surface border border-role-accent/25 px-2.5 py-0.5 rounded-full">
                    <Zap className="h-3 w-3" /> Instant Eligible
                  </span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-divider flex items-center justify-between">
                <div>
                  <span className="text-xl font-extrabold text-foreground tabular-nums">
                    ${item.price.toFixed(2)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground ml-1.5">
                    <Clock className="h-3 w-3" /> {item.duration}m
                  </span>
                </div>
                <Link href={`/customer/services/${item.id}`}>
                  <Button size="sm" className="rounded-full">
                    Schedule <ArrowRight className="h-3.5 w-3.5" />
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
