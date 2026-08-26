'use client';

/**
 * components/ui/Collapsible.tsx
 * Shared collapsible/accordion — Sunset Arcane Forge theme.
 * Soft glass panel surface with lavender borders.
 */

import * as React from 'react';

interface CollapsibleProps {
  title: string;
  count?: number;
  description?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Collapsible({
  title,
  count,
  description,
  defaultOpen = false,
  children,
  className = '',
}: CollapsibleProps) {
  return (
    <details
      open={defaultOpen}
      className={`group border border-border-soft rounded-lg overflow-hidden ${className}`}
      style={{ background: 'rgba(255,249,252,0.80)', backdropFilter: 'blur(4px)' }}
    >
      <summary className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer select-none list-none hover:bg-surface-muted transition-colors">
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-semibold text-ink">{title}</span>
          {description && (
            <span className="text-xs text-ink-muted mt-0.5">{description}</span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {count !== undefined && (
            <span className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 rounded-full bg-blueprint-soft text-xs font-medium text-ink-secondary">
              {count}
            </span>
          )}
          {/* Chevron — rotates when open via CSS group selector */}
          <svg
            aria-hidden="true"
            className="h-4 w-4 text-ink-muted transition-transform duration-150 group-open:rotate-180"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </summary>
      <div className="border-t border-border-soft px-4 py-4 text-sm text-ink" style={{ background: '#FFF9FC' }}>
        {children}
      </div>
    </details>
  );
}

export default Collapsible;
