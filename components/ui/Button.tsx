'use client';

/**
 * components/ui/Button.tsx
 * Shared button primitive — Sunset Arcane Forge theme.
 * Variants: primary | secondary | ghost | link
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
  'inline-flex items-center justify-center font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:cursor-not-allowed select-none';

const VARIANTS: Record<Variant, string> = {
  primary:
    'text-white disabled:opacity-50 rounded-md shadow-sm hover:-translate-y-px active:translate-y-0',
  secondary:
    'bg-fog-white border border-border-default text-deep-plum hover:bg-surface-muted disabled:opacity-50 rounded-md',
  ghost:
    'bg-transparent text-ink-muted hover:text-ink hover:bg-surface-muted disabled:opacity-50 rounded-md',
  link: 'bg-transparent text-blueprint hover:underline disabled:opacity-50 font-medium p-0 h-auto min-h-[40px]',
};

// Primary gradient + glow applied via style prop to avoid Tailwind purge issues
const PRIMARY_STYLE: React.CSSProperties = {
  background: 'linear-gradient(135deg, #5B2A86 0%, #3B245C 100%)',
  boxShadow: '0 2px 8px rgba(91, 42, 134, 0.30)',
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
  style,
  ...props
}: ButtonProps) {
  const sizeClass = variant === 'link' ? '' : SIZES[size];
  const extraStyle = variant === 'primary' ? { ...PRIMARY_STYLE, ...style } : style;
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading}
      style={extraStyle}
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
