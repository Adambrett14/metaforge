/**
 * lib/providers/poe.ts
 *
 * Poe API provider — development / fallback.
 *
 * Poe exposes an OpenAI-compatible API:
 *   Base URL: https://api.poe.com/v1  (or POE_BASE_URL env override)
 *   Endpoint: POST /chat/completions
 *   Auth:     Authorization: Bearer <POE_API_KEY>
 *   Docs:     https://creator.poe.com/docs/external-applications/openai-compatible-api
 *
 * Model names use Poe's bot name format (e.g. "Claude-Opus-4.8", "GPT-4o-mini").
 * Set POE_MODEL_SCOPER / POE_MODEL_COMPILER / POE_MODEL_TESTBENCH in .env.local,
 * or MODEL_NAME as a general fallback.
 *
 * [VERIFY] model names, points cost, rate limits, and ToS against Poe account.
 * [VERIFY] whether Poe is explicitly allowed as a runtime provider under contest rules.
 */

import type { ProviderClient, ProviderRequest, ProviderResponse } from './types';
import { makeMetadata } from '@/lib/utils/metadata';
import { makeSafeProviderError } from '@/lib/utils/errors';

// ── Env helpers (server-only — never called client-side) ──────────────────────

function getPoeConfig() {
  return {
    apiKey: process.env.POE_API_KEY ?? '',
    baseUrl: (process.env.POE_BASE_URL ?? 'https://api.poe.com/v1').replace(/\/$/, ''),
  };
}

export const poeProvider: ProviderClient = {
  name: 'poe',

  isConfigured() {
    return getPoeConfig().apiKey.length > 0;
  },

  async call(req: ProviderRequest): Promise<ProviderResponse> {
    const { apiKey, baseUrl } = getPoeConfig();

    if (!apiKey) {
      throw makeSafeProviderError({
        type: 'missing_config',
        provider: 'poe',
        model: req.model,
        user_message: 'Poe provider is not configured. Add POE_API_KEY to .env.local.',
        developer_details: 'POE_API_KEY is empty.',
        retryable: false,
      });
    }

    // ── Build messages array ─────────────────────────────────────────────────
    // Prepend system instruction as a system-role message if present.
    const messages = req.system
      ? [{ role: 'system' as const, content: req.system }, ...req.messages]
      : req.messages;

    // ── HTTP call ─────────────────────────────────────────────────────────────
    let httpResponse: Response;
    try {
      httpResponse = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ model: req.model, messages }),
      });
    } catch (networkErr) {
      throw makeSafeProviderError({
        type: 'provider_unavailable',
        provider: 'poe',
        model: req.model,
        user_message: 'Could not reach the Poe API. Check your network connection.',
        developer_details: `fetch failed: ${networkErr instanceof Error ? networkErr.message : 'unknown network error'}`,
        retryable: true,
      });
    }

    // ── Map HTTP error statuses ───────────────────────────────────────────────
    if (!httpResponse.ok) {
      // Read body safely — never re-surface raw body to avoid leaking keys.
      let safeDetail = `HTTP ${httpResponse.status}`;
      try {
        const errBody = await httpResponse.json() as Record<string, unknown>;
        const errMsg = (errBody?.error as Record<string,unknown>)?.message ?? errBody?.message;
        if (typeof errMsg === 'string') {
          // Redact anything that looks like a credential
          safeDetail = errMsg.replace(/[A-Za-z0-9+/=_-]{32,}/g, '[REDACTED]').slice(0, 200);
        }
      } catch { /* ignore parse failure */ }

      const type =
        httpResponse.status === 401 || httpResponse.status === 403 ? 'auth_failed'
        : httpResponse.status === 429 ? 'rate_limited'
        : httpResponse.status >= 500 ? 'provider_unavailable'
        : 'unknown';

      throw makeSafeProviderError({
        type,
        provider: 'poe',
        model: req.model,
        user_message:
          type === 'auth_failed' ? 'Poe authentication failed. Check your POE_API_KEY.'
          : type === 'rate_limited' ? 'Poe rate limit reached. Wait a moment and try again.'
          : type === 'provider_unavailable' ? 'Poe is temporarily unavailable. Try again shortly.'
          : 'Poe returned an unexpected error.',
        developer_details: safeDetail,
        retryable: type !== 'auth_failed',
      });
    }

    // ── Parse success response ────────────────────────────────────────────────
    let data: Record<string, unknown>;
    try {
      data = await httpResponse.json() as Record<string, unknown>;
    } catch {
      throw makeSafeProviderError({
        type: 'invalid_response',
        provider: 'poe',
        model: req.model,
        user_message: 'Poe returned a response that could not be parsed.',
        developer_details: 'Response JSON parse failed on a 2xx status.',
        retryable: true,
      });
    }

    const text = (
      (data?.choices as Array<Record<string, unknown>>)?.[0]
        ?.message as Record<string, unknown>
    )?.content;

    if (typeof text !== 'string' || text.length === 0) {
      throw makeSafeProviderError({
        type: 'invalid_response',
        provider: 'poe',
        model: req.model,
        user_message: 'Poe returned an empty or unexpected response shape.',
        developer_details: `choices[0].message.content missing or empty. Keys: ${Object.keys(data).join(', ')}`,
        retryable: true,
      });
    }

    return {
      text,
      metadata: makeMetadata('poe', req.model, true, {
        base_url_label: 'api.poe.com',
      }),
    };
  },
};
