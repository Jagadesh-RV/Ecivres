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
      className={`rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border ${
        isDark
          ? "bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white border-slate-800 shadow-lg"
          : "bg-white text-slate-900 border-slate-200/90 shadow-xs"
      }`}
    >
      <div className="space-y-1">
        {badge && (
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
              isDark
                ? "bg-indigo-500/20 text-indigo-300 border border-indigo-400/25"
                : "bg-indigo-50 text-indigo-700 border border-indigo-200/70"
            }`}
          >
            {badge}
          </span>
        )}
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">{title}</h2>
        {description && (
          <p className={`text-xs sm:text-sm ${isDark ? "text-slate-300" : "text-slate-500"}`}>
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
    <div className="h-24 rounded-3xl bg-slate-200/80" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-36 rounded-2xl bg-slate-200/70" />
      ))}
    </div>
    <div className="h-64 rounded-2xl bg-slate-200/60" />
  </div>
);
