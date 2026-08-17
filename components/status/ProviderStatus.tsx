/**
 * components/status/ProviderStatus.tsx
 * Server component — reads provider config status and renders the status strip.
 */

import { listConfiguredProviders } from '@/lib/providers/registry';

export default function ProviderStatus() {
  const providers = listConfiguredProviders();

  return (
    <div>
      <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-3">
        Provider Status
      </p>
      <ul className="space-y-2">
        {providers.map((p) => (
          <li key={p.name} className="flex items-center gap-2 text-sm">
            <span
              className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${
                p.configured ? 'bg-success' : 'bg-border-default'
              }`}
              aria-hidden="true"
            />
            <span className={p.configured ? 'text-ink font-medium' : 'text-ink-secondary'}>
              {p.label}
            </span>
            {!p.configured && (
              <span className="text-xs text-ink-muted">— not configured</span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-muted">
        Configure by copying{' '}
        <code className="bg-surface-muted px-1 rounded">.env.template</code> to{' '}
        <code className="bg-surface-muted px-1 rounded">.env.local</code>.
      </p>
    </div>
  );
}
