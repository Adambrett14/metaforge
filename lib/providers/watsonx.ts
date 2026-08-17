/**
 * lib/providers/watsonx.ts
 *
 * watsonx / IBM Granite provider — preferred IBM demo path.
 *
 * Auth:  POST https://iam.cloud.ibm.com/identity/token (IAM token exchange)
 * Chat:  POST ${WATSONX_URL}/ml/v1/text/chat?version=2024-10-08
 *
 * SECURITY RULES (enforced here):
 * - WATSONX_API_KEY and bearer tokens are NEVER logged or returned to the client.
 * - Error responses contain only: type, provider, model, http_status, ibm_code,
 *   short ibm_message, and retryable flag.
 * - Raw HTTP responses are read once and discarded — never stored in logs.
 */

import type { ProviderClient, ProviderRequest, ProviderResponse } from './types';
import { makeMetadata } from '@/lib/utils/metadata';
import { makeSafeProviderError } from '@/lib/utils/errors';

// ── Env helpers (server-only) ─────────────────────────────────────────────────

function getWatsonxConfig() {
  return {
    apiKey:    process.env.WATSONX_API_KEY    ?? '',
    projectId: process.env.WATSONX_PROJECT_ID ?? '',
    url:       (process.env.WATSONX_URL       ?? '').replace(/\/$/, ''),
    authUrl:   (process.env.WATSONX_AUTH_URL  ?? 'https://iam.cloud.ibm.com/identity/token').replace(/\/$/, ''),
    modelId:   process.env.WATSONX_MODEL_ID   ?? '',
  };
}

// ── IAM token exchange ────────────────────────────────────────────────────────

/** Returns a short-lived IAM bearer token. Never logs or returns the token. */
async function getIAMToken(apiKey: string, authUrl: string): Promise<string> {
  let res: Response;
  try {
    res = await fetch(authUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=urn:ibm:params:oauth:grant-type:apikey&apikey=${encodeURIComponent(apiKey)}`,
    });
  } catch (networkErr) {
    throw makeSafeProviderError({
      type: 'provider_unavailable',
      provider: 'watsonx',
      model: undefined,
      user_message: 'Could not reach IBM IAM to authenticate. Check network or WATSONX_AUTH_URL.',
      developer_details: `IAM fetch failed: ${networkErr instanceof Error ? networkErr.message : 'network error'}`,
      retryable: true,
    });
  }

  if (!res.ok) {
    throw makeSafeProviderError({
      type: 'auth_failed',
      provider: 'watsonx',
      model: undefined,
      user_message: `IBM IAM authentication failed (HTTP ${res.status}). Check WATSONX_API_KEY.`,
      developer_details: `IAM HTTP ${res.status}`,
      retryable: false,
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await res.json() as Record<string, unknown>;
  } catch {
    throw makeSafeProviderError({
      type: 'auth_failed',
      provider: 'watsonx',
      model: undefined,
      user_message: 'IBM IAM returned an unreadable response.',
      developer_details: 'IAM response JSON parse failed.',
      retryable: true,
    });
  }

  const token = body?.access_token;
  if (typeof token !== 'string' || token.length === 0) {
    throw makeSafeProviderError({
      type: 'auth_failed',
      provider: 'watsonx',
      model: undefined,
      user_message: 'IBM IAM did not return an access token.',
      developer_details: 'access_token missing from IAM response.',
      retryable: false,
    });
  }

  return token;
}

// ── Provider client ───────────────────────────────────────────────────────────

export const watsonxProvider: ProviderClient = {
  name: 'watsonx',

  isConfigured() {
    const { apiKey, projectId, url, modelId } = getWatsonxConfig();
    return apiKey.length > 0 && projectId.length > 0 && url.length > 0 && modelId.length > 0;
  },

  async call(req: ProviderRequest): Promise<ProviderResponse> {
    const cfg = getWatsonxConfig();

    if (!cfg.apiKey || !cfg.projectId || !cfg.url || !cfg.modelId) {
      throw makeSafeProviderError({
        type: 'missing_config',
        provider: 'watsonx',
        model: req.model,
        user_message:
          'watsonx is not fully configured. Ensure WATSONX_API_KEY, WATSONX_PROJECT_ID, WATSONX_URL, and WATSONX_MODEL_ID are set in .env.local.',
        developer_details:
          'One or more required watsonx env vars are missing.',
        retryable: false,
      });
    }

    // ── 1. IAM token exchange ─────────────────────────────────────────────────
    const token = await getIAMToken(cfg.apiKey, cfg.authUrl);

    // ── 2. Build chat messages ────────────────────────────────────────────────
    // watsonx chat API supports system role directly.
    // For Scoper/Compiler the entire prompt arrives as req.messages[0].content (user role).
    // For Test Bench, req.system is the compiled system prompt.
    const messages: Array<{ role: string; content: string | Array<{type: string; text: string}> }> = [];

    if (req.system) {
      messages.push({ role: 'system', content: req.system });
    }

    for (const msg of req.messages) {
      if (msg.role === 'user') {
        // watsonx chat API expects content as array of {type, text} for user messages
        messages.push({
          role: 'user',
          content: [{ type: 'text', text: msg.content }],
        });
      } else {
        // system and assistant messages use plain string content
        messages.push({ role: msg.role, content: msg.content });
      }
    }

    // ── 3. POST to watsonx chat endpoint ──────────────────────────────────────
    const endpoint = `${cfg.url}/ml/v1/text/chat?version=2024-10-08`;

    let httpRes: Response;
    try {
      httpRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          model_id:   cfg.modelId,
          project_id: cfg.projectId,
          messages,
          max_tokens: 1200,
          time_limit: 30000,
        }),
      });
    } catch (networkErr) {
      throw makeSafeProviderError({
        type: 'provider_unavailable',
        provider: 'watsonx',
        model: cfg.modelId,
        user_message: 'Could not reach the watsonx API. Check WATSONX_URL and network.',
        developer_details: `fetch failed: ${networkErr instanceof Error ? networkErr.message : 'network error'}`,
        retryable: true,
      });
    }

    // ── 4. Handle HTTP errors ─────────────────────────────────────────────────
    if (!httpRes.ok) {
      // Read body for IBM error details — scrub before surfacing.
      let ibmCode  = '';
      let ibmMsg   = '';
      try {
        const errBody = await httpRes.json() as Record<string, unknown>;
        // IBM error shape: { errors: [{code, message}] } or { error: string }
        const errors = errBody?.errors as Array<Record<string,string>> | undefined;
        if (Array.isArray(errors) && errors.length > 0) {
          ibmCode = String(errors[0]?.code ?? '');
          ibmMsg  = String(errors[0]?.message ?? '').slice(0, 200);
        } else if (typeof errBody?.error === 'string') {
          ibmMsg = errBody.error.slice(0, 200);
        }
      } catch { /* ignore — body unreadable */ }

      const type =
        httpRes.status === 401 || httpRes.status === 403 ? 'auth_failed'
        : httpRes.status === 429                         ? 'rate_limited'
        : httpRes.status >= 500                          ? 'provider_unavailable'
        : 'unknown';

      const userMsg =
        type === 'auth_failed'        ? `watsonx authentication failed (HTTP ${httpRes.status}). Check WATSONX_API_KEY and WATSONX_PROJECT_ID.`
        : type === 'rate_limited'     ? 'watsonx rate limit reached. Wait a moment and retry.'
        : type === 'provider_unavailable' ? `watsonx is temporarily unavailable (HTTP ${httpRes.status}).`
        : ibmMsg
          ? `watsonx error${ibmCode ? ` [${ibmCode}]` : ''}: ${ibmMsg}`
          : `watsonx returned HTTP ${httpRes.status}.`;

      throw makeSafeProviderError({
        type,
        provider: 'watsonx',
        model: cfg.modelId,
        user_message: userMsg,
        developer_details: `HTTP ${httpRes.status}${ibmCode ? ` code=${ibmCode}` : ''}${ibmMsg ? ` msg=${ibmMsg}` : ''}`,
        retryable: type !== 'auth_failed',
      });
    }

    // ── 5. Parse success response ─────────────────────────────────────────────
    let data: Record<string, unknown>;
    try {
      data = await httpRes.json() as Record<string, unknown>;
    } catch {
      throw makeSafeProviderError({
        type: 'invalid_response',
        provider: 'watsonx',
        model: cfg.modelId,
        user_message: 'watsonx returned a response that could not be parsed.',
        developer_details: 'Response JSON parse failed on a 2xx status.',
        retryable: true,
      });
    }

    // watsonx chat response: { choices: [{ message: { content: string } }] }
    const text = (
      (data?.choices as Array<Record<string, unknown>>)?.[0]
        ?.message as Record<string, unknown>
    )?.content;

    if (typeof text !== 'string' || text.length === 0) {
      throw makeSafeProviderError({
        type: 'invalid_response',
        provider: 'watsonx',
        model: cfg.modelId,
        user_message: 'watsonx returned an empty or unexpected response shape.',
        developer_details: `choices[0].message.content missing or empty. Top-level keys: ${Object.keys(data).join(', ')}`,
        retryable: true,
      });
    }

    return {
      text,
      metadata: makeMetadata('watsonx', cfg.modelId, true, {
        base_url_label: new URL(cfg.url).hostname,
      }),
    };
  },
};
