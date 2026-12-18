"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { UserCheck, Briefcase, Phone, MapPin, Building2, ArrowRight, Sparkles } from "lucide-react";
import { profileSchema, ProfileFormData } from "../../lib/schemas";
import { client } from "../../lib/axios";
import { useAuthStore } from "../../stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EcivreSLogo } from "@/components/brand/EcivreSLogo";

function ProfileSetupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { updateUser, user } = useAuthStore();
  const [error, setError] = useState("");
  const [role, setRole] = useState<"CUSTOMER" | "PROVIDER">(
    (searchParams.get("role")?.toUpperCase() as any) || "CUSTOMER",
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
  });

  const onSubmit = async (data: ProfileFormData) => {
    try {
      setError("");
      const endpoint = role === "CUSTOMER" ? "/users/profiles/customer" : "/users/profiles/provider";
      const payload =
        role === "PROVIDER"
          ? {
              ...data,
              businessName:
                data.businessName?.trim() || `${data.firstName} ${data.lastName}`.trim(),
            }
          : data;
      await client.post(endpoint, payload);

      const meRes = await client.get("/users/me");
      updateUser(meRes.data);
      toast.success(`${role === "PROVIDER" ? "Provider partner" : "Customer"} profile activated!`);

      router.push(role === "PROVIDER" ? "/provider" : "/customer");
    } catch (err: any) {
      if (err.response?.status === 409) {
        try {
          const meRes = await client.get("/users/me");
          updateUser(meRes.data);
          router.push(role === "PROVIDER" ? "/provider" : "/customer");
          return;
        } catch (meErr) {
          console.error("Failed to fetch user after 409", meErr);
        }
      }
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(", ") : msg || "Profile setup failed. Please try again.");
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center p-4 sm:p-8 hero-mesh">
      <div className="w-full max-w-xl rounded-3xl bg-card border border-border shadow-xl shadow-black/5 p-7 sm:p-10 space-y-6">
        <div className="space-y-3 text-center sm:text-left">
          <EcivreSLogo variant="compact" size="sm" subtitle="Discover · Connect · Trade" className="mx-auto sm:mx-0" />
          <div className="block">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-brand-brass bg-secondary border border-border px-3 py-1 rounded-full">
              <Sparkles className="h-3.5 w-3.5" /> Account Onboarding
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Complete Your Workspace Profile
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Choose whether you want to book services or offer services on EcivreS.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {error && (
            <div className="p-3.5 text-xs sm:text-sm font-medium text-[var(--status-error)] bg-[var(--status-error-soft)] rounded-xl border border-[var(--status-error)]/30">
              {error}
            </div>
          )}

          {(!user?.hasCustomerProfile || !user?.hasProviderProfile) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {!user?.hasCustomerProfile && (
                <button
                  type="button"
                  onClick={() => setRole("CUSTOMER")}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    role === "CUSTOMER"
                      ? "border-[#527C7A] bg-[#EAF2F0] dark:bg-[#182727] ring-2 ring-[#527C7A]/25"
                      : "border-border bg-surface hover:border-border-strong"
                  }`}
                >
                  <UserCheck className={`h-5 w-5 mb-2 ${role === "CUSTOMER" ? "text-[#527C7A] dark:text-[#8FBAB4]" : "text-muted-foreground"}`} />
                  <p className="text-sm font-bold text-foreground">Customer Account</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Book instant &amp; scheduled pros</p>
                </button>
              )}
              {!user?.hasProviderProfile && (
                <button
                  type="button"
                  onClick={() => setRole("PROVIDER")}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    role === "PROVIDER"
                      ? "border-[#647D63] bg-[#EDF2E9] dark:bg-[#1B251B] ring-2 ring-[#647D63]/25"
                      : "border-border bg-surface hover:border-border-strong"
                  }`}
                >
                  <Briefcase className={`h-5 w-5 mb-2 ${role === "PROVIDER" ? "text-[#647D63] dark:text-[#A2BD98]" : "text-muted-foreground"}`} />
                  <p className="text-sm font-bold text-foreground">Service Provider</p>
                  <p className="text-xs text-muted-foreground mt-0.5">List services &amp; accept dispatch</p>
                </button>
              )}
            </div>
          )}

          {role === "PROVIDER" && (
            <div className="space-y-1.5">
              <Label htmlFor="businessName" className="text-xs font-semibold text-text-secondary">
                Business / Brand Name
              </Label>
              <div className="relative">
                <Building2 className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="businessName"
                  placeholder="e.g. Swift Packers & Movers"
                  {...register("businessName")}
                  className="h-11 pl-10 rounded-xl"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="firstName" className="text-xs font-semibold text-text-secondary">
                First Name
              </Label>
              <Input
                id="firstName"
                {...register("firstName")}
                className={`h-11 rounded-xl ${errors.firstName ? "border-red-500" : ""}`}
              />
              {errors.firstName && <p className="text-xs text-[var(--status-error)]">{errors.firstName.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName" className="text-xs font-semibold text-text-secondary">
                Last Name
              </Label>
              <Input
                id="lastName"
                {...register("lastName")}
                className={`h-11 rounded-xl ${errors.lastName ? "border-red-500" : ""}`}
              />
              {errors.lastName && <p className="text-xs text-[var(--status-error)]">{errors.lastName.message}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone" className="text-xs font-semibold text-text-secondary">
              Phone Number
            </Label>
            <div className="relative">
              <Phone className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="phone"
                placeholder="+91 98765 43210"
                {...register("phone")}
                className={`h-11 pl-10 rounded-xl ${errors.phone ? "border-red-500" : ""}`}
              />
            </div>
            {errors.phone && <p className="text-xs text-[var(--status-error)]">{errors.phone.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="address" className="text-xs font-semibold text-text-secondary">
              City / Primary Address (Optional)
            </Label>
            <div className="relative">
              <MapPin className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="address"
                placeholder="Street, Area, City"
                {...register("address")}
                className="h-11 pl-10 rounded-xl"
              />
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full h-11 text-sm" disabled={isSubmitting}>
            {isSubmitting ? "Activating Workspace..." : "Complete Profile & Enter"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function ProfileSetupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-140px)] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-role-accent" />
        </div>
      }
    >
      <ProfileSetupForm />
    </Suspense>
  );
}
