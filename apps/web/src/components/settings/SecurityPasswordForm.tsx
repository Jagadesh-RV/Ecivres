"use client";

import React, { useState } from "react";
import { client } from "../../lib/axios";
import { Button } from "../ui/button";

export const SecurityPasswordForm = () => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMessage({ text: "New passwords do not match.", type: "error" });
      return;
    }

    if (newPassword.length < 6) {
      setMessage({ text: "New password must be at least 6 characters long.", type: "error" });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      await client.post("/users/change-password", {
        currentPassword,
        newPassword,
      });
      setMessage({ text: "Password changed successfully!", type: "success" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setMessage({
        text: err.response?.data?.message || "Failed to change password",
        type: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6 shadow-sm space-y-4 max-w-2xl">
      <div>
        <h3 className="text-base font-bold text-foreground">Security & Password</h3>
        <p className="text-xs text-muted-foreground">Ensure your account uses a strong, secure password.</p>
      </div>

      {message && (
        <div
          className={`p-3 text-xs rounded-lg border ${
            message.type === "success"
              ? "bg-[var(--status-success-soft)] text-[var(--status-success)] border-[var(--status-success)]/30"
              : "bg-[var(--status-error-soft)] text-[var(--status-error)] border-[var(--status-error)]/30"
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-text-secondary">Current Password</label>
          <input
            type="password"
            placeholder="••••••••"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-3.5 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">New Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">Confirm New Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
              required
            />
          </div>
        </div>

        <div className="pt-2 text-right">
          <Button type="submit" disabled={isSubmitting} size="sm">
            {isSubmitting ? "Updating..." : "Update Password"}
          </Button>
        </div>
      </form>
    </div>
  );
};
