"use client";

import React from "react";

export interface AddressItem {
  id: string;
  label: string;
  streetAddress?: string;
  addressLine?: string;
  city?: string;
  state?: string;
  landmark?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  isDefault?: boolean;
}

interface AddressCardProps {
  address: AddressItem;
  onDelete?: (id: string) => void;
}

export const AddressCard: React.FC<AddressCardProps> = ({ address, onDelete }) => {
  const street = address.streetAddress || address.addressLine || "";
  const stateOrLandmark = address.state || address.landmark || "";
  const locality = [address.city, stateOrLandmark, address.postalCode].filter(Boolean).join(", ");

  return (
    <div className="bg-card rounded-xl border border-border p-5 shadow-sm space-y-3 relative">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-role-deep bg-role-surface px-2.5 py-1 rounded-full uppercase tracking-wider">
          {address.label}
        </span>
        {address.isDefault && (
          <span className="text-xs font-semibold text-[var(--status-success)] bg-[var(--status-success-soft)] px-2.5 py-1 rounded-full">
            Default Location
          </span>
        )}
      </div>

      <div>
        <p className="text-sm font-bold text-foreground">{street}</p>
        {locality && <p className="text-xs text-muted-foreground mt-0.5">{locality}</p>}
      </div>

      {onDelete && (
        <div className="pt-2 border-t border-divider text-right">
          <button
            onClick={() => onDelete(address.id)}
            className="text-xs font-semibold text-[var(--status-error)] hover:underline cursor-pointer"
          >
            Remove Address
          </button>
        </div>
      )}
    </div>
  );
};
