"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "../../stores/auth-store";
import { ProviderSidebar } from "../../components/provider/ProviderSidebar";
import { ProviderHeader } from "../../components/provider/ProviderHeader";
import { Button } from "@/components/ui/button";

export default function ProviderLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.push("/login/provider");
      }
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-role-accent"></div>
      </div>
    );
  }

  const hasProviderAccess =
    Boolean(user?.hasProviderProfile) ||
    Boolean(user?.roles?.includes("PROVIDER")) ||
    user?.role === "PROVIDER";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <ProviderHeader onToggleMobileMenu={() => setMobileOpen(!mobileOpen)} />
      <div className="flex flex-1 relative">
        <ProviderSidebar
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
        <main className="flex-1 p-4 sm:p-6 max-w-7xl mx-auto w-full min-w-0 overflow-x-hidden">
          {isAuthenticated && user && !hasProviderAccess ? (
            <div className="max-w-lg mx-auto mt-10 bg-card border border-[var(--status-warning)]/35 rounded-2xl p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-foreground">Provider Profile Required</h2>
              <p className="text-sm text-text-secondary">
                Your current account (<span className="font-medium text-foreground">{user.email}</span>) does not
                have an active Provider profile yet. Complete Provider onboarding to publish and
                manage services.
              </p>
              <Link href="/profile-setup?role=PROVIDER" className="inline-block">
                <Button>Activate Provider Profile</Button>
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
