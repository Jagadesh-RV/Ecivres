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
    primary: 'bg-indigo-50 text-indigo-700 border border-indigo-200/80',
    default: 'bg-indigo-50 text-indigo-700 border border-indigo-200/80',
    secondary: 'bg-slate-100 text-slate-700 border border-slate-200/80',
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200/80',
    danger: 'bg-red-50 text-red-700 border border-red-200/80',
    destructive: 'bg-red-50 text-red-700 border border-red-200/80',
    info: 'bg-sky-50 text-sky-700 border border-sky-200/80',
    outline: 'border border-slate-200 text-slate-700 bg-white',
  };

  const sizeStyles = {
    sm: 'px-2.5 py-0.5 text-[11px]',
    md: 'px-2.5 py-0.5 text-xs',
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
