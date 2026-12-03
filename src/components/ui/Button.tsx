import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'danger' | 'danger-outline' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary hover:bg-primary-dark text-on-primary',
  accent: 'bg-accent-dark hover:bg-accent text-on-primary',
  secondary: 'bg-surface hover:bg-surface-dim text-text-primary border border-border',
  danger: 'bg-error hover:opacity-90 text-on-primary',
  'danger-outline': 'border border-error text-error hover:bg-error-bg bg-surface',
  ghost: 'text-text-secondary hover:bg-surface-dim hover:text-text-primary bg-transparent',
};

export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-sm px-4 py-2.5 rounded-lg font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${variantClasses[variant]} ${className}`}
      {...rest}
    >
      {loading && <Spinner size={16} />}
      {children}
    </button>
  );
}
