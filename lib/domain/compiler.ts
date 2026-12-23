/**
 * lib/domain/compiler.ts
 * Compiler Agent domain logic — builds compile prompt, calls provider, parses package.
 * SERVER-SIDE ONLY.
 */

import fs from 'fs';
import path from 'path';
import type { z } from 'zod';
import type { ProviderClient } from '@/lib/providers/types';
import type { ScopingBriefData } from '@/lib/schemas/scoping.schema';
import type { DialectChoice } from '@/lib/domain/dialect';
import { CompilerLLMOutputSchema, type CompiledPromptPackageData } from '@/lib/schemas/compiledPrompt.schema';
import { getTaxonomyEntries } from '@/lib/domain/taxonomy';
import { callWithJsonRepair, fillPromptInputs, parseGeneratedJson, type ParseFailure } from '@/lib/domain/scoping';
import { resolveModel } from '@/lib/utils/env';

// ── Re-export types ───────────────────────────────────────────────────────────

export type { CompiledPromptPackageData as CompiledPromptPackage };

// ── Template loader ───────────────────────────────────────────────────────────

function loadCompilerTemplate(dialect: 'pipeline_instruction' | 'symbolic_persona'): string {
  const filename =
    dialect === 'pipeline_instruction'
      ? 'compiler-pipeline.prompt.md'
      : 'compiler-persona.prompt.md';

  const templatePath = path.join(process.cwd(), 'lib', 'prompts', 'templates', filename);
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Compiler template not found: lib/prompts/templates/${filename}`);
  }
  return fs.readFileSync(templatePath, 'utf-8');
}

// ── Prompt builder ────────────────────────────────────────────────────────────

export function buildCompilePrompt(
  brief: ScopingBriefData,
  dialectChoice: DialectChoice
): string {
  const template = loadCompilerTemplate(dialectChoice.selected);

  // Only retrieve selected discipline IDs — never the full taxonomy
  const disciplineIds = brief.selected_disciplines.map((d) => d.taxonomy_id);
  const entries = getTaxonomyEntries(disciplineIds);

  // Compact brief for token efficiency — omit server-added fields
  const compactBrief = {
    one_job: brief.one_job,
    user_goal: brief.user_goal,
    end_users: brief.end_users,
    core_workflow: brief.core_workflow,
    stakes_tier: brief.stakes_tier,
    stakes_reason: brief.stakes_reason,
    selected_disciplines: brief.selected_disciplines,
    assumptions: brief.assumptions,
    open_questions: brief.open_questions,
    must_have_capabilities: brief.must_have_capabilities,
    should_have_capabilities: brief.should_have_capabilities,
    out_of_scope: brief.out_of_scope,
    selected_dialect: dialectChoice.selected,
  };

  return fillPromptInputs(template, { SCOPING_BRIEF: compactBrief, TAXONOMY_ENTRIES: entries });
}

// ── Parser ────────────────────────────────────────────────────────────────────

export type CompileParseResult =
  | { ok: true; llmOutput: z.infer<typeof CompilerLLMOutputSchema> }
  | ParseFailure;

export function parseCompiledPromptOutput(rawText: string): CompileParseResult {
  const result = parseGeneratedJson(rawText, CompilerLLMOutputSchema);
  return result.ok ? { ok: true, llmOutput: result.data } : result;
}

// ── Compiler call ─────────────────────────────────────────────────────────────

export async function compilerCall(
  brief: ScopingBriefData,
  dialectChoice: DialectChoice,
  provider: ProviderClient,
  ids: { id: string; intake_id: string; scoping_brief_id: string }
): Promise<{ ok: true; compiled: CompiledPromptPackageData } | ParseFailure> {
  const prompt = buildCompilePrompt(brief, dialectChoice);
  const model = resolveModel('compiler', provider.name);

  const { result, metadata } = await callWithJsonRepair(provider, model, prompt, parseCompiledPromptOutput);
  if (!result.ok) return result;

  return {
    ok: true,
    compiled: {
      ...result.llmOutput,
      ...ids,
      dialect: dialectChoice.selected,
      prompt_version: 'v0.1',
      created_at: new Date().toISOString(),
      provider_used: metadata,
    },
  };
}
