'use client';

/**
 * components/test-bench/ProviderSelector.tsx
 *
 * Fetches /api/provider-status and renders a radio group for provider selection.
 * - Configured providers: enabled.
 * - Unconfigured providers: disabled, shows missing env var names (never values).
 * - dry_run: always enabled, always labeled "Dry Run — No LLM / Not real AI".
 *
 * Visual redesign: Sub-Task 7 — token classes replacing hardcoded hex.
 * Logic unchanged.
 */

import { useEffect, useState } from 'react';
import type { ProviderName } from '@/lib/providers/types';

interface ProviderEntry {
  name: ProviderName;
  configured: boolean;
  label: string;
  missing_vars: string[];
}

interface Props {
  onSelect: (provider: ProviderName, model: string) => void;
}

const PROVIDER_MODEL_ENV_HINT: Record<string, string> = {
  poe: 'MODEL_NAME or POE_MODEL_TESTBENCH',
  watsonx: 'WATSONX_MODEL_ID',
  dry_run: 'dry-run-v1',
};

export default function ProviderSelector({ onSelect }: Props) {
  const [providers, setProviders] = useState<ProviderEntry[]>([]);
  const [selected, setSelected] = useState<ProviderName>('dry_run');
  const [model, setModel] = useState<string>('dry-run-v1');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/provider-status')
      .then((r) => r.json())
      .then((data) => {
        const list = (data?.providers ?? []) as ProviderEntry[];
        const defaultName = (data?.default_provider ?? 'dry_run') as ProviderName;
        setProviders(list);
        setSelected(defaultName);
        const defaultEntry = list.find((p) => p.name === defaultName);
        if (defaultEntry) {
          const resolvedModel = resolveModelHint(defaultName);
          setModel(resolvedModel);
          onSelect(defaultName, resolvedModel);
        }
      })
      .catch(() => {
        setProviders([{ name: 'dry_run', configured: true, label: 'Dry Run — No LLM / Not real AI', missing_vars: [] }]);
        setSelected('dry_run');
        setModel('dry-run-v1');
        onSelect('dry_run', 'dry-run-v1');
      })
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function resolveModelHint(name: ProviderName): string {
    if (name === 'dry_run') return 'dry-run-v1';
    return PROVIDER_MODEL_ENV_HINT[name] ?? 'default';
  }

  function handleChange(name: ProviderName) {
    setSelected(name);
    const resolvedModel = resolveModelHint(name);
    setModel(resolvedModel);
    onSelect(name, resolvedModel);
  }

  if (loading) {
    return (
      <div className="text-xs text-ink-secondary py-2">Loading providers…</div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-ink-secondary uppercase tracking-wide">Provider</p>
      {providers.map((p) => {
        const isDryRun = p.name === 'dry_run';
        const isDisabled = !p.configured;
        const isSelected = selected === p.name;

        return (
          <label
            key={p.name}
            className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
              isDisabled
                ? 'opacity-50 cursor-not-allowed border-border-default bg-surface-muted'
                : isSelected
                ? 'border-blueprint bg-blueprint-soft'
                : 'border-border-default hover:border-blueprint'
            }`}
          >
            <input
              type="radio"
              name="provider"
              value={p.name}
              checked={isSelected}
              disabled={isDisabled}
              onChange={() => handleChange(p.name)}
              className="mt-0.5 accent-blueprint shrink-0"
            />
            <div className="min-w-0">
              <span className="text-sm font-medium text-ink">{p.label}</span>
              {isDryRun && (
                <span className="ml-2 text-xs bg-amber-100 text-amber-700 border border-amber-200 rounded px-1.5 py-0.5">
                  No LLM / Not real AI
                </span>
              )}
              {isDisabled && p.missing_vars.length > 0 && (
                <p className="text-xs text-ink-secondary mt-0.5">
                  Not configured — add to .env.local:{' '}
                  <code className="font-mono">{p.missing_vars.join(', ')}</code>
                </p>
              )}
            </div>
          </label>
        );
      })}
      {selected !== 'dry_run' && (
        <p className="text-xs text-ink-secondary mt-1">
          Model resolved from env: <code className="font-mono">{model}</code>
        </p>
      )}
    </div>
  );
}
