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
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="p-5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">Active Service Offerings</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Services listed here are live for both scheduled and instant bookings.
          </p>
        </div>
        <Link
          href="/provider/services/create"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl transition-colors shadow-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          Add New Service
        </Link>
      </div>

      {services.length === 0 ? (
        <div className="p-10 text-center text-slate-500 text-sm">
          No services published yet. Click <span className="font-semibold text-slate-900">+ Add New Service</span> to publish your first listing.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[640px]">
            <thead className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3.5">Service Listing</th>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Duration</th>
                <th className="px-6 py-3.5">Base Price</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {services.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-slate-900">{s.name}</p>
                      {s.instantBookingEnabled !== false && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                          <Zap className="h-2.5 w-2.5" /> Instant
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{s.description}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-semibold px-2.5 py-1 rounded-full">
                      {s.category?.name || "General"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {s.duration} mins
                    </span>
                  </td>
                  <td className="px-6 py-4 font-extrabold text-slate-900 tabular-nums">
                    ${s.price.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    {onEditService ? (
                      <button
                        onClick={() => onEditService(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                    ) : (
                      <Link
                        href={`/provider/services/${s.id}/edit`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </Link>
                    )}
                    {onDeleteService && (
                      <button
                        onClick={() => onDeleteService(s.id, s.name)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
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
