'use client';

/**
 * components/ui/Button.tsx
 * Shared button primitive. Variants: primary | secondary | ghost | link
 */

import * as React from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'link';
type Size = 'sm' | 'md';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const BASE =
  'inline-flex items-center justify-center font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:cursor-not-allowed select-none';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-primary text-white hover:bg-primary-hover disabled:bg-slate-300 disabled:text-ink-muted rounded-md',
  secondary:
    'bg-surface border border-border-default text-ink hover:bg-base disabled:opacity-50 rounded-md',
  ghost:
    'bg-transparent text-ink-secondary hover:text-ink hover:bg-base disabled:opacity-50 rounded-md',
  link: 'bg-transparent text-blueprint hover:underline disabled:opacity-50 font-medium p-0 h-auto min-h-[40px]',
};

const SIZES: Record<Size, string> = {
  md: 'h-11 px-[18px] text-sm',
  sm: 'h-8 px-3 text-xs',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  className = '',
  ...props
}: ButtonProps) {
  const sizeClass = variant === 'link' ? '' : SIZES[size];
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`${BASE} ${VARIANTS[variant]} ${sizeClass} ${className}`}
    >
      {loading ? (
        <>
          <span aria-hidden="true" className="mr-2 inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          <span>{children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

export default Button;
