"use client";

import React, { useEffect, useState } from "react";
import { client } from "../../../lib/axios";
import { SystemAuditLogsTable, AuditLogItem } from "../../../components/admin/SystemAuditLogsTable";

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAuditLogs = async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await client.get("/admin/audit-logs");
      setLogs(res.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load audit trail logs");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Platform Security & Operational Audit Log</h1>
        <p className="text-xs text-muted-foreground mt-1">
          Immutable audit trail for compliance, role actions, and verification events.
        </p>
      </div>

      {error && (
        <div className="p-3 text-xs bg-[var(--status-error-soft)] text-[var(--status-error)] rounded-lg border border-[var(--status-error)]/30">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="py-12 text-center text-xs text-muted-foreground">
          Loading audit logs...
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-card rounded-xl border border-border p-8 text-center text-xs text-muted-foreground">
          No operational audit logs recorded yet.
        </div>
      ) : (
        <SystemAuditLogsTable logs={logs} />
      )}
    </div>
  );
}
