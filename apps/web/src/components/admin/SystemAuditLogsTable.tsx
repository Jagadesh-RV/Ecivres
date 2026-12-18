"use client";

import React from "react";

export interface AuditLogItem {
  id: string;
  action: string;
  actor: string;
  details: string;
  timestamp: string;
}

interface SystemAuditLogsTableProps {
  logs: AuditLogItem[];
}

export const SystemAuditLogsTable: React.FC<SystemAuditLogsTableProps> = ({ logs }) => {
  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-text-secondary min-w-[640px]">
          <thead className="bg-secondary border-b border-border uppercase tracking-wider text-[11px] font-bold text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Action Event</th>
              <th className="px-4 py-3">Actor / User</th>
              <th className="px-4 py-3">Audit Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-[#FAF8F4]/50 transition-colors">
                <td className="px-4 py-3.5 text-muted-foreground font-mono text-[11px]">
                  {new Date(log.timestamp).toLocaleString()}
                </td>
                <td className="px-4 py-3.5">
                  <span className="px-2 py-0.5 bg-secondary text-foreground rounded font-bold text-[10px]">
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3.5 font-medium text-foreground">{log.actor}</td>
                <td className="px-4 py-3.5 text-text-secondary">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
