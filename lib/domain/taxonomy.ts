/**
 * lib/domain/taxonomy.ts
 * Taxonomy domain — types, index loader, full-entry retrieval.
 * SERVER-SIDE ONLY — uses fs. Never import from client components.
 */

import fs from 'fs';
import path from 'path';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface TaxonomyIndexEntry {
  id: string;
  name: string;
  parent_category: string;
  short_summary: string;
  tags: string[];
  aliases: string[];
}

export interface TaxonomyEntry extends TaxonomyIndexEntry {
  summary: string;
  subdisciplines: string[];
  concepts: string[];
  use_cases: string[];
  related_disciplines: string[];
}

// ── Paths ─────────────────────────────────────────────────────────────────────

function dataPath(filename: string): string {
  return path.join(process.cwd(), 'data', 'taxonomy', filename);
}

// ── Index loader (used by Scoper — lightweight, no full entries) ──────────────

/**
 * Loads the lightweight taxonomy index.
 * Only id, name, category, summary, tags — never full discipline bodies.
 * CHP §8 TAXONOMY RULES: index for Scoper, full entries for Compiler only.
 */
export function loadTaxonomyIndex(): TaxonomyIndexEntry[] {
  const filePath = dataPath('taxonomy.index.json');

  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Taxonomy index not found at ${filePath}. Run: npm run build:taxonomy`
    );
  }

  const raw = fs.readFileSync(filePath, 'utf-8');
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('taxonomy.index.json is not valid JSON.');
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error(
      'taxonomy.index.json is empty. Run: npm run build:taxonomy'
    );
  }

  return parsed as TaxonomyIndexEntry[];
}

// ── Full-entry retrieval (used by Compiler — selected IDs only) ───────────────

/**
 * Retrieves full TaxonomyEntry objects for the given IDs.
 * Only fetches the disciplines that were selected by the Scoper.
 * NEVER loads all entries by default — CHP A12.
 */
export function getTaxonomyEntries(ids: string[]): TaxonomyEntry[] {
  if (ids.length === 0) return [];

  // Use disciplines.source.json — the full taxonomy with all fields the Compiler needs.
  // taxonomy.sample.json is a public-safe subset kept only for reference; it is NOT
  // the runtime source. Bug fixed: was incorrectly reading taxonomy.sample.json.
  const filePath = dataPath('disciplines.source.json');

  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Taxonomy source not found at ${filePath}. Populate data/taxonomy/disciplines.source.json.`
    );
  }

  const raw = fs.readFileSync(filePath, 'utf-8');
  let all: TaxonomyEntry[];

  try {
    all = JSON.parse(raw) as TaxonomyEntry[];
  } catch {
    throw new Error('disciplines.source.json is not valid JSON.');
  }

  const idSet = new Set(ids);
  const found = all.filter((e) => idSet.has(e.id));

  // Warn about any IDs not found — never silently drop them
  const foundIds = new Set(found.map((e) => e.id));
  for (const id of ids) {
    if (!foundIds.has(id)) {
      console.warn(`[taxonomy] Requested discipline ID not found: "${id}"`);
    }
  }

  return found;
}
