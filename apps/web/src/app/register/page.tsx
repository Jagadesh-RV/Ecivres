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
import { EcivreSLogo } from "@/components/brand/EcivreSLogo";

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
      <div className="hidden lg:flex lg:col-span-5 ink-panel p-12 flex-col justify-between border-r border-[#2B3435]">
        <div className="space-y-6">
          <EcivreSLogo variant="full" tone="dark" size="lg" />
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-bold text-[#C7A77B]">
            <Sparkles className="h-3.5 w-3.5" /> Join EcivreS Marketplace
          </div>
          <h2 className="text-4xl font-extrabold tracking-[-0.03em] leading-tight text-[#F1F0EA]">
            Create your account in under 60 seconds.
          </h2>
          <p className="text-[#C7C9C4] text-sm leading-relaxed">
            Book verified home &amp; business pros on demand or onboard your service brand onto live wave dispatch.
          </p>
        </div>

        <div className="space-y-3 text-sm text-[#EAE4D9]">
          {[
            "1 → 40 km real-time instant matching or scheduled slots",
            "Create Customer or Provider profiles with custom categories",
            "Post-service Cash & Stripe checkout built in",
          ].map((item) => (
            <div key={item} className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#8FBAB4] shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl bg-card border border-border shadow-xl shadow-black/5 p-7 sm:p-9 space-y-6">
          <div className="flex justify-center lg:hidden">
            <EcivreSLogo variant="compact" size="sm" subtitle="Discover · Connect · Trade" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Create your account</h1>
            <p className="text-sm text-muted-foreground">Enter your details below to begin onboarding.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {error && (
              <div className="p-3.5 text-xs sm:text-sm font-medium text-[var(--status-error)] bg-[var(--status-error-soft)] rounded-xl border border-[var(--status-error)]/30">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs font-bold text-foreground">
                Full Name
              </Label>
              <div className="relative">
                <User className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="name"
                  type="text"
                  placeholder="Alex Morgan"
                  {...register("name")}
                  className={`h-11 pl-10 rounded-xl ${errors.name ? "border-[var(--status-error)]" : ""}`}
                />
              </div>
              {errors.name && <p className="text-xs text-[var(--status-error)]">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-bold text-foreground">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  {...register("email")}
                  className={`h-11 pl-10 rounded-xl ${errors.email ? "border-[var(--status-error)]" : ""}`}
                />
              </div>
              {errors.email && <p className="text-xs text-[var(--status-error)]">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-bold text-foreground">
                Password
              </Label>
              <div className="relative">
                <Lock className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  {...register("password")}
                  className={`h-11 pl-10 pr-10 rounded-xl ${errors.password ? "border-[var(--status-error)]" : ""}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-[var(--status-error)]">{errors.password.message}</p>}
            </div>

            <Button type="submit" variant="brand" size="lg" className="w-full h-11 text-sm mt-2" disabled={isSubmitting}>
              {isSubmitting ? "Creating account..." : "Create Account & Continue"}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <p className="text-xs sm:text-sm text-center text-muted-foreground pt-2">
              Already have an account?{" "}
              <Link href="/login/customer" className="text-brand-brass hover:underline font-bold">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
