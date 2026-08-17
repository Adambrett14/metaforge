/**
 * components/ui/Badge.tsx
 * Shared badge/pill primitive.
 * Variants: neutral | blueprint | amber | success | danger | dry-run | outline
 */

import * as React from 'react';

type BadgeVariant = 'neutral' | 'blueprint' | 'amber' | 'success' | 'danger' | 'dry-run' | 'outline';

interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}

const DOT_COLORS: Record<BadgeVariant, string> = {
  neutral: 'bg-ink-muted',
  blueprint: 'bg-blueprint',
  amber: 'bg-forge-amber',
  success: 'bg-success',
  danger: 'bg-danger',
  'dry-run': 'bg-forge-amber',
  outline: 'bg-ink-muted',
};

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-muted text-ink-secondary border border-border-soft',
  blueprint: 'bg-blueprint-soft text-blueprint border border-blueprint/20',
  amber: 'bg-amber-50 text-amber-700 border border-amber-200',
  success: 'bg-green-50 text-green-700 border border-green-200',
  danger: 'bg-red-50 text-red-700 border border-red-200',
  'dry-run': 'bg-amber-50 text-amber-800 border border-amber-300 font-semibold',
  outline: 'bg-transparent text-ink-secondary border border-border-default',
};

export function Badge({ variant = 'neutral', dot = false, children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 h-6 px-2 rounded-full text-xs font-medium ${VARIANTS[variant]} ${className}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`inline-block h-1.5 w-1.5 rounded-full flex-shrink-0 ${DOT_COLORS[variant]}`}
        />
      )}
      {children}
    </span>
  );
}

export default Badge;
