"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../../lib/axios";
import { CategoryManagementGrid, CategoryItem } from "../../../components/admin/CategoryManagementGrid";
import { CreateCategoryModal } from "../../../components/admin/CreateCategoryModal";
import { Button } from "../../../components/ui/button";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchCategories = async () => {
    try {
      setIsLoading(true);
      const res = await client.get("/categories");
      setCategories(res.data || []);
    } catch (err) {
      toast.error("Failed to load categories.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleCreateCategory = async (name: string, description: string) => {
    try {
      await client.post("/categories", { name, description });
      toast.success(`Category "${name}" created.`);
      fetchCategories();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to create category");
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await client.delete(`/categories/${id}`);
      toast.success("Category deleted.");
      fetchCategories();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to delete category");
    }
  };

  if (isLoading) {
    return <PageSkeleton rows={3} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        variant="dark"
        badge="Marketplace Taxonomy"
        title="Category Catalog Management"
        description="Manage global service verticals; new categories become instant-booking eligible automatically."
        action={
          <Button onClick={() => setIsModalOpen(true)} size="sm" className="bg-rose-600 hover:bg-rose-500">
            <Plus className="h-3.5 w-3.5" />
            Add New Category
          </Button>
        }
      />

      <CategoryManagementGrid
        categories={categories}
        onCreateCategory={handleCreateCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      <CreateCategoryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          toast.success("Category saved!");
          fetchCategories();
        }}
      />
    </div>
  );
}
