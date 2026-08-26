/**
 * components/ui/Badge.tsx
 * Shared badge/pill primitive — Sunset Arcane Forge theme.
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
  blueprint: 'bg-royal-violet',
  amber: 'bg-sunset-peach',
  success: 'bg-success',
  danger: 'bg-danger',
  'dry-run': 'bg-sunset-peach',
  outline: 'bg-ink-muted',
};

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-muted text-ink-muted border border-border-soft',
  blueprint: 'bg-blueprint-soft text-royal-violet border border-border-default',
  amber: 'bg-mist-pink text-rose-glow border border-rose-glow/30',
  success: 'bg-green-50 text-green-700 border border-green-200',
  danger: 'bg-red-50 text-red-700 border border-red-200',
  'dry-run': 'bg-mist-pink text-sunset-peach border border-sunset-peach/40 font-semibold',
  outline: 'bg-transparent text-ink-muted border border-border-default',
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
