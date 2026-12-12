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
    <div className="bg-white rounded-xl border border-[#E5DFD3] overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-[#57534E] min-w-[640px]">
          <thead className="bg-[#FAF8F4] border-b border-[#E5DFD3] uppercase tracking-wider text-[11px] font-bold text-[#66635B]">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Action Event</th>
              <th className="px-4 py-3">Actor / User</th>
              <th className="px-4 py-3">Audit Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE4]">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-[#FAF8F4]/50 transition-colors">
                <td className="px-4 py-3.5 text-[#66635B] font-mono text-[11px]">
                  {new Date(log.timestamp).toLocaleString()}
                </td>
                <td className="px-4 py-3.5">
                  <span className="px-2 py-0.5 bg-[#EFECE4] text-[#1C1D22] rounded font-bold text-[10px]">
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3.5 font-medium text-[#141416]">{log.actor}</td>
                <td className="px-4 py-3.5 text-[#3F3C36]">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
