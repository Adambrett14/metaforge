/**
 * lib/domain/scoping.ts
 * Scoping Agent domain logic — builds scope prompt, calls provider, parses brief.
 * SERVER-SIDE ONLY.
 *
 * Taxonomy budget:
 *   Full index = 2,553 entries ≈ 247K tokens — exceeds all practical model context windows.
 *   Shortlist prefilter (relevanceShortlist) selects up to MAX_INDEX_ENTRIES_WATSONX
 *   entries by scoring against intake text, used for watsonx.
 *   Poe uses the same shortlist for consistency (can be raised if needed).
 *   Diagnostics always report both taxonomy_index_count (full) and taxonomy_index_used_count.
 */

import fs from 'fs';
import path from 'path';
import type { ProviderClient, ProviderMetadata } from '@/lib/providers/types';
import type { IntakeSpecInput } from '@/lib/schemas/intake.schema';
import type { TaxonomyIndexEntry } from '@/lib/domain/taxonomy';
import { ScopingBriefSchema, type ScopingBriefData } from '@/lib/schemas/scoping.schema';
import { loadTaxonomyIndex } from '@/lib/domain/taxonomy';
import { resolveModel } from '@/lib/utils/env';

// ── Re-export types for downstream use ────────────────────────────────────────

export type { ScopingBriefData as ScopingBrief };
export type StakesTier = 'tier0' | 'tier1' | 'tier2' | 'tier3';

// ── Taxonomy budget cap ───────────────────────────────────────────────────────

/**
 * Maximum number of taxonomy index entries to send per LLM call.
 * Full index (2,553 entries) is ~984KB JSON / ~247K tokens — far beyond any
 * practical context window. This cap keeps the scoper prompt within ~8K tokens.
 * The UI shows both the full count and the used count via diagnostics.
 */
const MAX_INDEX_ENTRIES = 120;

// ── Prompt template loader ────────────────────────────────────────────────────

function loadScopeTemplate(): string {
  const templatePath = path.join(
    process.cwd(),
    'lib',
    'prompts',
    'templates',
    'scoper.prompt.md'
  );
  if (!fs.existsSync(templatePath)) {
    throw new Error('Scoper prompt template not found at lib/prompts/templates/scoper.prompt.md');
  }
  return fs.readFileSync(templatePath, 'utf-8');
}

// ── Relevance shortlist ───────────────────────────────────────────────────────

/**
 * Scores taxonomy index entries against intake text and returns the top N.
 *
 * Scoring heuristic (token-free, O(n)):
 *   For each entry, count how many of its name words, tags, and summary words
 *   appear in the normalised intake text. Entries with score 0 are included
 *   alphabetically up to the cap so the shortlist is never empty.
 *
 * This runs entirely in-process — no LLM call needed.
 */
export function relevanceShortlist(
  entries: TaxonomyIndexEntry[],
  intake: IntakeSpecInput,
  limit: number = MAX_INDEX_ENTRIES
): TaxonomyIndexEntry[] {
  if (entries.length <= limit) return entries;

  // Build a normalised token set from all intake text fields
  const intakeText = [
    intake.project_name,
    intake.target_ai_worker_name ?? '',
    intake.raw_concept,
    intake.target_users,
    intake.core_problem,
    intake.desired_outcome,
    intake.must_feel_like ?? '',
    intake.platform_context ?? '',
    intake.privacy_notes ?? '',
    intake.risk_notes ?? '',
    ...(intake.constraints ?? []),
    ...(intake.non_negotiables ?? []),
  ]
    .join(' ')
    .toLowerCase();

  const intakeTokens = new Set(intakeText.split(/\W+/).filter((t) => t.length > 2));

  function score(e: TaxonomyIndexEntry): number {
    let s = 0;
    // Name words
    for (const w of e.name.toLowerCase().split(/\W+/)) {
      if (w.length > 2 && intakeTokens.has(w)) s += 3;
    }
    // Tags
    for (const tag of e.tags ?? []) {
      if (intakeTokens.has(tag.toLowerCase())) s += 2;
    }
    // Short summary words
    for (const w of (e.short_summary ?? '').toLowerCase().split(/\W+/)) {
      if (w.length > 3 && intakeTokens.has(w)) s += 1;
    }
    // Category match
    for (const w of (e.parent_category ?? '').toLowerCase().split(/\W+/)) {
      if (w.length > 3 && intakeTokens.has(w)) s += 2;
    }
    return s;
  }

  const scored = entries.map((e) => ({ e, s: score(e) }));
  // Sort descending by score, then alphabetically by name for determinism
  scored.sort((a, b) => b.s - a.s || a.e.name.localeCompare(b.e.name));

  return scored.slice(0, limit).map((x) => x.e);
}

// ── Prompt builder ────────────────────────────────────────────────────────────

export function buildScopePrompt(
  intake: IntakeSpecInput,
  taxonomyIndex: TaxonomyIndexEntry[]
): string {
  const template = loadScopeTemplate();

  const compactIndex = taxonomyIndex.map((e) => ({
    id: e.id,
    name: e.name,
    category: e.parent_category,
    summary: e.short_summary,
    tags: e.tags,
  }));

  const intakeFields = {
    project_name: intake.project_name,
    target_ai_worker_name: intake.target_ai_worker_name,
    raw_concept: intake.raw_concept,
    target_users: intake.target_users,
    core_problem: intake.core_problem,
    desired_outcome: intake.desired_outcome,
    must_feel_like: intake.must_feel_like,
    constraints: intake.constraints,
    non_negotiables: intake.non_negotiables,
    platform_context: intake.platform_context,
    privacy_notes: intake.privacy_notes,
    risk_notes: intake.risk_notes,
    preferred_dialect: intake.preferred_dialect,
  };

  return template
    .replace('{{TAXONOMY_INDEX}}', JSON.stringify(compactIndex, null, 2))
    .replace('{{INTAKE_SPEC}}', JSON.stringify(intakeFields, null, 2));
}

// ── JSON fence extractor ──────────────────────────────────────────────────────

export function extractJsonFence(rawText: string): string | null {
  // Match the first ```json ... ``` block
  const match = rawText.match(/```json\s*([\s\S]*?)```/);
  return match ? match[1].trim() : null;
}

// ── ScopingBrief parser ───────────────────────────────────────────────────────

export type ScopeParseResult =
  | { ok: true; brief: ScopingBriefData; metadata?: ProviderMetadata; taxonomy_index_count?: number; taxonomy_index_used_count?: number }
  | { ok: false; raw_excerpt: string; repair_attempted: boolean; error: string };

export function parseScopingBrief(rawText: string): ScopeParseResult {
  const fenced = extractJsonFence(rawText);

  if (!fenced) {
    return {
      ok: false,
      raw_excerpt: rawText.slice(0, 500),
      repair_attempted: false,
      error: 'No JSON code fence found in Scoper response.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(fenced);
  } catch (e) {
    return {
      ok: false,
      raw_excerpt: fenced.slice(0, 500),
      repair_attempted: false,
      error: `JSON parse failed: ${e instanceof Error ? e.message : String(e)}`,
    };
  }

  const result = ScopingBriefSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false,
      raw_excerpt: fenced.slice(0, 500),
      repair_attempted: false,
      error: `Schema validation failed: ${result.error.issues.map((i) => i.message).join('; ')}`,
    };
  }

  return { ok: true, brief: result.data };
}

// ── Scoper call ───────────────────────────────────────────────────────────────

export async function scoperCall(
  intake: IntakeSpecInput,
  provider: ProviderClient
): Promise<ScopeParseResult> {
  const fullIndex = loadTaxonomyIndex();
  const shortlist = relevanceShortlist(fullIndex, intake, MAX_INDEX_ENTRIES);
  const prompt = buildScopePrompt(intake, shortlist);
  const model = resolveModel('scoper', provider.name);

  const response = await provider.call({
    provider: provider.name,
    model,
    messages: [{ role: 'user', content: prompt }],
  });

  const firstAttempt = parseScopingBrief(response.text);
  if (firstAttempt.ok) {
    return {
      ...firstAttempt,
      metadata: response.metadata,
      taxonomy_index_count: fullIndex.length,
      taxonomy_index_used_count: shortlist.length,
    };
  }

  // One-shot repair attempt
  const repairPrompt = `The previous response did not produce valid JSON matching the required ScopingBrief schema.

Previous response excerpt:
${response.text.slice(0, 800)}

Return ONLY a corrected JSON object inside a \`\`\`json code fence. No prose before or after the fence. The JSON must exactly match the required schema.`;

  const repairResponse = await provider.call({
    provider: provider.name,
    model,
    messages: [
      { role: 'user', content: prompt },
      { role: 'assistant', content: response.text },
      { role: 'user', content: repairPrompt },
    ],
  });

  const repairAttempt = parseScopingBrief(repairResponse.text);
  if (repairAttempt.ok) {
    return {
      ...repairAttempt,
      metadata: repairResponse.metadata,
      taxonomy_index_count: fullIndex.length,
      taxonomy_index_used_count: shortlist.length,
    };
  }

  return {
    ok: false,
    raw_excerpt: repairResponse.text.slice(0, 500),
    repair_attempted: true,
    error: repairAttempt.error,
  };
}
