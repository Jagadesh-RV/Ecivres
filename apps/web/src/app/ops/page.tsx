"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, LifeBuoy, ArrowLeft, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../lib/axios";
import { PageHeader, PageSkeleton } from "../../components/ui/page-header";
import { Button } from "../../components/ui/button";

export default function OperationsPortalPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [sosEvents, setSosEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadQueue = async () => {
    try {
      setLoading(true);
      const [ticketRes, sosRes] = await Promise.all([
        client.get("/tickets/admin/all").catch(() => ({ data: [] })),
        client.get("/emergency-sos/active").catch(() => ({ data: [] })),
      ]);
      setTickets(Array.isArray(ticketRes.data) ? ticketRes.data : []);
      setSosEvents(Array.isArray(sosRes.data) ? sosRes.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const handleResolveTicket = async (id: string) => {
    try {
      await client.patch(`/tickets/${id}`, { status: "RESOLVED" });
      toast.success("Support ticket marked RESOLVED.");
      loadQueue();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to update ticket");
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto max-w-6xl p-6">
        <PageSkeleton rows={3} />
      </div>
    );
  }

  return (
    <div data-role="ops" className="min-h-screen bg-background">
      <div className="container mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/admin">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" /> Back to Governance
            </Button>
          </Link>
          <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-role-surface text-role-deep border border-role-accent/30">
            Operations &amp; Support · Dusty Plum
          </span>
        </div>

        <PageHeader
          variant="dark"
          badge="Live Incident & Ticket Queue"
          title="Operations & Support Desk"
          description="Triage customer/provider support tickets, monitor emergency Safety SOS dispatches, and enforce marketplace SLAs."
        />

        {/* Emergency SOS Feed */}
        <div className="bg-card border border-border rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[var(--status-error-soft)] text-[var(--status-error)] flex items-center justify-center">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-foreground">Emergency Safety SOS Feed</h3>
                <p className="text-[11px] text-muted-foreground">Live priority dispatches flagged by customers</p>
              </div>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-secondary text-foreground border border-border">
              {sosEvents.length} Active / Logged
            </span>
          </div>

          {sosEvents.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4">No Emergency SOS alerts logged.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sosEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-2xl border border-[var(--status-error)]/35 bg-[var(--status-error-soft)]/40 p-4 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 text-xs">
                    <p className="font-extrabold text-foreground">
                      {ev.sosId} · {ev.serviceCategory}
                    </p>
                    <p className="text-muted-foreground">
                      Pin: {Number(ev.latitude || 0).toFixed(4)}, {Number(ev.longitude || 0).toFixed(4)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(ev.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold uppercase px-2.5 py-1 rounded-full bg-card border border-[var(--status-error)]/40 text-[var(--status-error)]">
                    {ev.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Support SLA Queue */}
        <div className="bg-card border border-border rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-role-surface text-role-accent border border-role-accent/30 flex items-center justify-center">
                <LifeBuoy className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-foreground">Support Ticket &amp; Dispute Queue</h3>
                <p className="text-[11px] text-muted-foreground">Review priority tickets and mark resolutions</p>
              </div>
            </div>
            <Link href="/admin/disputes">
              <Button variant="outline" size="xs">Full Thread Viewer</Button>
            </Link>
          </div>

          {tickets.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4">No support tickets pending triage.</p>
          ) : (
            <div className="divide-y divide-divider">
              {tickets.map((t) => (
                <div key={t.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <p className="font-bold text-foreground text-sm">{t.subject}</p>
                    <p className="text-muted-foreground inline-flex items-center gap-2">
                      <span className="font-semibold uppercase text-role-deep">{t.priority}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {new Date(t.createdAt).toLocaleDateString()}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full border border-border bg-secondary font-bold">
                      {t.status}
                    </span>
                    {t.status !== "RESOLVED" && t.status !== "CLOSED" && (
                      <Button size="xs" onClick={() => handleResolveTicket(t.id)}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
