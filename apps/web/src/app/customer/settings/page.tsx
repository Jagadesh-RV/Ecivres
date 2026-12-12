"use client";

import React from "react";
import { CustomerSettingsForm } from "../../../components/customer/CustomerSettingsForm";

export default function CustomerSettingsPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-[#141416]">Account & Security Settings</h2>
        <p className="text-xs text-[#66635B] mt-1">Manage your customer profile, contact information, and password.</p>
      </div>

      <CustomerSettingsForm />
    </div>
  );
}
