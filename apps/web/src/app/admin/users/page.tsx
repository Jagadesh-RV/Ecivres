"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { client } from "../../../lib/axios";
import { UserManagementTable, AdminUserItem } from "../../../components/admin/UserManagementTable";
import { PageHeader, PageSkeleton } from "../../../components/ui/page-header";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const res = await client.get("/admin/users");
      setUsers(res.data || []);
    } catch (err) {
      toast.error("Failed to load user accounts.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  if (isLoading) {
    return <PageSkeleton rows={3} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        variant="dark"
        badge="Identity Governance"
        title="User Accounts & Role Access"
        description="Inspect registered Customers, Service Providers, and Admins across the marketplace."
      />

      <UserManagementTable users={users} />
    </div>
  );
}
