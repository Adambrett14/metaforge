/**
 * app/api/taxonomy/index/route.ts
 * GET /api/taxonomy/index
 *
 * Serves the lightweight taxonomy index to the client.
 * Used exclusively by the Surprise Me feature — returns id, name,
 * parent_category, short_summary, and tags only (no full entries).
 * Read-only, no auth required — taxonomy is not sensitive.
 */

import { NextResponse } from 'next/server';
import { loadTaxonomyIndex } from '@/lib/domain/taxonomy';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const index = loadTaxonomyIndex();
    return NextResponse.json(index, {
      headers: { 'Cache-Control': 'public, max-age=3600' },
    });
  } catch {
    return NextResponse.json({ error: 'The discipline list is temporarily unavailable.' }, { status: 503 });
  }
}
