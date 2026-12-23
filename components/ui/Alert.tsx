/**
 * components/ui/Alert.tsx
 * Shared alert/banner primitive.
 * Variants: info | warning | error | dry-run
 */

import * as React from 'react';

type AlertVariant = 'info' | 'warning' | 'error' | 'dry-run';

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const VARIANTS: Record<AlertVariant, string> = {
  info: 'border-border-default bg-surface-muted text-ink-secondary',
  warning: 'border-amber-300 bg-amber-50 text-amber-800',
  error: 'border-red-200 bg-red-50 text-red-700',
  'dry-run': 'border-amber-300 bg-amber-50 text-amber-800',
};

const PREFIX: Record<AlertVariant, string> = {
  info: 'ℹ️',
  warning: '⚠️',
  error: '✕',
  'dry-run': '⚠️',
};

export function Alert({ variant = 'info', title, children, className = '' }: AlertProps) {
  const isDryRun = variant === 'dry-run';
  return (
    <div
      role="alert"
      className={`flex gap-2.5 rounded-md border px-4 py-3 text-sm ${VARIANTS[variant]} ${className}`}
    >
      <span aria-hidden="true" className="flex-shrink-0 mt-0.5">{PREFIX[variant]}</span>
      <div>
        {isDryRun && !title && (
          <p className="font-semibold">MeetingOps preview · No AI call</p>
        )}
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title || isDryRun ? 'mt-0.5 text-xs' : ''}>{children}</div>}
      </div>
    </div>
  );
}

export default Alert;
