/**
 * lib/domain/scoping.ts
 * Scoping Agent domain logic — builds scope prompt, calls provider, parses brief.
 * SERVER-SIDE ONLY.
 *
 * Score the full taxonomy locally and send only a shortlist. Diagnostics
 * include both counts so the UI can show how much context the model saw.
 */

import fs from 'fs';
import path from 'path';
import type { z } from 'zod';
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

const STOP_WORDS = new Set(
  'also and are before between beyond both but can could does each for from has have into like may must not only other should such that the their then they this those through use used using want where when who will with within without would'.split(' ')
);

function intakeTerms(text: string): Set<string> {
  const terms = new Set<string>();
  for (const word of text.toLowerCase().split(/\W+/)) {
    if (word.length < 3 || STOP_WORDS.has(word)) continue;
    terms.add(word);
    // Include simple singular variants, e.g. "decisions" → "Decision science".
    if (word.length > 4 && /[^sui]s$/.test(word)) terms.add(word.slice(0, -1));
  }
  return terms;
}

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

  // A direct job match should outweigh incidental words in privacy or style notes.
  const jobText = [
    intake.raw_concept,
    intake.target_users,
    intake.core_problem,
    intake.desired_outcome,
  ].join(' ');
  const jobTerms = intakeTerms(jobText);
  const intakeTokens = intakeTerms([
    jobText,
    intake.project_name,
    intake.target_ai_worker_name ?? '',
    intake.must_feel_like ?? '',
    intake.platform_context ?? '',
    intake.privacy_notes ?? '',
    intake.risk_notes ?? '',
    ...(intake.constraints ?? []),
    ...(intake.non_negotiables ?? []),
  ].join(' '));

  function score(e: TaxonomyIndexEntry): number {
    let s = 0;
    // Name words
    for (const w of e.name.toLowerCase().split(/\W+/)) {
      if (intakeTokens.has(w)) s += jobTerms.has(w) ? 9 : 3;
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

  // Index summaries and tags repeat the path already encoded in each ID.
  // Keep them for local scoring, but omit them from the model input.
  const compactIndex = taxonomyIndex.map((e) => ({
    id: e.id,
    name: e.name,
    category: e.parent_category,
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

  return fillPromptInputs(template, { TAXONOMY_INDEX: compactIndex, INTAKE_SPEC: intakeFields });
}

// Replace only template tokens. Treat dollar signs and placeholders in input
// as data, and keep JSON strings from closing the template's input tags.
export function fillPromptInputs(template: string, inputs: Record<string, unknown>): string {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key: string) =>
    JSON.stringify(inputs[key]).replaceAll('<', '\\u003c')
  );
}

// ── JSON handling shared by the Scoper and Compiler ───────────────────────────

export function extractJsonFence(rawText: string): string | null {
  const match = rawText.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/i);
  return match?.[1] ?? null;
}

export type ParseFailure = { ok: false; raw_excerpt: string; repair_attempted: boolean; error: string };

export function parseGeneratedJson<T>(
  rawText: string,
  schema: z.ZodType<T>
): { ok: true; data: T } | ParseFailure {
  const text = rawText.trim();
  // A compiled prompt can itself contain Markdown fences. Prefer raw JSON.
  const json = text.startsWith('{') ? text : extractJsonFence(text) ?? text;
  const failure = (error: string): ParseFailure => ({
    ok: false,
    raw_excerpt: json.slice(0, 500),
    repair_attempted: false,
    error,
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return failure('Invalid JSON. Escape quotes and line breaks inside strings, and close every array and object.');
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues.slice(0, 5)
      .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`);
    return failure(`Schema validation failed: ${issues.join('; ')}`);
  }
  return { ok: true, data: result.data };
}

// Only invalid model content gets a second call. Provider errors propagate.
export async function callWithJsonRepair<T extends { ok: true } | ParseFailure>(
  provider: ProviderClient,
  model: string,
  prompt: string,
  parse: (text: string) => T
): Promise<{ result: T | ParseFailure; metadata: ProviderMetadata }> {
  const request = { provider: provider.name, model };
  const user = { role: 'user' as const, content: prompt };
  const first = await provider.call({ ...request, messages: [user] });
  const result = parse(first.text);
  if (result.ok || !first.metadata.success) return { result, metadata: first.metadata };

  const repair = await provider.call({
    ...request,
    messages: [
      user,
      { role: 'assistant', content: first.text },
      {
        role: 'user',
        content: `Correct the previous response. ${result.error}\nReturn the entire corrected JSON object using the original field names and types. No Markdown or commentary.`,
      },
    ],
  });
  const corrected = parse(repair.text);
  return {
    result: corrected.ok ? corrected : { ...corrected, repair_attempted: true },
    metadata: repair.metadata,
  };
}

// ── ScopingBrief parser ───────────────────────────────────────────────────────

export type ScopeParseResult =
  | { ok: true; brief: ScopingBriefData; metadata?: ProviderMetadata; taxonomy_index_count?: number; taxonomy_index_used_count?: number }
  | ParseFailure;

export function parseScopingBrief(rawText: string): ScopeParseResult {
  const result = parseGeneratedJson(rawText, ScopingBriefSchema);
  return result.ok ? { ok: true, brief: result.data } : result;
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

  const { result, metadata } = await callWithJsonRepair(provider, model, prompt, parseScopingBrief);
  if (!result.ok) return result;
  return {
    ...result,
    metadata,
    taxonomy_index_count: fullIndex.length,
    taxonomy_index_used_count: shortlist.length,
  };
}
