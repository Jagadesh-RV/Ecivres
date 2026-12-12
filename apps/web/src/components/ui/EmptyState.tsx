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
      className={`flex flex-col items-center justify-center text-center p-12 my-4 bg-white rounded-3xl border border-dashed border-[#D8D0C1] shadow-2xs ${className}`}
    >
      <div className="h-12 w-12 rounded-2xl bg-[#FFF1ED] border border-[#FAD4C8] flex items-center justify-center text-[#E14D2A] mb-3.5">
        {icon ? <span className="text-2xl">{icon}</span> : <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-extrabold text-[#141416] mb-1">{title}</h3>
      {description && <p className="text-xs sm:text-sm text-[#66635B] max-w-md mb-5 leading-relaxed">{description}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#E14D2A] rounded-xl hover:bg-[#C93F1E] shadow-xs transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
