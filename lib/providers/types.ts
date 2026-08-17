/**
 * lib/providers/types.ts
 *
 * Normalized provider contract for MetaForge.
 * All LLM providers (Poe, watsonx, dry-run) conform to this shape.
 * UI and domain logic never import provider-specific clients directly —
 * they go through the registry.
 */

// ── Provider identity ─────────────────────────────────────────────────────────

export type ProviderName = 'poe' | 'watsonx' | 'dry_run' | 'other';

// ── Request / Response ────────────────────────────────────────────────────────

export interface ProviderMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ProviderRequest {
  /** Optional system instruction (loaded from compiled prompt). */
  system?: string;
  messages: ProviderMessage[];
  /** Model identifier — must match the provider's expected format. */
  model: string;
  provider: ProviderName;
}

export interface ProviderResponse {
  text: string;
  metadata: ProviderMetadata;
}

// ── Metadata (attached to every response and transcript entry) ───────────────

export interface ProviderMetadata {
  provider: ProviderName;
  model: string;
  /**
   * Human-readable label for the base URL.
   * NEVER include the actual key or full URL with credentials.
   */
  base_url_label?: string;
  timestamp: string;
  success: boolean;
  error_code?: string;
}

// ── Errors ────────────────────────────────────────────────────────────────────

export type ProviderErrorType =
  | 'missing_config'
  | 'auth_failed'
  | 'rate_limited'
  | 'provider_unavailable'
  | 'invalid_response'
  | 'unknown';

export interface ProviderError {
  type: ProviderErrorType;
  provider: ProviderName;
  model?: string;
  /** Safe message suitable for display to the user — no secrets. */
  user_message: string;
  /** Safe details for developer logging — no API keys, no raw request dumps. */
  developer_details: string;
  retryable: boolean;
}

// ── Provider client interface ─────────────────────────────────────────────────

export interface ProviderClient {
  name: ProviderName;
  /** Returns true if all required env vars for this provider are set. */
  isConfigured: () => boolean;
  /** Execute a chat completion call. */
  call: (req: ProviderRequest) => Promise<ProviderResponse>;
}
