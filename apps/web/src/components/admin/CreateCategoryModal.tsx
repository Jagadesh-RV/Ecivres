"use client";

import React, { useState } from "react";
import { client } from "../../lib/axios";
import { Button } from "../ui/button";

interface CreateCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateCategoryModal: React.FC<CreateCategoryModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("🏷️");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      await client.post("/categories", {
        name,
        description,
        icon,
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to create category");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#EFECE4] pb-3">
          <h3 className="text-base font-bold text-[#141416]">Create Service Category</h3>
          <button onClick={onClose} className="text-[#8A857B] hover:text-[#57534E] text-lg leading-none">
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 text-xs bg-red-50 text-red-800 rounded-lg border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3F3C36]">Icon</label>
              <input
                type="text"
                placeholder="🧹"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#DDD6C8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25 text-center text-base"
                required
              />
            </div>
            <div className="col-span-3 space-y-1">
              <label className="text-xs font-semibold text-[#3F3C36]">Category Name</label>
              <input
                type="text"
                placeholder="e.g. Home Cleaning"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-[#DDD6C8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#3F3C36]">Description</label>
            <textarea
              rows={3}
              placeholder="Brief description of services in this category..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-xs border border-[#DDD6C8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/25"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#57534E] hover:text-[#1C1D22] border border-[#DDD6C8] rounded-lg"
            >
              Cancel
            </button>
            <Button type="submit" disabled={isSubmitting} size="sm">
              {isSubmitting ? "Creating..." : "Save Category"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
