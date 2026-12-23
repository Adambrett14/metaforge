'use client';

/**
 * components/layout/Nav.tsx
 * Top navigation — 56px height, Sunset Arcane Forge theme.
 * Translucent fog-white background, backdrop blur, lavender border-bottom,
 * active underline gradient rose→peach, plum logo text.
 */

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useProviderSession } from '@/components/providers/ProviderSession';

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
  const { hasKey, setKey } = useProviderSession();

  function resetDemo() {
    setKey('');
    SESSION_KEYS.forEach((k) => {
      try { sessionStorage.removeItem(k); } catch { /* */ }
    });
    router.push('/intake');
  }

  return (
    <nav
      className="md:h-14 sticky top-0 z-10"
      style={{
        background: 'rgba(255, 249, 252, 0.82)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid #E9D7F5',
      }}
    >
      <div className="max-w-shell mx-auto px-4 md:px-6 h-full flex flex-wrap items-center justify-between gap-1 py-2 md:py-0">

        {/* Logo */}
        <Link
          href="/"
          className="font-bold text-sm tracking-tight transition-opacity hover:opacity-80"
          style={{ color: '#3B245C' }}
        >
          MetaForge
        </Link>

        {/* Links + reset */}
        <div className="flex flex-wrap items-center justify-between gap-1 w-full md:w-auto">
          {NAV_LINKS.map(({ href, label }) => {
            const isActive = pathname === href || (href !== '/' && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={`
                  relative px-1 sm:px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors rounded
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring
                  ${isActive
                    ? 'text-deep-plum'
                    : 'text-ink-muted hover:text-ink hover:bg-surface-muted'
                  }
                `}
              >
                {label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-[-1px] left-0 right-0 h-0.5 rounded-full"
                    style={{ background: 'linear-gradient(90deg, #D96BAF 0%, #F6A98F 100%)' }}
                  />
                )}
              </Link>
            );
          })}

          <span className="hidden md:block ml-3 w-px h-4 bg-border-soft" aria-hidden="true" />

          {hasKey && (pathname === '/' || pathname === '/export') && (
            <button
              type="button"
              onClick={() => setKey('')}
              className="text-xs font-semibold text-ink-secondary px-2 py-1 hover:underline"
            >
              Disconnect OpenAI
            </button>
          )}
          <button
            onClick={resetDemo}
            title="Clear the current project and disconnect your OpenAI key"
            className="md:ml-2 text-xs text-ink-muted hover:text-ink px-1 md:px-2 py-1 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            Reset Demo
          </button>
        </div>
      </div>
    </nav>
  );
}
