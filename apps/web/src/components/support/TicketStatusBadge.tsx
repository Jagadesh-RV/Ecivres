import React from "react";

export function TicketStatusBadge({ status }: { status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED" }) {
  const badgeMap = {
    OPEN: "bg-[var(--status-warning-soft)] text-[var(--status-warning)] border-[var(--status-warning)]/30",
    IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
    RESOLVED: "bg-[var(--status-success-soft)] text-[var(--status-success)] border-[var(--status-success)]/30",
    CLOSED: "bg-secondary text-text-secondary border-border",
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeMap[status] || badgeMap.OPEN}`}>
      {status.replace("_", " ")}
    </span>
  );
}
