/**
 * lib/utils/errors.ts
 *
 * Provider error normalization utilities.
 * All provider errors must be scrubbed of secrets before being returned.
 */

import type { ProviderError, ProviderErrorType, ProviderName } from '@/lib/providers/types';

interface MakeErrorOptions {
  type: ProviderErrorType;
  provider: ProviderName;
  model?: string;
  user_message: string;
  developer_details: string;
  retryable: boolean;
}

/**
 * Creates a normalized ProviderError.
 * The caller is responsible for ensuring developer_details contains no API keys.
 */
export function makeSafeProviderError(opts: MakeErrorOptions): ProviderError {
  return {
    type: opts.type,
    provider: opts.provider,
    model: opts.model,
    user_message: opts.user_message,
    developer_details: opts.developer_details,
    retryable: opts.retryable,
  };
}

/**
 * Converts an unknown caught error into a safe ProviderError.
 * Strips anything that looks like a key or token.
 */
export function normalizeUnknownError(
  err: unknown,
  provider: ProviderName,
  model?: string
): ProviderError {
  const raw = err instanceof Error ? err.message : String(err);
  // Redact anything that could be a credential (long hex/base64 strings)
  const safe = raw.replace(/[A-Za-z0-9+/=_-]{32,}/g, '[REDACTED]');

  return makeSafeProviderError({
    type: 'unknown',
    provider,
    model,
    user_message: 'An unexpected error occurred with the AI provider. Please try again.',
    developer_details: `Normalized from unknown error: ${safe}`,
    retryable: true,
  });
}
