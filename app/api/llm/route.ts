/**
 * app/api/llm/route.ts
 *
 * POST /api/llm
 *
 * General LLM proxy — routes to configured provider.
 * Used by M3 Test Bench live chat. Scoper and Compiler call domain functions directly.
 * Never returns API keys or raw error details.
 *
 * ── Expected request shape (Test Bench) ──────────────────────────────────────
 * {
 *   "provider":  "poe" | "watsonx" | "dry_run",
 *   "model":     "Claude-Opus-4.8",            // resolved by client from provider-status
 *   "system":    "<compiled system_prompt>",   // the full CompiledPromptPackage.system_prompt
 *   "messages":  [{ "role": "user", "content": "..." }]
 * }
 *
 * ── Expected response shape ───────────────────────────────────────────────────
 * {
 *   "text": "...",
 *   "metadata": {
 *     "provider":       "poe",
 *     "model":          "Claude-Opus-4.8",
 *     "timestamp":      "2026-08-...",
 *     "success":        true,
 *     "base_url_label": "api.poe.com"   // human label only — never the actual URL with key
 *   }
 * }
 * On provider error: { "error": { type, provider, user_message, retryable } }
 *
 * ── Transcript metadata the Test Bench client MUST store per CHP §3 ──────────
 * - provider       — from metadata.provider
 * - model          — from metadata.model
 * - timestamp      — from metadata.timestamp
 * - prompt_version — passed by client from CompiledPromptPackage.prompt_version
 * - run_type       — "poe" | "watsonx" | "dry_run" | "other"
 * - success        — from metadata.success
 * - error_code     — from metadata.error_code if present
 */

import { NextRequest, NextResponse } from 'next/server';
import { getProvider } from '@/lib/providers/registry';
import { normalizeUnknownError } from '@/lib/utils/errors';
import { resolveModel } from '@/lib/utils/env';
import type { ProviderName, ProviderMessage } from '@/lib/providers/types';

export const runtime = 'nodejs';

const VALID_PROVIDERS: ProviderName[] = ['poe', 'watsonx', 'dry_run', 'other'];

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { provider: providerName, system, messages } = body as {
    provider?: string;
    model?: string; // ignored — model resolved server-side via resolveModel()
    system?: string;
    messages?: ProviderMessage[];
  };

  if (!providerName || !VALID_PROVIDERS.includes(providerName as ProviderName)) {
    return NextResponse.json(
      { error: `Invalid provider. Must be one of: ${VALID_PROVIDERS.join(', ')}` },
      { status: 400 }
    );
  }

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json(
      { error: 'messages must be a non-empty array.' },
      { status: 400 }
    );
  }

  // Always resolve model server-side via resolveModel() — reads the correct env var
  // per provider (MODEL_NAME → POE_MODEL_TESTBENCH → WATSONX_MODEL_ID etc.).
  // Client-supplied model hint is intentionally ignored to prevent sentinel strings
  // from being forwarded to the provider API.
  const resolvedModel = resolveModel('testbench', providerName as ProviderName);
  const provider = getProvider(providerName as ProviderName);

  try {
    const response = await provider.call({
      provider: providerName as ProviderName,
      model: resolvedModel,
      system,
      messages,
    });

    return NextResponse.json({
      text: response.text,
      metadata: response.metadata,
    });
  } catch (err) {
    const normalized = normalizeUnknownError(err, providerName as ProviderName, resolvedModel);
    return NextResponse.json({ error: normalized }, { status: 200 });
  }
}
