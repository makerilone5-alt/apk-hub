import type { ReactNode } from 'react';

export type BadgeVariant = 'success' | 'primary' | 'neutral' | 'warning' | 'error' | 'mono';

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-success-bg text-accent-dark font-label text-label-sm',
  primary: 'bg-primary-soft text-primary font-label text-label-sm',
  neutral: 'bg-surface-container text-text-secondary font-label text-label-sm',
  warning: 'bg-warning-bg text-warning font-label text-label-sm',
  error: 'bg-error-bg text-error font-label text-label-sm',
  mono: 'bg-surface-container text-text-primary font-mono text-mono-sm',
};

export function Badge({ variant = 'neutral', className = '', children }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full ${variantClasses[variant]} ${className}`}>
      {children}
    </span>
  );
}
