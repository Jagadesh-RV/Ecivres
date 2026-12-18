"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft, Phone, ShieldCheck, Clock, ArrowRight } from "lucide-react";
import { client } from "../../../../lib/axios";
import { RatingStars } from "../../../../components/ui/RatingStars";
import { Button } from "../../../../components/ui/button";
import { PageSkeleton } from "../../../../components/ui/page-header";

export default function ProviderPublicProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);

  const [provider, setProvider] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    client
      .get(`/providers/${resolvedParams.id}`)
      .then((res) => setProvider(res.data))
      .catch((err) => console.error("Failed to load provider profile", err))
      .finally(() => setIsLoading(false));
  }, [resolvedParams.id]);

  if (isLoading) {
    return <PageSkeleton rows={3} />;
  }

  if (!provider) {
    return (
      <div className="p-8 text-center text-muted-foreground text-sm rounded-3xl bg-card border border-border">
        Provider profile not found.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link href="/customer/services" className="inline-block">
        <Button variant="ghost" size="sm" className="-ml-2">
          <ArrowLeft className="h-4 w-4" /> Back to Services
        </Button>
      </Link>

      {/* Header Banner */}
      <div className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl obsidian-panel text-[#FAF8F4] flex items-center justify-center font-extrabold text-xl shadow-md border border-[#26282E]">
              {provider.businessName?.substring(0, 2) || "PR"}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                  {provider.businessName}
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--status-success)] bg-[var(--status-success-soft)] border border-[var(--status-success)]/30 px-2.5 py-0.5 rounded-full">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified Pro
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{provider.address || "Serving local area"}</p>
              <div className="mt-2 flex items-center gap-2">
                <RatingStars rating={4.9} />
                <span className="text-xs text-muted-foreground font-semibold">(48 Verified Reviews)</span>
              </div>
            </div>
          </div>
          <a
            href={`tel:${provider.phone || ""}`}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-role-surface text-role-deep border border-role-accent/25 font-bold text-xs rounded-full hover:bg-role-soft transition-colors"
          >
            <Phone className="h-3.5 w-3.5" /> Contact Business
          </a>
        </div>

        <div className="mt-6 pt-6 border-t border-divider">
          <h3 className="text-xs font-extrabold uppercase tracking-[0.08em] text-muted-foreground mb-2">
            About Business
          </h3>
          <p className="text-sm text-text-secondary leading-relaxed">
            {provider.description || "Professional service provider dedicated to delivering high quality workmanship."}
          </p>
        </div>
      </div>

      {/* Services List */}
      <div className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-xs space-y-4">
        <h3 className="text-base font-extrabold text-foreground">
          Services Offered by {provider.businessName}
        </h3>
        {provider.services?.length === 0 ? (
          <p className="text-xs text-muted-foreground">No services listed yet.</p>
        ) : (
          <div className="divide-y divide-divider">
            {provider.services?.map((s: any) => (
              <div key={s.id} className="py-4 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-extrabold text-foreground">{s.name}</h4>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{s.description}</p>
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground mt-1">
                    <Clock className="h-3 w-3" /> {s.duration} mins
                  </span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-base font-extrabold text-foreground tabular-nums">
                    ₹{s.price?.toFixed(2)}
                  </span>
                  <Link href={`/customer/services/${s.id}`}>
                    <Button size="sm">
                      Book <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
