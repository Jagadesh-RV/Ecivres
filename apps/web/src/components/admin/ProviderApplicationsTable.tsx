"use client";

import React from "react";
import { CheckCircle2, XCircle, Mail, Phone, MapPin } from "lucide-react";
import { Badge } from "../ui/badge";

export interface PendingProviderItem {
  id: string;
  businessName: string;
  description?: string;
  phone?: string;
  address?: string;
  isVerified: boolean;
  user?: {
    email: string;
  };
  createdAt?: string;
}

interface ProviderApplicationsTableProps {
  providers: PendingProviderItem[];
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
}

export const ProviderApplicationsTable: React.FC<ProviderApplicationsTableProps> = ({
  providers,
  onApprove,
  onReject,
}) => {
  const pendingCount = providers.filter((p) => !p.isVerified).length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="p-5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            Provider Verification Applications
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify partner profiles to unlock live instant dispatch and trusted badge visibility.
          </p>
        </div>
        <span className="bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold px-3 py-1 rounded-full">
          {pendingCount} Pending Review
        </span>
      </div>

      {providers.length === 0 ? (
        <div className="p-10 text-center text-slate-500 text-sm">
          No provider applications found right now.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[660px]">
            <thead className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3.5">Business Name</th>
                <th className="px-6 py-3.5">Account Email</th>
                <th className="px-6 py-3.5">Phone / Location</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {providers.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-bold text-slate-900">{p.businessName}</p>
                    <p className="text-xs text-slate-500 line-clamp-1">
                      {p.description || "Service provider application"}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {p.user?.email || "Email N/A"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600 space-y-0.5">
                    <p className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3 text-slate-400" /> {p.phone || "No phone"}
                    </p>
                    <p className="text-[11px] text-slate-400 flex items-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0" /> {p.address || "No address"}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <Badge
                      label={p.isVerified ? "VERIFIED" : "PENDING"}
                      variant={p.isVerified ? "success" : "warning"}
                      size="sm"
                    />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex items-center gap-2 justify-end">
                      {!p.isVerified && onApprove && (
                        <button
                          onClick={() => onApprove(p.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors cursor-pointer shadow-2xs"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      {onReject && (
                        <button
                          onClick={() => onReject(p.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition-colors cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      )}
                    </div>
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
