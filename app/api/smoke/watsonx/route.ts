/**
 * app/api/smoke/watsonx/route.ts
 *
 * GET /api/smoke/watsonx
 *
 * Attempts a minimal watsonx/Granite hello-world call.
 * Returns pass/fail + metadata. Never leaks API keys or raw error details.
 *
 * STATUS: OPEN — returns "not configured" until M1 Task 0b credentials are added.
 *
 * [VERIFY] IBM Cloud account, watsonx.ai Runtime plan, region, model IDs,
 * auth flow, and request/response shape before this can succeed.
 * Do NOT assume OpenAI-compatible request shape without verifying.
 * See: https://www.ibm.com/docs/en/watsonx/saas?topic=cloud-watsonxai-runtime-plans
 */

import { NextResponse } from 'next/server';
import { watsonxProvider } from '@/lib/providers/watsonx';
import { validateWatsonxEnv } from '@/lib/utils/env';
import { normalizeUnknownError } from '@/lib/utils/errors';

export const runtime = 'nodejs';

export async function GET() {
  // ── Config check ────────────────────────────────────────────────────────────
  const envStatus = validateWatsonxEnv();
  if (!envStatus.configured) {
    return NextResponse.json(
      {
        ok: false,
        provider: 'watsonx',
        status: 'OPEN — credentials not yet provisioned (M1 Task 0b).',
        reason: 'watsonx provider is not configured.',
        missing_vars: envStatus.missing,
        next_step:
          'Complete IBM Cloud / watsonx.ai Runtime provisioning. Add WATSONX_* vars to .env.local.',
        verify: 'https://www.ibm.com/docs/en/watsonx/saas?topic=cloud-watsonxai-runtime-plans',
      },
      { status: 200 }
    );
  }

  // ── Smoke call (real IAM + chat endpoint) ────────────────────────────────────
  const model = process.env.WATSONX_MODEL_ID ?? 'unknown';
  const endpoint_label = `${process.env.WATSONX_URL ?? '(unset)'}/ml/v1/text/chat`;

  try {
    const response = await watsonxProvider.call({
      provider: 'watsonx',
      model,
      messages: [{ role: 'user', content: 'Say hello from MetaForge smoke test. Reply with one sentence.' }],
    });

    return NextResponse.json({
      ok: response.metadata.success,
      provider: 'watsonx',
      model: response.metadata.model,
      endpoint_label,
      timestamp: response.metadata.timestamp,
      excerpt: response.text.slice(0, 200),
    });
  } catch (err) {
    // Surface safe ProviderError fields — never leak keys or tokens
    const isProviderError = (
      err !== null &&
      typeof err === 'object' &&
      'type' in err &&
      'user_message' in err
    );
    if (isProviderError) {
      const pe = err as { type: string; user_message: string; developer_details?: string };
      return NextResponse.json(
        {
          ok: false,
          provider: 'watsonx',
          model,
          endpoint_label,
          error_type: pe.type,
          user_message: pe.user_message,
        },
        { status: 200 }
      );
    }
    const normalized = normalizeUnknownError(err, 'watsonx', model);
    return NextResponse.json(
      {
        ok: false,
        provider: 'watsonx',
        model,
        endpoint_label,
        error_type: normalized.type,
        user_message: normalized.user_message,
      },
      { status: 200 }
    );
  }
}
