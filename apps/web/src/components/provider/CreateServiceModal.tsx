"use client";

import React, { useEffect, useState } from "react";
import { client } from "../../lib/axios";
import { buildServicePayload, OTHER_CATEGORY_VALUE } from "../../lib/schemas";
import { Button } from "../ui/button";

interface CreateServiceModalProps {
  isOpen: boolean;
  categories: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateServiceModal: React.FC<CreateServiceModalProps> = ({
  isOpen,
  categories,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("60");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [customCategoryName, setCustomCategoryName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && !categoryId) {
      setCategoryId(categories[0]?.id || OTHER_CATEGORY_VALUE);
    }
  }, [isOpen, categories, categoryId]);

  if (!isOpen) return null;

  const isOtherSelected = categoryId === OTHER_CATEGORY_VALUE;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const selectedCategory = categoryId || categories[0]?.id || "";
    if (!selectedCategory) {
      setError("Please select a category or choose Others to create one.");
      return;
    }

    if (selectedCategory === OTHER_CATEGORY_VALUE && customCategoryName.trim().length < 2) {
      setError("Please enter a new category name (at least 2 characters).");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = buildServicePayload({
        name,
        description,
        price: parseFloat(price),
        duration: parseInt(duration, 10),
        categoryId: selectedCategory,
        customCategoryName,
      });

      await client.post("/services", payload);
      setName("");
      setDescription("");
      setPrice("");
      setDuration("60");
      setCategoryId(categories[0]?.id || "");
      setCustomCategoryName("");
      onSuccess();
      onClose();
    } catch (err: any) {
      if (err.response?.status === 403) {
        setError("Provider profile required. Please activate your Provider profile at /profile-setup?role=PROVIDER first.");
      } else {
        const msg = err.response?.data?.message;
        setError(Array.isArray(msg) ? msg.join(", ") : (msg || "Failed to create service offering"));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-card rounded-2xl max-w-md w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-divider pb-3">
          <h3 className="text-base font-bold text-foreground">Create New Service</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-text-secondary text-lg leading-none">
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 text-xs bg-[var(--status-error-soft)] text-[var(--status-error)] rounded-lg border border-[var(--status-error)]/30">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">Service Name</label>
            <input
              type="text"
              placeholder="e.g. Deep Home Cleaning & Sanitation"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
              required
            />
          </div>

          <div className="space-y-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary">Category</label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  if (e.target.value !== OTHER_CATEGORY_VALUE) {
                    setCustomCategoryName("");
                  }
                }}
                className="w-full px-3.5 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25 bg-card"
                required
              >
                <option value="" disabled>
                  Select a category
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                <option value={OTHER_CATEGORY_VALUE}>Others (Create new category)</option>
              </select>
            </div>

            {isOtherSelected && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">New Category Name</label>
                <input
                  type="text"
                  placeholder="e.g. Solar Panel Maintenance"
                  value={customCategoryName}
                  onChange={(e) => setCustomCategoryName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-role-accent/25 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25 bg-[#FFF1ED]/30"
                  required
                  minLength={2}
                  maxLength={80}
                />
                <p className="text-[11px] text-muted-foreground">
                  This new category will be added globally for all providers and customers.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary">Price ($ USD)</label>
              <input
                type="number"
                step="0.01"
                placeholder="120.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary">Duration (Minutes)</label>
              <input
                type="number"
                placeholder="60"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">Description</label>
            <textarea
              rows={3}
              placeholder="Describe what is included in this service offering..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-xs border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-text-secondary hover:text-foreground border border-border-strong rounded-lg"
            >
              Cancel
            </button>
            <Button type="submit" disabled={isSubmitting} size="sm">
              {isSubmitting ? "Creating..." : "Publish Service"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
