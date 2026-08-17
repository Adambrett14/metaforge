#!/usr/bin/env tsx
/**
 * scripts/build-taxonomy-index.ts
 *
 * Reads data/taxonomy/disciplines.source.json and produces
 * data/taxonomy/taxonomy.index.json — a lightweight index containing only
 * the fields needed for the Scoper LLM call.
 *
 * Never inject the full taxonomy into every LLM call (CHP §8 TAXONOMY RULES).
 * The index is the only thing sent to the Scoper; selected full entries are
 * retrieved separately at compile time.
 *
 * Usage:
 *   npm run build:taxonomy
 *   npx tsx scripts/build-taxonomy-index.ts
 */

import fs from 'fs';
import path from 'path';

// ── Types (mirrors lib/domain/taxonomy.ts) ────────────────────────────────────

interface TaxonomySourceEntry {
  id: string;
  name: string;
  parent_category: string;
  summary?: string;
  short_summary?: string;
  tags?: string[];
  aliases?: string[];
  subdisciplines?: string[];
  concepts?: string[];
  use_cases?: string[];
  related_disciplines?: string[];
}

interface TaxonomyIndexEntry {
  id: string;
  name: string;
  parent_category: string;
  short_summary: string;
  tags: string[];
  aliases: string[];
}

// ── Paths ─────────────────────────────────────────────────────────────────────

const ROOT = path.resolve(process.cwd());
const SOURCE_PATH = path.join(ROOT, 'data', 'taxonomy', 'disciplines.source.json');
const INDEX_PATH = path.join(ROOT, 'data', 'taxonomy', 'taxonomy.index.json');

// ── Main ──────────────────────────────────────────────────────────────────────

function main() {
  console.log('MetaForge — Taxonomy Index Builder');
  console.log('────────────────────────────────────');

  // ── Load source ─────────────────────────────────────────────────────────────
  if (!fs.existsSync(SOURCE_PATH)) {
    console.error(`ERROR: Source file not found: ${SOURCE_PATH}`);
    console.error('Run with the real taxonomy file or populate data/taxonomy/disciplines.source.json first.');
    process.exit(1);
  }

  const raw = fs.readFileSync(SOURCE_PATH, 'utf-8');
  let entries: TaxonomySourceEntry[];

  try {
    entries = JSON.parse(raw);
  } catch (err) {
    console.error('ERROR: Failed to parse disciplines.source.json as JSON:', err);
    process.exit(1);
  }

  if (!Array.isArray(entries)) {
    console.error('ERROR: disciplines.source.json must be a JSON array.');
    process.exit(1);
  }

  if (entries.length === 0) {
    console.warn('WARN: Source file is empty ([]). Index will be empty. Populate disciplines.source.json with real taxonomy data.');
    fs.writeFileSync(INDEX_PATH, JSON.stringify([], null, 2) + '\n', 'utf-8');
    console.log('Wrote empty index to', INDEX_PATH);
    return;
  }

  // ── Validate and build index ──────────────────────────────────────────────────
  const seenIds = new Set<string>();
  const indexEntries: TaxonomyIndexEntry[] = [];
  let warnCount = 0;
  let errorCount = 0;

  for (const entry of entries) {
    // Required fields
    if (!entry.id || !entry.name || !entry.parent_category) {
      console.error(`ERROR: Entry missing required fields (id, name, parent_category):`, JSON.stringify(entry).slice(0, 120));
      errorCount++;
      continue;
    }

    // Duplicate IDs
    if (seenIds.has(entry.id)) {
      console.error(`ERROR: Duplicate id "${entry.id}" — skipping second occurrence.`);
      errorCount++;
      continue;
    }
    seenIds.add(entry.id);

    // short_summary: prefer explicit, fall back to summary, warn if missing
    const short_summary = entry.short_summary ?? entry.summary ?? '';
    if (!short_summary) {
      console.warn(`WARN: Entry "${entry.id}" has no short_summary or summary — will be indexed with empty summary.`);
      warnCount++;
    }

    indexEntries.push({
      id: entry.id,
      name: entry.name,
      parent_category: entry.parent_category,
      short_summary,
      tags: entry.tags ?? [],
      aliases: entry.aliases ?? [],
    });
  }

  // ── Write index ───────────────────────────────────────────────────────────────
  fs.writeFileSync(INDEX_PATH, JSON.stringify(indexEntries, null, 2) + '\n', 'utf-8');

  console.log(`\nResults:`);
  console.log(`  Source entries:  ${entries.length}`);
  console.log(`  Index entries:   ${indexEntries.length}`);
  console.log(`  Errors (skipped): ${errorCount}`);
  console.log(`  Warnings:        ${warnCount}`);
  console.log(`\nWrote index to: ${INDEX_PATH}`);

  if (errorCount > 0) {
    console.error(`\nERROR: ${errorCount} entries skipped due to errors. Fix disciplines.source.json and rerun.`);
    process.exit(1);
  }

  console.log('\nDone ✓');
}

main();
