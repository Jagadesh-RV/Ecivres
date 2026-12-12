"use client";

import React from "react";

export interface CouponData {
  id: string;
  code: string;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  minBookingAmount?: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
}

interface CouponManagementTableProps {
  coupons: CouponData[];
  onDeactivate: (id: string) => void;
}

export const CouponManagementTable: React.FC<CouponManagementTableProps> = ({
  coupons,
  onDeactivate,
}) => {
  return (
    <div className="bg-white rounded-xl border border-[#E5DFD3] overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-[#57534E] min-w-[640px]">
          <thead className="bg-[#FAF8F4] border-b border-[#E5DFD3] uppercase tracking-wider text-[11px] font-bold text-[#66635B]">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Discount Value</th>
              <th className="px-4 py-3">Min Booking</th>
              <th className="px-4 py-3">Usage Count</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE4]">
            {coupons.map((coupon) => (
              <tr key={coupon.id} className="hover:bg-[#FAF8F4]/50 transition-colors">
                <td className="px-4 py-3.5 font-bold text-[#141416]">{coupon.code}</td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                      coupon.discountType === "PERCENTAGE"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {coupon.discountType}
                  </span>
                </td>
                <td className="px-4 py-3.5 font-semibold text-[#1C1D22]">
                  {coupon.discountType === "PERCENTAGE"
                    ? `${coupon.discountValue}%`
                    : `$${coupon.discountValue.toFixed(2)}`}
                </td>
                <td className="px-4 py-3.5 text-[#57534E]">
                  {coupon.minBookingAmount ? `$${coupon.minBookingAmount}` : "None"}
                </td>
                <td className="px-4 py-3.5 text-[#57534E]">
                  {coupon.usedCount} {coupon.usageLimit ? `/ ${coupon.usageLimit}` : "uses"}
                </td>
                <td className="px-4 py-3.5">
                  {coupon.isActive ? (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px]">
                      Active
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 bg-[#EFECE4] text-[#57534E] rounded-full font-bold text-[10px]">
                      Disabled
                    </span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-right">
                  {coupon.isActive && (
                    <button
                      onClick={() => onDeactivate(coupon.id)}
                      className="text-xs font-semibold text-red-600 hover:text-red-800"
                    >
                      Deactivate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
