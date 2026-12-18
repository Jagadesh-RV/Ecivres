"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../../lib/axios";
import { AddressCard } from "../../../components/customer/AddressCard";
import { AddAddressModal } from "../../../components/customer/AddAddressModal";
import { Button } from "../../../components/ui/button";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";
import { EmptyState } from "../../../components/ui/EmptyState";

export default function CustomerAddressesPage() {
  const [addresses, setAddresses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchAddresses = async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await client.get("/users/addresses");
      setAddresses(res.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load saved addresses");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await client.delete(`/users/addresses/${id}`);
      toast.success("Address removed.");
      fetchAddresses();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to delete address");
    }
  };

  if (isLoading) {
    return <PageSkeleton rows={2} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Locations & Pinpoints"
        title="Saved Service Addresses"
        description="Save home, office, or family addresses for one-tap instant booking dispatch."
        action={
          <Button onClick={() => setIsModalOpen(true)} size="sm">
            <Plus className="h-3.5 w-3.5" />
            Add New Address
          </Button>
        }
      />

      {error && (
        <div className="p-3.5 text-xs font-medium bg-[var(--status-error-soft)] text-[var(--status-error)] rounded-xl border border-[var(--status-error)]/30">
          {error}
        </div>
      )}

      {addresses.length === 0 ? (
        <EmptyState
          title="No saved addresses yet"
          description="Save your primary service location so Book Instantly auto-fills coordinates and landmarks."
          actionLabel="Add Your First Location"
          onAction={() => setIsModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((address) => (
            <AddressCard key={address.id} address={address} onDelete={handleDelete} />
          ))}
        </div>
      )}

      <AddAddressModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          toast.success("Address saved!");
          fetchAddresses();
        }}
      />
    </div>
  );
}
