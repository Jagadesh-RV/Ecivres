"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, ArrowLeft, Calculator, FileSpreadsheet, PlusCircle } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../lib/axios";
import { PageHeader, PageSkeleton } from "../../components/ui/page-header";
import { Button } from "../../components/ui/button";

export default function EnterprisePortalPage() {
  const [orgs, setOrgs] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [orgName, setOrgName] = useState("");
  const [netTerms, setNetTerms] = useState("30");
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [poAmount, setPoAmount] = useState("");
  const [quoteCategory, setQuoteCategory] = useState("electrical");
  const [standardPrice, setStandardPrice] = useState("250");
  const [discountPct, setDiscountPct] = useState("15");
  const [quoteResult, setQuoteResult] = useState<any>(null);

  const loadOverview = async () => {
    try {
      setLoading(true);
      const res = await client.get("/enterprise-b2b/overview").catch(() => ({
        data: { organizations: [], invoices: [] },
      }));
      const list = Array.isArray(res.data?.organizations) ? res.data.organizations : [];
      setOrgs(list);
      setInvoices(Array.isArray(res.data?.invoices) ? res.data.invoices : []);
      if (list[0] && !selectedOrgId) {
        setSelectedOrgId(list[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) return;
    try {
      const res = await client.post("/enterprise-b2b/org", {
        name: orgName.trim(),
        netTermsDays: Number(netTerms) || 30,
        approvalThresholdUsd: 1500,
      });
      toast.success(`Created B2B organization "${res.data?.name}"`);
      setOrgName("");
      if (res.data?.id) setSelectedOrgId(res.data.id);
      loadOverview();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Could not create organization");
    }
  };

  const handleCalculateQuote = async () => {
    if (!selectedOrgId) {
      toast.error("Create or select an organization first.");
      return;
    }
    try {
      await client.post("/enterprise-b2b/rate-card", {
        orgId: selectedOrgId,
        categoryId: quoteCategory,
        discountPct: Number(discountPct) || 0,
      });
      const res = await client.get("/enterprise-b2b/price-quote", {
        params: {
          orgId: selectedOrgId,
          categoryId: quoteCategory,
          standardPrice: Number(standardPrice) || 100,
        },
      });
      setQuoteResult(res.data);
      toast.success("Rate card applied & quote computed!");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to calculate enterprise quote");
    }
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrgId || !poNumber.trim() || !poAmount) {
      toast.error("Select an organization, PO number, and USD amount.");
      return;
    }
    try {
      await client.post("/enterprise-b2b/po-invoice", {
        orgId: selectedOrgId,
        poNumber: poNumber.trim(),
        amountUsd: Number(poAmount),
      });
      toast.success("Purchase Order invoice issued!");
      setPoNumber("");
      setPoAmount("");
      loadOverview();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to create PO invoice");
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
    <div data-role="superadmin" className="min-h-screen bg-background">
      <div className="container mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/admin">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" /> Back to Governance
            </Button>
          </Link>
          <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-role-surface text-role-deep border border-role-accent/30">
            Enterprise B2B · Muted Bronze
          </span>
        </div>

        <PageHeader
          variant="dark"
          badge="Commercial Facilities & Billing"
          title="Enterprise B2B Procurement Portal"
          description="Onboard commercial organizations, negotiate category rate cards, and issue Net-30 / Net-60 Purchase Order invoices."
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Create B2B Organization */}
          <form onSubmit={handleCreateOrg} className="bg-card border border-border rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-divider pb-3">
              <Building2 className="h-4 w-4 text-role-accent" />
              <h3 className="text-sm font-extrabold text-foreground">Register Enterprise Organization</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="Organization Name (e.g. Acme Tech Park)"
                className="sm:col-span-2 h-10 px-3.5 text-sm bg-secondary border border-border-strong rounded-xl text-foreground"
                required
              />
              <select
                value={netTerms}
                onChange={(e) => setNetTerms(e.target.value)}
                className="h-10 px-3 text-sm bg-secondary border border-border-strong rounded-xl text-foreground"
              >
                <option value="15">Net 15</option>
                <option value="30">Net 30</option>
                <option value="60">Net 60</option>
              </select>
            </div>
            <Button type="submit" size="sm" className="rounded-full">
              <PlusCircle className="h-3.5 w-3.5" /> Create B2B Account
            </Button>

            {orgs.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <label className="text-[11px] font-bold uppercase text-muted-foreground block">
                  Active B2B Organizations ({orgs.length})
                </label>
                <select
                  value={selectedOrgId}
                  onChange={(e) => setSelectedOrgId(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-card border border-border rounded-xl text-foreground"
                >
                  {orgs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name} · Net {o.netTermsDays} ({o.id})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </form>

          {/* Negotiated Rate Card Calculator */}
          <div className="bg-card border border-border rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-divider pb-3">
              <Calculator className="h-4 w-4 text-role-accent" />
              <h3 className="text-sm font-extrabold text-foreground">Custom Rate Card Quote</h3>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                value={quoteCategory}
                onChange={(e) => setQuoteCategory(e.target.value)}
                placeholder="Category"
                className="h-10 px-3 text-xs sm:text-sm bg-secondary border border-border-strong rounded-xl text-foreground"
              />
              <input
                type="number"
                value={standardPrice}
                onChange={(e) => setStandardPrice(e.target.value)}
                placeholder="List Price ($)"
                className="h-10 px-3 text-xs sm:text-sm bg-secondary border border-border-strong rounded-xl text-foreground"
              />
              <input
                type="number"
                value={discountPct}
                onChange={(e) => setDiscountPct(e.target.value)}
                placeholder="Discount %"
                className="h-10 px-3 text-xs sm:text-sm bg-secondary border border-border-strong rounded-xl text-foreground"
              />
            </div>
            <Button type="button" size="sm" onClick={handleCalculateQuote} className="rounded-full">
              Apply Contract Rate &amp; Quote
            </Button>

            {quoteResult && (
              <div className="p-3.5 rounded-xl bg-role-surface border border-role-accent/30 text-xs flex items-center justify-between">
                <span>
                  Contract Rate ({quoteResult.discountPct}% off ${quoteResult.standardPrice})
                </span>
                <span className="text-sm font-extrabold text-role-deep tabular-nums">
                  ${quoteResult.finalPrice}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Purchase Order Billing */}
        <form onSubmit={handleCreatePo} className="bg-card border border-border rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-divider pb-3">
            <FileSpreadsheet className="h-4 w-4 text-role-accent" />
            <h3 className="text-sm font-extrabold text-foreground">Issue Purchase Order Invoice</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              placeholder="PO Number (e.g. PO-2026-4401)"
              className="h-10 px-3.5 text-sm bg-secondary border border-border-strong rounded-xl text-foreground"
            />
            <input
              type="number"
              value={poAmount}
              onChange={(e) => setPoAmount(e.target.value)}
              placeholder="Amount (USD)"
              className="h-10 px-3.5 text-sm bg-secondary border border-border-strong rounded-xl text-foreground"
            />
            <Button type="submit" size="sm" className="rounded-full">
              Generate PO Invoice
            </Button>
          </div>

          {invoices.length > 0 && (
            <div className="divide-y divide-divider pt-2">
              {invoices.map((inv) => (
                <div key={inv.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-foreground">{inv.poNumber}</span>{" "}
                    <span className="text-muted-foreground">
                      · Due {new Date(inv.dueDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold tabular-nums">${inv.amountUsd}</span>
                    <span className="px-2 py-0.5 rounded-full bg-role-surface text-role-deep font-bold">
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
