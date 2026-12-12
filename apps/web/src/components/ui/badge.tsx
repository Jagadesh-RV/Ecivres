import React from 'react';

export interface BadgeProps {
  label?: string;
  children?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'default' | 'destructive' | 'outline';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  children,
  variant = 'primary',
  size = 'md',
  className = '',
}) => {
  const variantStyles = {
    primary: 'bg-[#141416] text-[#FAF8F4] border border-[#141416]',
    default: 'bg-[#FFF1ED] text-[#C93F1E] border border-[#FAD4C8]',
    secondary: 'bg-[#F4EFE6] text-[#57534E] border border-[#E5DFD3]',
    success: 'bg-teal-50 text-teal-800 border border-teal-200',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200',
    danger: 'bg-red-50 text-red-700 border border-red-200',
    destructive: 'bg-red-50 text-red-700 border border-red-200',
    info: 'bg-sky-50 text-sky-800 border border-sky-200',
    outline: 'border border-[#DDD6C8] text-[#141416] bg-white',
  };

  const sizeStyles = {
    sm: 'px-2.5 py-0.5 text-[11px]',
    md: 'px-3 py-0.5 text-xs',
  };

  const activeVariant = variantStyles[variant] || variantStyles.primary;

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full whitespace-nowrap ${activeVariant} ${sizeStyles[size]} ${className}`}
    >
      {children || label}
    </span>
  );
};
