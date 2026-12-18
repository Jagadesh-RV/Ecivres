"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, Sparkles, DollarSign, Clock, Tag } from "lucide-react";
import {
  serviceSchema,
  OTHER_CATEGORY_VALUE,
  normalizeCategoryList,
  buildServicePayload,
} from "@/lib/schemas";
import { client } from "@/lib/axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";

export default function CreateServicePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      categoryId: "",
      customCategoryName: "",
    },
  });

  const selectedCategoryId = watch("categoryId");

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await client.get("/categories");
      return normalizeCategoryList(data);
    },
  });

  const onSubmit = async (data: any) => {
    try {
      setError("");
      await client.post("/services", buildServicePayload(data));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["categories"] }),
        queryClient.invalidateQueries({ queryKey: ["services"] }),
      ]);
      toast.success("New service published & instant-booking enabled!");
      router.push("/provider/services");
    } catch (err: any) {
      if (err.response?.status === 403) {
        setError("Provider profile required. Please activate your Provider profile first.");
      } else {
        const msg = err.response?.data?.message;
        setError(Array.isArray(msg) ? msg.join(", ") : msg || "Failed to create service.");
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link href="/provider/services" className="inline-block">
        <Button variant="ghost" size="sm" className="-ml-2">
          <ArrowLeft className="h-4 w-4" /> Back to Services
        </Button>
      </Link>

      <PageHeader
        variant="dark"
        badge="New Service Listing"
        title="Publish a Service"
        description="Every listing supports both scheduled bookings and instant on-demand dispatch by default."
      />

      <div className="rounded-3xl bg-card border border-border shadow-xs p-6 sm:p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {error && (
            <div className="p-3.5 text-xs sm:text-sm font-medium text-[var(--status-error)] bg-[var(--status-error-soft)] rounded-xl border border-[var(--status-error)]/30">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs font-semibold text-text-secondary">
              Service Title
            </Label>
            <Input
              id="name"
              {...register("name")}
              className={`h-11 rounded-xl ${errors.name ? "border-red-500" : ""}`}
              placeholder="e.g., Full Home Deep Cleaning & Sanitization"
            />
            {errors.name && <p className="text-xs text-[var(--status-error)]">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-xs font-semibold text-text-secondary">
              Detailed Description
            </Label>
            <textarea
              id="description"
              {...register("description")}
              className={`flex min-h-[120px] w-full rounded-xl border border-border-strong bg-secondary px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/25 focus:border-role-accent ${errors.description ? "border-red-500" : ""}`}
              placeholder="Explain tools, materials included, warranty, and service scope..."
            />
            {errors.description && <p className="text-xs text-[var(--status-error)]">{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="price" className="text-xs font-semibold text-text-secondary">
                Base Price ($)
              </Label>
              <div className="relative">
                <DollarSign className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  id="price"
                  type="number"
                  {...register("price")}
                  className={`h-11 pl-10 rounded-xl tabular-nums ${errors.price ? "border-red-500" : ""}`}
                  placeholder="49.00"
                />
              </div>
              {errors.price && <p className="text-xs text-[var(--status-error)]">{errors.price.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="duration" className="text-xs font-semibold text-text-secondary">
                Estimated Duration (mins)
              </Label>
              <div className="relative">
                <Clock className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  id="duration"
                  type="number"
                  {...register("duration")}
                  className={`h-11 pl-10 rounded-xl tabular-nums ${errors.duration ? "border-red-500" : ""}`}
                  placeholder="60"
                />
              </div>
              {errors.duration && <p className="text-xs text-[var(--status-error)]">{errors.duration.message}</p>}
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="categoryId" className="text-xs font-semibold text-text-secondary">
                Service Category
              </Label>
              <div className="relative">
                <Tag className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="categoryId"
                  {...register("categoryId")}
                  className={`flex h-11 w-full rounded-xl border border-border-strong bg-secondary pl-10 pr-3.5 text-sm font-medium text-foreground focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/25 focus:border-role-accent ${errors.categoryId ? "border-red-500" : ""}`}
                >
                  <option value="">Select a category...</option>
                  {categories?.map((cat: any) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                  <option value={OTHER_CATEGORY_VALUE}>+ Others (Create new global category)</option>
                </select>
              </div>
              {errors.categoryId && (
                <p className="text-xs text-[var(--status-error)]">{errors.categoryId.message as string}</p>
              )}
            </div>

            {selectedCategoryId === OTHER_CATEGORY_VALUE && (
              <div className="rounded-2xl bg-role-surface border border-role-accent/25 p-4 space-y-2">
                <Label htmlFor="customCategoryName" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-role-accent" />
                  New Global Category Name
                </Label>
                <Input
                  id="customCategoryName"
                  {...register("customCategoryName")}
                  className={`h-11 bg-card rounded-xl ${errors.customCategoryName ? "border-red-500" : ""}`}
                  placeholder="e.g., Solar Panel Maintenance"
                />
                <p className="text-[11px] text-role-deep">
                  Creating this category adds it automatically for all customers, instant dispatch, and other service providers.
                </p>
                {errors.customCategoryName && (
                  <p className="text-xs text-[var(--status-error)]">{errors.customCategoryName.message as string}</p>
                )}
              </div>
            )}
          </div>

          <Button type="submit" variant="accent" size="lg" className="w-full h-11 text-sm" disabled={isSubmitting}>
            {isSubmitting ? "Publishing Service..." : "Publish Service Listing"}
          </Button>
        </form>
      </div>
    </div>
  );
}
