"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../../lib/axios";
import { ProviderServicesTable, ProviderServiceItem } from "../../../components/provider/ProviderServicesTable";
import { CreateServiceModal } from "../../../components/provider/CreateServiceModal";
import { EditServiceModal } from "../../../components/services/EditServiceModal";
import { DeleteServiceModal } from "../../../components/services/DeleteServiceModal";
import { Button } from "../../../components/ui/button";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";

export default function ProviderServicesPage() {
  const [services, setServices] = useState<ProviderServiceItem[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ProviderServiceItem | null>(null);
  const [deletingService, setDeletingService] = useState<{ id: string; name: string } | null>(null);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [svcRes, catRes] = await Promise.all([
        client.get("/services"),
        client.get("/categories"),
      ]);
      setServices(svcRes.data || []);
      setCategories(catRes.data || []);
    } catch (err) {
      toast.error("Failed to load service listings.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (isLoading) {
    return <PageSkeleton rows={3} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        variant="dark"
        badge="Partner Service Catalog"
        title="My Service Offerings"
        description="Manage pricing, durations, and instant-eligible services visible to marketplace customers."
        action={
          <Button onClick={() => setIsCreateModalOpen(true)} size="sm">
            <Plus className="h-3.5 w-3.5" />
            Add New Service
          </Button>
        }
      />

      <ProviderServicesTable
        services={services}
        onEditService={(svc) => setEditingService(svc)}
        onDeleteService={(id, name) => setDeletingService({ id, name })}
      />

      <CreateServiceModal
        isOpen={isCreateModalOpen}
        categories={categories}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          toast.success("Service published to marketplace!");
          fetchData();
        }}
      />

      {editingService && (
        <EditServiceModal
          service={editingService}
          categories={categories}
          isOpen={!!editingService}
          onClose={() => setEditingService(null)}
          onSuccess={() => {
            toast.success("Service updated!");
            fetchData();
          }}
        />
      )}

      {deletingService && (
        <DeleteServiceModal
          serviceId={deletingService.id}
          serviceName={deletingService.name}
          isOpen={!!deletingService}
          onClose={() => setDeletingService(null)}
          onSuccess={() => {
            toast.success("Service removed.");
            fetchData();
          }}
        />
      )}
    </div>
  );
}
