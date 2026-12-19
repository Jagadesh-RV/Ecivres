"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, CheckCircle2, FileCheck2 } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../../lib/axios";
import { useAuthStore } from "../../../stores/auth-store";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";
import { Button } from "../../../components/ui/button";

export default function ProviderKycPage() {
  const user = useAuthStore((s: any) => s.user);
  const providerId = user?.providerProfile?.id || user?.id;

  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [gstin, setGstin] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadStatus = async () => {
    if (!providerId) return;
    try {
      setLoading(true);
      const res = await client.get(`/indian-verification/status/${providerId}`);
      setStatus(res.data);
    } catch {
      setStatus({ status: "UNVERIFIED", verified: false });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, [providerId]);

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!providerId) return;
    setSubmitting(true);
    try {
      if (aadhaarNumber.trim()) {
        await client.post("/indian-verification/verify-aadhaar", {
          providerId,
          aadhaarNumber: aadhaarNumber.trim(),
        });
      }
      if (panNumber.trim()) {
        await client.post("/indian-verification/verify-pan", {
          providerId,
          panNumber: panNumber.trim().toUpperCase(),
        });
      }
      if (gstin.trim()) {
        await client.post("/indian-verification/verify-gst", {
          providerId,
          gstin: gstin.trim().toUpperCase(),
        });
      }
      if (licenseNumber.trim()) {
        await client.post("/indian-verification/verify-license", {
          providerId,
          licenseNumber: licenseNumber.trim(),
        });
      }
      toast.success("KYC verification records submitted!");
      loadStatus();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Verification submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <PageSkeleton rows={2} />;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        variant="dark"
        badge="Partner Trust & Compliance"
        title="KYC & Business Verification"
        description="Submit government ID, PAN, GSTIN, and trade license credentials to unlock trusted partner badges."
      />

      <div className="bg-card border border-border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-role-surface border border-role-accent/30 text-role-accent flex items-center justify-center">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Verification Status
            </p>
            <p className="text-base font-extrabold text-foreground">
              {status?.status || "UNVERIFIED"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {[
            { label: "Aadhaar", ok: status?.hasAadhaar },
            { label: "PAN", ok: status?.hasPan },
            { label: "GSTIN", ok: status?.hasGst },
            { label: "License", ok: Boolean(status?.businessLicenseNo) },
          ].map((item) => (
            <span
              key={item.label}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-semibold ${
                item.ok
                  ? "bg-[var(--status-success-soft)] text-[var(--status-success)] border-[var(--status-success)]/30"
                  : "bg-secondary text-muted-foreground border-border"
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSubmitKyc}
        className="bg-card border border-border rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-divider pb-3">
          <FileCheck2 className="h-4 w-4 text-role-accent" />
          <h3 className="text-sm font-extrabold text-foreground">Submit Compliance Identifiers</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">
              Aadhaar Number (12 digits, hashed at rest)
            </label>
            <input
              type="text"
              value={aadhaarNumber}
              onChange={(e) => setAadhaarNumber(e.target.value.replace(/\D/g, "").slice(0, 12))}
              placeholder="XXXX XXXX 1234"
              className="w-full h-10 px-3.5 text-sm text-foreground bg-secondary border border-border-strong rounded-xl focus:bg-card focus:outline-none focus:border-role-accent"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">PAN Number</label>
            <input
              type="text"
              value={panNumber}
              onChange={(e) => setPanNumber(e.target.value.toUpperCase().slice(0, 10))}
              placeholder="ABCDE1234F"
              className="w-full h-10 px-3.5 text-sm text-foreground bg-secondary border border-border-strong rounded-xl focus:bg-card focus:outline-none focus:border-role-accent"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">GSTIN (Optional)</label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase().slice(0, 15))}
              placeholder="29ABCDE1234F1Z5"
              className="w-full h-10 px-3.5 text-sm text-foreground bg-secondary border border-border-strong rounded-xl focus:bg-card focus:outline-none focus:border-role-accent"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">
              Trade / Municipal License No.
            </label>
            <input
              type="text"
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
              placeholder="BLR-EL-2026-902"
              className="w-full h-10 px-3.5 text-sm text-foreground bg-secondary border border-border-strong rounded-xl focus:bg-card focus:outline-none focus:border-role-accent"
            />
          </div>
        </div>

        <Button type="submit" disabled={submitting} className="rounded-full px-6">
          {submitting ? "Verifying..." : "Save & Verify Credentials"}
        </Button>
      </form>
    </div>
  );
}
