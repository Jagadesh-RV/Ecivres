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
    primary: 'bg-role-accent text-role-on-accent border border-role-accent',
    default: 'bg-role-soft text-role-deep border border-role-accent/25',
    secondary: 'bg-secondary text-text-secondary border border-border',
    success: 'bg-[var(--status-success-soft)] text-[var(--status-success)] border border-[var(--status-success)]/30',
    warning: 'bg-[var(--status-warning-soft)] text-[var(--status-warning)] border border-[var(--status-warning)]/30',
    danger: 'bg-[var(--status-error-soft)] text-[var(--status-error)] border border-[var(--status-error)]/30',
    destructive: 'bg-[var(--status-error-soft)] text-[var(--status-error)] border border-[var(--status-error)]/30',
    info: 'bg-[var(--status-info-soft)] text-[var(--status-info)] border border-[var(--status-info)]/30',
    outline: 'border border-border-strong text-foreground bg-surface',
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
