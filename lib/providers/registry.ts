/**
 * lib/providers/registry.ts
 *
 * Provider registry — single access point for all provider clients.
 * UI and domain logic call getProvider() or listConfiguredProviders()
 * instead of importing individual provider files.
 */

import type { ProviderClient, ProviderName } from './types';
import { dryRunProvider } from './dry-run';
import { poeProvider } from './poe';
import { watsonxProvider } from './watsonx';

// ── Registry map ──────────────────────────────────────────────────────────────

const PROVIDERS: Record<ProviderName, ProviderClient> = {
  dry_run: dryRunProvider,
  poe: poeProvider,
  watsonx: watsonxProvider,
  // 'other' is a type sentinel — not a real runtime provider in v1.
  other: dryRunProvider,
};

/**
 * Returns the provider client for the given name.
 * Falls back to dry_run if the requested provider is unknown.
 */
export function getProvider(name: ProviderName): ProviderClient {
  return PROVIDERS[name] ?? dryRunProvider;
}

/**
 * Returns the default provider based on DEFAULT_PROVIDER env var.
 * If DEFAULT_PROVIDER is unset, auto-selects the first configured real provider
 * (watsonx preferred, then poe). Falls back to dry_run only if no real provider
 * is configured.
 *
 * This prevents the fixture/dry-run path from silently activating when a real
 * provider's credentials are present but DEFAULT_PROVIDER was never set.
 */
export function getDefaultProvider(): ProviderClient {
  const explicit = process.env.DEFAULT_PROVIDER as ProviderName | undefined;

  // If explicitly set, honour it exactly — including explicit 'dry_run'.
  if (explicit && explicit.length > 0) {
    return getProvider(explicit);
  }

  // Auto-select: prefer watsonx, then poe, then dry_run.
  if (watsonxProvider.isConfigured()) return watsonxProvider;
  if (poeProvider.isConfigured()) return poeProvider;
  return dryRunProvider;
}

/**
 * Returns the configuration status of all providers.
 * Safe to surface in UI — no secrets, just pass/fail per provider.
 */
export function listConfiguredProviders(): Array<{
  name: ProviderName;
  configured: boolean;
  label: string;
}> {
  return [
    {
      name: 'watsonx',
      configured: watsonxProvider.isConfigured(),
      label: 'watsonx / IBM Granite (preferred)',
    },
    {
      name: 'poe',
      configured: poeProvider.isConfigured(),
      label: 'Poe (development / fallback)',
    },
    {
      name: 'dry_run',
      configured: true,
      label: 'Dry Run — UI testing only (no real AI)',
    },
  ];
}
