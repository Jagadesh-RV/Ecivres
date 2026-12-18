"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { serviceSchema, OTHER_CATEGORY_VALUE, normalizeCategoryList, buildServicePayload } from "@/lib/schemas";
import { client } from "@/lib/axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";

export default function EditServicePage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const id = params.id as string;
  const [error, setError] = useState("");

  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(serviceSchema),
  });

  const selectedCategoryId = watch("categoryId");

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await client.get("/categories");
      return normalizeCategoryList(data);
    },
  });

  const { data: service, isLoading } = useQuery({
    queryKey: ["service", id],
    queryFn: async () => {
      const { data } = await client.get(`/services/${id}`);
      return data;
    },
  });

  useEffect(() => {
    if (service) {
      reset({
        name: service.name,
        description: service.description,
        price: service.price,
        duration: service.duration,
        categoryId: service.categoryId,
        customCategoryName: "",
      });
    }
  }, [service, reset]);

  const onSubmit = async (data: any) => {
    try {
      setError("");
      await client.patch(`/services/${id}`, buildServicePayload(data));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["categories"] }),
        queryClient.invalidateQueries({ queryKey: ["services"] }),
      ]);
      router.push("/provider/services");
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(", ") : (msg || "Failed to update service."));
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link href="/provider/services">
        <Button variant="ghost" className="-ml-4 mb-2">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Services
        </Button>
      </Link>
      
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Edit Service</CardTitle>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-6">
            {error && (
              <div className="p-3 text-sm text-red-500 bg-[var(--status-error-soft)] rounded-md border border-[var(--status-error)]/30">
                {error}
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="name">Service Name</Label>
              <Input
                id="name"
                {...register("name")}
                className={errors.name ? "border-red-500" : ""}
                placeholder="e.g. Deep Home Cleaning"
              />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                {...register("description")}
                className={`flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${errors.description ? "border-red-500" : ""}`}
                placeholder="Describe your service in detail..."
              />
              {errors.description && <p className="text-sm text-red-500">{errors.description.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Price ($)</Label>
                <Input
                  id="price"
                  type="number"
                  {...register("price")}
                  className={errors.price ? "border-red-500" : ""}
                  placeholder="0.00"
                />
                {errors.price && <p className="text-sm text-red-500">{errors.price.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (mins)</Label>
                <Input
                  id="duration"
                  type="number"
                  {...register("duration")}
                  className={errors.duration ? "border-red-500" : ""}
                  placeholder="60"
                />
                {errors.duration && <p className="text-sm text-red-500">{errors.duration.message}</p>}
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="categoryId">Category</Label>
                <select
                  id="categoryId"
                  {...register("categoryId")}
                  className={`flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${errors.categoryId ? "border-red-500" : ""}`}
                >
                  <option value="">Select a category</option>
                  {categories?.map((cat: any) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                  <option value={OTHER_CATEGORY_VALUE}>Others (Create new category)</option>
                </select>
                {errors.categoryId && <p className="text-sm text-red-500">{errors.categoryId.message as string}</p>}
              </div>

              {selectedCategoryId === OTHER_CATEGORY_VALUE && (
                <div className="space-y-2">
                  <Label htmlFor="customCategoryName">New Category Name</Label>
                  <Input
                    id="customCategoryName"
                    {...register("customCategoryName")}
                    className={errors.customCategoryName ? "border-red-500" : ""}
                    placeholder="e.g. Solar Panel Maintenance"
                  />
                  <p className="text-xs text-muted-foreground">
                    This category will be added globally for all providers and customers.
                  </p>
                  {errors.customCategoryName && (
                    <p className="text-sm text-red-500">{errors.customCategoryName.message as string}</p>
                  )}
                </div>
              )}
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
