import React from "react";

interface PageHeaderProps {
  badge?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  variant?: "light" | "dark";
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  badge,
  title,
  description,
  action,
  variant = "light",
}) => {
  const isDark = variant === "dark";

  return (
    <div
      className={`rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4 border ${
        isDark
          ? "ink-panel border-[#2B3435] shadow-lg"
          : "bg-card text-card-foreground border-border shadow-[0_2px_12px_-4px_rgba(37,43,44,0.06)]"
      }`}
    >
      <div className="space-y-1.5">
        {badge && (
          <span
            className={`inline-flex items-center px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.12em] ${
              isDark
                ? "bg-white/10 text-brand-porcelain border border-white/15"
                : "bg-role-soft text-role-deep border border-role-accent/25"
            }`}
          >
            {badge}
          </span>
        )}
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-[-0.025em]">{title}</h2>
        {description && (
          <p className={`text-xs sm:text-sm ${isDark ? "text-[#C7C9C4]" : "text-muted-foreground"}`}>
            {description}
          </p>
        )}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{action}</div>}
    </div>
  );
};

export const PageSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-5 animate-pulse">
    <div className="h-24 rounded-3xl bg-divider" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-36 rounded-2xl bg-secondary" />
      ))}
    </div>
    <div className="h-64 rounded-2xl bg-secondary" />
  </div>
);
