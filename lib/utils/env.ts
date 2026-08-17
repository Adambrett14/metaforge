/**
 * lib/utils/env.ts
 *
 * Server-side environment validation.
 * Call these functions from API routes — never from client components.
 * Never expose env values to the client.
 */

export type ProviderEnvStatus = {
  configured: boolean;
  missing: string[];
};

/** Validates that all required watsonx env vars are present. */
export function validateWatsonxEnv(): ProviderEnvStatus {
  const required = [
    'WATSONX_API_KEY',
    'WATSONX_PROJECT_ID',
    'WATSONX_URL',
    'WATSONX_MODEL_ID',
  ] as const;

  const missing = required.filter((k) => !process.env[k]);
  return { configured: missing.length === 0, missing };
}

/** Validates that all required Poe env vars are present. */
export function validatePoeEnv(): ProviderEnvStatus {
  const required = ['POE_API_KEY'] as const;
  const missing = required.filter((k) => !process.env[k]);
  return { configured: missing.length === 0, missing };
}

/**
 * Returns a safe summary of which providers are configured.
 * Never returns actual values — only key names of what is missing.
 */
export function getEnvSummary() {
  return {
    defaultProvider: process.env.DEFAULT_PROVIDER ?? 'dry_run',
    watsonx: validateWatsonxEnv(),
    poe: validatePoeEnv(),
  };
}

// ── Per-provider model resolver ───────────────────────────────────────────────

import type { ProviderName } from '@/lib/providers/types';

/**
 * Returns the correct model identifier for the given usage role and provider.
 * Falls back to MODEL_NAME (general fallback) then 'default'.
 * Never reads or returns API keys — only model name strings.
 */
export function resolveModel(
  role: 'scoper' | 'compiler' | 'testbench',
  provider: ProviderName
): string {
  if (provider === 'dry_run' || provider === 'other') return 'dry-run-v1';

  if (provider === 'poe') {
    if (role === 'scoper')    return process.env.POE_MODEL_SCOPER    ?? process.env.MODEL_NAME ?? 'default';
    if (role === 'compiler')  return process.env.POE_MODEL_COMPILER  ?? process.env.MODEL_NAME ?? 'default';
    if (role === 'testbench') return process.env.POE_MODEL_TESTBENCH ?? process.env.MODEL_NAME ?? 'default';
  }

  if (provider === 'watsonx') {
    // watsonx uses a single model ID for all roles
    return process.env.WATSONX_MODEL_ID ?? 'default';
  }

  return process.env.MODEL_NAME ?? 'default';
}
