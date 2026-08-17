#!/usr/bin/env tsx
/**
 * scripts/smoke-watsonx.ts
 * Quick smoke test for the watsonx/Granite provider.
 * Run after filling WATSONX_* vars in .env.local.
 *
 * Usage: npx tsx scripts/smoke-watsonx.ts
 * STATUS: OPEN — credentials not yet provisioned (M1 Task 0b / Human Action H1).
 * [VERIFY] IBM Cloud account, watsonx.ai Runtime plan, region, model IDs, auth URL.
 */

// TODO M1 (after credentials): implement hello-world call to watsonx.
// This script is a placeholder that documents the intent.
// The actual smoke call happens via /api/smoke/watsonx in the running app.

console.log('MetaForge — watsonx/Granite Smoke Script');
console.log('──────────────────────────────────────────');
console.log('STATUS: OPEN — watsonx credentials not yet provisioned.');
console.log('');
console.log('Steps to activate:');
console.log('  1. Complete IBM Cloud / watsonx.ai Runtime provisioning (M1 Task 0b).');
console.log('  2. Add WATSONX_API_KEY, WATSONX_PROJECT_ID, WATSONX_URL,');
console.log('     WATSONX_AUTH_URL, WATSONX_MODEL_ID to .env.local.');
console.log('  3. Run GET /api/smoke/watsonx in the running app.');
console.log('  4. Log the result in docs/bob/BOB_LOG.md.');
console.log('');
console.log('[VERIFY] https://www.ibm.com/docs/en/watsonx/saas?topic=cloud-watsonxai-runtime-plans');
