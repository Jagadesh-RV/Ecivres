"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, Zap, Sparkles } from "lucide-react";
import { loginSchema, LoginFormData } from "../../lib/schemas";
import { client } from "../../lib/axios";
import { useAuthStore } from "../../stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuthStore();
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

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

      await login(user, access_token, refresh_token);

      const isProfileComplete = user.hasCustomerProfile || user.hasProviderProfile || user.role === "ADMIN";
      if (!isProfileComplete) {
        router.push("/profile-setup");
      } else if (user.role === "ADMIN") {
        router.push("/admin");
      } else if (user.role === "PROVIDER") {
        router.push("/provider");
      } else {
        router.push("/customer");
      }
    } catch (err: any) {
      const msg = err.response?.data?.message;
      const errorMessage = Array.isArray(msg)
        ? msg.join(", ")
        : typeof msg === "string"
          ? msg
          : "Invalid credentials. Please try again.";
      setError(errorMessage);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] grid grid-cols-1 lg:grid-cols-12 hero-mesh">
      {/* Left Studio Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-slate-950 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 text-xs font-semibold text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" /> EcivreS Workspace
          </div>
          <h2 className="text-4xl font-extrabold tracking-tight leading-tight">
            One platform for Customers, Verified Partners & Dispatch Operations.
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            Sign in to access your role-dedicated workspace — book services instantaneously on the live map, manage incoming provider offers, or monitor platform governance.
          </p>
        </div>

        <div className="space-y-4 relative z-10">
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex items-start gap-3">
            <Zap className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">Real-Time Instant Dispatch</p>
              <p className="text-xs text-slate-400">1 → 40 km automatic matching with live arrival tracking.</p>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">Role-Based Access & Multi-Session Tip</p>
              <p className="text-xs text-slate-400">Testing Customer + Provider simultaneously? Open Provider in a separate browser profile or InPrivate window.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200/90 shadow-xl shadow-slate-200/50 p-7 sm:p-9 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Welcome back</h1>
            <p className="text-sm text-slate-500">Sign in with your EcivreS email and password.</p>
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

            <Button type="submit" size="lg" className="w-full h-11 text-sm" disabled={isSubmitting}>
              {isSubmitting ? "Signing in..." : "Sign in to Workspace"}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <p className="text-xs sm:text-sm text-center text-slate-500 pt-2">
              New to EcivreS?{" "}
              <Link href="/register" className="text-indigo-600 hover:underline font-bold">
                Create an account
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
