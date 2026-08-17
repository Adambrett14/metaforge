/**
 * app/api/smoke/poe/route.ts
 *
 * GET /api/smoke/poe
 *
 * Attempts a minimal Poe hello-world call.
 * Returns pass/fail + metadata. Never leaks API keys or raw error details.
 *
 * [VERIFY] Poe endpoint, request shape, and model names before this can succeed.
 * See: https://creator.poe.com/docs/external-applications/openai-compatible-api
 */

import { NextResponse } from 'next/server';
import { poeProvider } from '@/lib/providers/poe';
import { validatePoeEnv } from '@/lib/utils/env';
import { normalizeUnknownError } from '@/lib/utils/errors';

export const runtime = 'nodejs';

export async function GET() {
  // ── Config check ────────────────────────────────────────────────────────────
  const envStatus = validatePoeEnv();
  if (!envStatus.configured) {
    return NextResponse.json(
      {
        ok: false,
        provider: 'poe',
        reason: 'Poe provider is not configured.',
        missing_vars: envStatus.missing,
        next_step: 'Add POE_API_KEY (and optionally POE_BASE_URL, POE_MODEL_*) to .env.local.',
      },
      { status: 200 } // 200 not 401 — this is a config status endpoint, not an auth gate
    );
  }

  // ── Smoke call ───────────────────────────────────────────────────────────────
  const model =
    process.env.POE_MODEL_SCOPER ??
    process.env.POE_MODEL_TESTBENCH ??
    process.env.MODEL_NAME ??
    'unknown';

  try {
    const response = await poeProvider.call({
      provider: 'poe',
      model,
      messages: [{ role: 'user', content: 'Say hello from MetaForge smoke test.' }],
    });

    return NextResponse.json({
      ok: response.metadata.success,
      provider: 'poe',
      model: response.metadata.model,
      timestamp: response.metadata.timestamp,
      excerpt: response.text.slice(0, 120),
    });
  } catch (err) {
    const normalized = normalizeUnknownError(err, 'poe', model);
    return NextResponse.json(
      {
        ok: false,
        provider: 'poe',
        error_type: normalized.type,
        user_message: normalized.user_message,
      },
      { status: 200 }
    );
  }
}
