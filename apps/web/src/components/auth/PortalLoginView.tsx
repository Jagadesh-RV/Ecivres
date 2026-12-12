"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Zap,
  UserCheck,
  Briefcase,
} from "lucide-react";
import { loginSchema, LoginFormData } from "../../lib/schemas";
import { client } from "../../lib/axios";
import { PortalScope } from "../../lib/auth-storage";
import { useAuthStore } from "../../stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PortalLoginViewProps {
  portal: PortalScope;
}

const PORTAL_META: Record<
  PortalScope,
  {
    title: string;
    subtitle: string;
    badge: string;
    brandHeading: string;
    brandDesc: string;
    accentBg: string;
    btnClass: string;
  }
> = {
  CUSTOMER: {
    title: "Customer Sign In",
    subtitle: "Access Book Instantly, live specialist tracking, and scheduled bookings.",
    badge: "Customer Marketplace Portal",
    brandHeading: "Book verified services on demand or right on your calendar.",
    brandDesc:
      "Customer sessions stay isolated under auth:customer so you can keep Customer and Provider open side-by-side in one browser.",
    accentBg: "bg-[#E14D2A]/15 border-[#E14D2A]/30 text-[#FF8A6B]",
    btnClass: "bg-[#E14D2A] hover:bg-[#C93F1E] text-white",
  },
  PROVIDER: {
    title: "Service Provider Login",
    subtitle: "Broadcast GPS coordinates, claim urgent dispatch waves, and manage bookings.",
    badge: "Provider Partner Console",
    brandHeading: "Receive nearby instant dispatch offers and grow partner payouts.",
    brandDesc:
      "Provider sessions stay isolated under auth:provider so partner dispatch stays active independently of customer tabs.",
    accentBg: "bg-amber-500/15 border-amber-400/30 text-amber-300",
    btnClass: "bg-[#141416] hover:bg-[#27282D] text-[#FAF8F4]",
  },
  ADMIN: {
    title: "Admin Operations Login",
    subtitle: "Platform governance, partner approval, and dispatch policy telemetry.",
    badge: "Governance Command Console",
    brandHeading: "Monitor platform health, verification & dispatch rules.",
    brandDesc: "Administrative credentials run isolated under auth:admin for governance operations.",
    accentBg: "bg-rose-500/15 border-rose-400/30 text-rose-300",
    btnClass: "bg-rose-600 hover:bg-rose-700 text-white",
  },
};

export function PortalLoginView({ portal }: PortalLoginViewProps) {
  const router = useRouter();
  const { login } = useAuthStore();
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const meta = PORTAL_META[portal];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      setError("");
      const response = await client.post("/auth/login", data);
      const { access_token, refresh_token, user } = response.data;

      await login(user, access_token, refresh_token, portal);

      const roles: string[] = Array.isArray(user?.roles)
        ? user.roles
        : user?.role
          ? [user.role]
          : [];

      if (portal === "ADMIN") {
        if (!roles.includes("ADMIN") && user.role !== "ADMIN") {
          setError("This account does not have Administrator permissions.");
          return;
        }
        router.push("/admin");
        return;
      }

      if (portal === "PROVIDER") {
        if (!user.hasProviderProfile && !roles.includes("PROVIDER") && user.role !== "PROVIDER") {
          router.push("/profile-setup?role=PROVIDER");
          return;
        }
        router.push("/provider");
        return;
      }

      if (!user.hasCustomerProfile && !roles.includes("CUSTOMER") && user.role === "PROVIDER") {
        router.push("/provider");
        return;
      }
      const isProfileComplete =
        user.hasCustomerProfile || user.hasProviderProfile || user.role === "ADMIN";
      router.push(isProfileComplete ? "/customer" : "/profile-setup?role=CUSTOMER");
    } catch (err: any) {
      const msg = err.response?.data?.message;
      const errorMessage = Array.isArray(msg)
        ? msg.join(", ")
        : typeof msg === "string"
          ? msg
          : "Invalid credentials or backend offline. Verify Docker PostgreSQL & API.";
      setError(errorMessage);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] grid grid-cols-1 lg:grid-cols-12 hero-mesh">
      <div className="hidden lg:flex lg:col-span-5 obsidian-panel text-[#FAF8F4] p-12 flex-col justify-between border-r border-[#26282E]">
        <div className="space-y-6">
          <div className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-bold ${meta.accentBg}`}>
            <ShieldCheck className="h-3.5 w-3.5" /> {meta.badge}
          </div>
          <h2 className="text-4xl font-extrabold tracking-[-0.03em] leading-tight">
            {meta.brandHeading}
          </h2>
          <p className="text-[#A19E95] text-sm leading-relaxed">{meta.brandDesc}</p>
        </div>

        <div className="rounded-2xl bg-[#191B20] border border-[#282A31] p-5 flex items-start gap-3">
          <Zap className="h-5 w-5 text-[#FF8A6B] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold">Multi-Tab Role Isolation</p>
            <p className="text-xs text-[#A19E95] mt-0.5">
              Customer (/login/customer) and Provider (/login/provider) sessions stay completely separate.
            </p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl bg-white border border-[#E5DFD3] shadow-xl shadow-black/5 p-7 sm:p-9 space-y-6">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#F4EFE6] border border-[#E5DFD3] text-xs font-semibold">
            <Link
              href="/login/customer"
              className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-all ${
                portal === "CUSTOMER"
                  ? "bg-[#E14D2A] text-white shadow-xs font-bold"
                  : "text-[#66635B] hover:text-[#141416]"
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Customer
            </Link>
            <Link
              href="/login/provider"
              className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-all ${
                portal === "PROVIDER"
                  ? "bg-[#141416] text-amber-300 shadow-xs font-bold"
                  : "text-[#66635B] hover:text-[#141416]"
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Provider
            </Link>
            <Link
              href="/login/admin"
              className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-all ${
                portal === "ADMIN"
                  ? "bg-rose-600 text-white shadow-xs font-bold"
                  : "text-[#66635B] hover:text-[#141416]"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Link>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#141416]">{meta.title}</h1>
            <p className="text-sm text-[#66635B]">{meta.subtitle}</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {error && (
              <div className="p-3.5 text-xs sm:text-sm font-medium text-red-700 bg-red-50 rounded-xl border border-red-200">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-bold text-[#141416]">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#66635B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  {...register("email")}
                  className={`h-11 pl-10 rounded-xl border-[#DDD6C8] ${errors.email ? "border-red-500" : ""}`}
                />
              </div>
              {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-bold text-[#141416]">
                  Password
                </Label>
                <Link href="#" className="text-xs font-bold text-[#E14D2A] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#66635B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  {...register("password")}
                  className={`h-11 pl-10 pr-10 rounded-xl border-[#DDD6C8] ${errors.password ? "border-red-500" : ""}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#66635B] hover:text-[#141416] cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-600">{errors.password.message}</p>}
            </div>

            <Button type="submit" size="lg" className={`w-full h-11 text-sm ${meta.btnClass}`} disabled={isSubmitting}>
              {isSubmitting ? "Signing in..." : `Sign in as ${portal.charAt(0) + portal.slice(1).toLowerCase()}`}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <p className="text-xs sm:text-sm text-center text-[#66635B] pt-2">
              Need an account?{" "}
              <Link href={`/register?role=${portal}`} className="text-[#E14D2A] hover:underline font-bold">
                Register here
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
