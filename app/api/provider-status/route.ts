/**
 * app/api/provider-status/route.ts
 *
 * GET /api/provider-status
 *
 * Returns safe configuration status for all providers.
 * Used by Forge UI and Test Bench to decide which providers to offer.
 *
 * SECURITY: returns only provider names and missing env var NAMES.
 * Never returns actual env var values, API keys, or secrets.
 *
 * Response shape:
 * {
 *   "default_provider": "poe",
 *   "providers": [
 *     { "name": "watsonx", "configured": false, "label": "...", "missing_vars": ["WATSONX_API_KEY"] },
 *     { "name": "poe",     "configured": true,  "label": "...", "missing_vars": [] },
 *     { "name": "dry_run", "configured": true,  "label": "...", "missing_vars": [] }
 *   ]
 * }
 */

import { NextResponse } from 'next/server';
import { listConfiguredProviders, getDefaultProvider } from '@/lib/providers/registry';
import { validateWatsonxEnv, validatePoeEnv } from '@/lib/utils/env';

export const runtime = 'nodejs';

export async function GET() {
  const watsonxStatus = validateWatsonxEnv();
  const poeStatus = validatePoeEnv();

  // Augment registry list with missing_vars detail
  const providers = listConfiguredProviders().map((p) => {
    const missing_vars =
      p.name === 'watsonx' ? watsonxStatus.missing
      : p.name === 'poe'   ? poeStatus.missing
      : [];
    return { ...p, missing_vars };
  });

  // Reflect the actual resolved default — including auto-selection when DEFAULT_PROVIDER unset.
  const defaultProvider = getDefaultProvider().name;

  return NextResponse.json({
    default_provider: defaultProvider,
    providers,
  });
}
