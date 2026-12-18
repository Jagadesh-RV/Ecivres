import React from "react";
import { Inbox } from "lucide-react";

export interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = "",
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-12 my-4 bg-card rounded-3xl border border-dashed border-border-strong shadow-2xs ${className}`}
    >
      <div className="h-12 w-12 rounded-2xl bg-role-soft border border-role-accent/25 flex items-center justify-center text-role-accent mb-3.5">
        {icon ? <span className="text-2xl">{icon}</span> : <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-extrabold text-foreground mb-1">{title}</h3>
      {description && <p className="text-xs sm:text-sm text-muted-foreground max-w-md mb-5 leading-relaxed">{description}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center px-4 py-2 text-xs sm:text-sm font-semibold text-role-on-accent bg-role-accent rounded-xl hover:bg-role-strong shadow-xs transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
