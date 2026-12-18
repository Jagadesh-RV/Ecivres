"use client";

import React from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, Clock, Zap } from "lucide-react";

export interface ProviderServiceItem {
  id: string;
  name: string;
  description: string;
  price: number;
  duration: number;
  instantBookingEnabled?: boolean;
  category?: {
    name: string;
  };
}

interface ProviderServicesTableProps {
  services: ProviderServiceItem[];
  onEditService?: (service: ProviderServiceItem) => void;
  onDeleteService?: (id: string, name: string) => void;
}

export const ProviderServicesTable: React.FC<ProviderServicesTableProps> = ({
  services,
  onEditService,
  onDeleteService,
}) => {
  return (
    <div className="bg-card rounded-2xl border border-border shadow-2xs overflow-hidden">
      <div className="p-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-foreground">Active Service Offerings</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Services listed here are live for both scheduled and instant bookings.
          </p>
        </div>
        <Link
          href="/provider/services/create"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-role-accent hover:bg-role-strong text-white font-bold text-xs rounded-full transition-colors shadow-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          Add New Service
        </Link>
      </div>

      {services.length === 0 ? (
        <div className="p-10 text-center text-muted-foreground text-sm">
          No services published yet. Click <span className="font-semibold text-foreground">+ Add New Service</span> to publish your first listing.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[640px]">
            <thead className="bg-secondary border-b border-border text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3.5">Service Listing</th>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Duration</th>
                <th className="px-6 py-3.5">Base Price</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {services.map((s) => (
                <tr key={s.id} className="hover:bg-secondary transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-foreground">{s.name}</p>
                      {s.instantBookingEnabled !== false && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-[var(--status-warning-soft)] text-[var(--status-warning)] border border-[var(--status-warning)]/30 px-2 py-0.5 rounded-full">
                          <Zap className="h-2.5 w-2.5" /> Instant
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{s.description}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-role-surface text-role-deep border border-role-accent/25 text-xs font-semibold px-2.5 py-1 rounded-full">
                      {s.category?.name || "General"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-text-secondary">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      {s.duration} mins
                    </span>
                  </td>
                  <td className="px-6 py-4 font-extrabold text-foreground tabular-nums">
                    ${s.price.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    {onEditService ? (
                      <button
                        onClick={() => onEditService(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-role-deep bg-role-surface hover:bg-role-soft rounded-lg transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                    ) : (
                      <Link
                        href={`/provider/services/${s.id}/edit`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-role-deep bg-role-surface hover:bg-role-soft rounded-lg transition-colors"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </Link>
                    )}
                    {onDeleteService && (
                      <button
                        onClick={() => onDeleteService(s.id, s.name)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[var(--status-error)] bg-[var(--status-error-soft)] hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
