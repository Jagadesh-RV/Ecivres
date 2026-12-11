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
    defaultRedirect: string;
  }
> = {
  CUSTOMER: {
    title: "Customer Sign In",
    subtitle: "Access Book Instantly, live responder tracking, and your scheduled bookings.",
    badge: "Customer Marketplace Portal",
    brandHeading: "Book verified services on demand or on your calendar.",
    brandDesc:
      "Customer sessions are stored separately (`auth:customer`), so you can test Customer and Provider portals side-by-side in separate tabs.",
    accentBg: "bg-indigo-500/20 border-indigo-400/30 text-indigo-300",
    btnClass: "bg-indigo-600 hover:bg-indigo-700 text-white",
    defaultRedirect: "/customer",
  },
  PROVIDER: {
    title: "Service Provider Login",
    subtitle: "Manage Instant Dispatch alerts, go online with GPS, and fulfill client jobs.",
    badge: "Provider Partner Console",
    brandHeading: "Receive live nearby requests and grow your service revenue.",
    brandDesc:
      "Provider sessions stay isolated under `auth:provider` so your partner dispatch console stays logged in even when testing Customer in another tab.",
    accentBg: "bg-amber-500/20 border-amber-400/30 text-amber-300",
    btnClass: "bg-slate-900 hover:bg-slate-800 text-white",
    defaultRedirect: "/provider",
  },
  ADMIN: {
    title: "Admin Operations Login",
    subtitle: "Platform governance, provider approval, and live instant dispatch tuning.",
    badge: "Admin Governance Console",
    brandHeading: "Monitor platform health, verification & dispatch rules.",
    brandDesc:
      "Administrative credentials remain isolated under `auth:admin` for clean audit and governance operations.",
    accentBg: "bg-rose-500/20 border-rose-400/30 text-rose-300",
    btnClass: "bg-rose-600 hover:bg-rose-700 text-white",
    defaultRedirect: "/admin",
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

      // Customer portal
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
          : "Invalid credentials or backend offline. Please verify Docker PostgreSQL & API are running.";
      setError(errorMessage);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] grid grid-cols-1 lg:grid-cols-12 hero-mesh">
      {/* Left Studio Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-slate-950 text-white p-12 flex-col justify-between">
        <div className="space-y-6">
          <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${meta.accentBg}`}>
            <ShieldCheck className="h-3.5 w-3.5" /> {meta.badge}
          </div>
          <h2 className="text-4xl font-extrabold tracking-tight leading-tight">
            {meta.brandHeading}
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed">{meta.brandDesc}</p>
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex items-start gap-3">
            <Zap className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">Isolated Role Sessions</p>
              <p className="text-xs text-slate-400">
                Customer (/login/customer) and Provider (/login/provider) sessions run independently — no more tab overwrites.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Portal Auth Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200/90 shadow-xl shadow-slate-200/50 p-7 sm:p-9 space-y-6">
          {/* Role Login Switcher */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 border border-slate-200/80 text-xs font-semibold">
            <Link
              href="/login/customer"
              className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-all ${
                portal === "CUSTOMER"
                  ? "bg-white text-indigo-700 shadow-xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Customer
            </Link>
            <Link
              href="/login/provider"
              className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-all ${
                portal === "PROVIDER"
                  ? "bg-slate-900 text-amber-300 shadow-xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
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
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Link>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{meta.title}</h1>
            <p className="text-sm text-slate-500">{meta.subtitle}</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {error && (
              <div className="p-3.5 text-xs sm:text-sm font-medium text-red-700 bg-red-50 rounded-xl border border-red-200">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold text-slate-700">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  {...register("email")}
                  className={`h-11 pl-10 rounded-xl ${errors.email ? "border-red-500" : ""}`}
                />
              </div>
              {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-semibold text-slate-700">
                  Password
                </Label>
                <Link href="#" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  {...register("password")}
                  className={`h-11 pl-10 pr-10 rounded-xl ${errors.password ? "border-red-500" : ""}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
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

            <p className="text-xs sm:text-sm text-center text-slate-500 pt-2">
              Need an account?{" "}
              <Link href={`/register?role=${portal}`} className="text-indigo-600 hover:underline font-bold">
                Register here
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
