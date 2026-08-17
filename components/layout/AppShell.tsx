/**
 * components/layout/AppShell.tsx
 * Wider 1120px max-width shell. Use inside <main> on every page.
 */

import * as React from 'react';

interface AppShellProps {
  children: React.ReactNode;
  className?: string;
}

export function AppShell({ children, className = '' }: AppShellProps) {
  return (
    <div className={`max-w-shell mx-auto px-6 ${className}`}>
      {children}
    </div>
  );
}

export default AppShell;
