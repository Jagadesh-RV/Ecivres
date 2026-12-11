"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { User, Mail, Lock, Eye, EyeOff, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { registerSchema, RegisterFormData } from "../../lib/schemas";
import { client } from "../../lib/axios";
import { useAuthStore } from "../../stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuthStore();
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setError("");
      await client.post("/auth/register", data);

      const response = await client.post("/auth/login", {
        email: data.email,
        password: data.password,
      });

      const { access_token, refresh_token, user } = response.data;
      await login(user, access_token, refresh_token);

      router.push("/profile-setup");
    } catch (err: any) {
      const msg = err.response?.data?.message;
      const errorMessage = Array.isArray(msg)
        ? msg.join(", ")
        : typeof msg === "string"
          ? msg
          : "Registration failed. Please try again.";
      setError(errorMessage);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] grid grid-cols-1 lg:grid-cols-12 hero-mesh">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex lg:col-span-5 bg-slate-950 text-white p-12 flex-col justify-between">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" /> Join EcivreS Marketplace
          </div>
          <h2 className="text-4xl font-extrabold tracking-tight leading-tight">
            Create your account in under 60 seconds.
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            Whether you need urgent home repairs right now or want to grow your service business with real-time dispatch requests, setup starts here.
          </p>
        </div>

        <div className="space-y-3 text-sm text-slate-300">
          {[
            "Instant on-demand matching or scheduled calendar booking",
            "Create Customer or Provider profiles with custom categories",
            "Post-service Cash & Online Stripe settlement built in",
          ].map((item) => (
            <div key={item} className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200/90 shadow-xl shadow-slate-200/50 p-7 sm:p-9 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Create your account</h1>
            <p className="text-sm text-slate-500">Enter your details below to begin onboarding.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {error && (
              <div className="p-3.5 text-xs sm:text-sm font-medium text-red-700 bg-red-50 rounded-xl border border-red-200">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs font-semibold text-slate-700">
                Full Name
              </Label>
              <div className="relative">
                <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="name"
                  type="text"
                  placeholder="Alex Morgan"
                  {...register("name")}
                  className={`h-11 pl-10 rounded-xl ${errors.name ? "border-red-500" : ""}`}
                />
              </div>
              {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
            </div>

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
              <Label htmlFor="password" className="text-xs font-semibold text-slate-700">
                Password
              </Label>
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

            <Button type="submit" size="lg" className="w-full h-11 text-sm mt-2" disabled={isSubmitting}>
              {isSubmitting ? "Creating account..." : "Create Account & Continue"}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <p className="text-xs sm:text-sm text-center text-slate-500 pt-2">
              Already have an account?{" "}
              <Link href="/login" className="text-indigo-600 hover:underline font-bold">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
