"use client";

import React from "react";
import { CustomerSettingsForm } from "../../../components/customer/CustomerSettingsForm";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function CustomerSettingsPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-foreground">Account &amp; Security Settings</h2>
        <p className="text-xs text-muted-foreground mt-1">
          Manage your customer profile, contact information, theme appearance, and password.
        </p>
      </div>

      <ThemeToggle variant="segmented" />

      <CustomerSettingsForm />
    </div>
  );
}
