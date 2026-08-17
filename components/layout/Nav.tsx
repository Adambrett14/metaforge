'use client';

/**
 * components/layout/Nav.tsx
 * Top navigation — 56px height, active page underline, blueprint accent,
 * Reset Demo demoted to tertiary weight.
 */

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

const SESSION_KEYS = [
  'metaforge_intake',
  'metaforge_brief',
  'metaforge_scope_meta',
  'metaforge_dialect',
  'metaforge_compiled',
  'metaforge_transcript',
];

const NAV_LINKS = [
  { href: '/intake', label: 'Intake' },
  { href: '/forge', label: 'Forge' },
  { href: '/test-bench', label: 'Test Bench' },
  { href: '/export', label: 'Export' },
];

export default function Nav() {
  const router = useRouter();
  const pathname = usePathname();

  function resetDemo() {
    SESSION_KEYS.forEach((k) => {
      try { sessionStorage.removeItem(k); } catch { /* */ }
    });
    router.push('/intake');
  }

  return (
    <nav className="h-14 border-b border-border-soft bg-surface sticky top-0 z-10">
      <div className="max-w-shell mx-auto px-6 h-full flex items-center justify-between">

        {/* Logo */}
        <Link
          href="/"
          className="font-semibold text-sm text-ink tracking-tight hover:text-blueprint transition-colors"
        >
          MetaForge
        </Link>

        {/* Links + reset */}
        <div className="flex items-center gap-1">
          {NAV_LINKS.map(({ href, label }) => {
            const isActive = pathname === href || (href !== '/' && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={`
                  relative px-3 py-1.5 text-sm font-medium transition-colors rounded
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring
                  ${isActive
                    ? 'text-ink after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-0.5 after:bg-blueprint after:rounded-full'
                    : 'text-ink-secondary hover:text-ink hover:bg-base'
                  }
                `}
              >
                {label}
              </Link>
            );
          })}

          <span className="ml-3 w-px h-4 bg-border-soft" aria-hidden="true" />

          <button
            onClick={resetDemo}
            title="Clear all session data and return to Intake"
            className="ml-2 text-xs text-ink-muted hover:text-ink-secondary px-2 py-1 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            Reset Demo
          </button>
        </div>
      </div>
    </nav>
  );
}
