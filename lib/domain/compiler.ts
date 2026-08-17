/**
 * lib/domain/compiler.ts
 * Compiler Agent domain logic — builds compile prompt, calls provider, parses package.
 * SERVER-SIDE ONLY.
 */

import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import type { ProviderClient } from '@/lib/providers/types';
import type { ScopingBriefData } from '@/lib/schemas/scoping.schema';
import type { DialectChoice } from '@/lib/domain/dialect';
import { CompilerLLMOutputSchema, type CompiledPromptPackageData } from '@/lib/schemas/compiledPrompt.schema';
import { getTaxonomyEntries } from '@/lib/domain/taxonomy';
import { extractJsonFence } from '@/lib/domain/scoping';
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
    must_have_capabilities: brief.must_have_capabilities,
    should_have_capabilities: brief.should_have_capabilities,
    out_of_scope: brief.out_of_scope,
    recommended_dialect: brief.recommended_dialect,
  };

  return template
    .replace('{{SCOPING_BRIEF}}', JSON.stringify(compactBrief, null, 2))
    .replace('{{TAXONOMY_ENTRIES}}', JSON.stringify(entries, null, 2));
}

// ── Parser ────────────────────────────────────────────────────────────────────

export type CompileParseResult =
  | { ok: true; llmOutput: z.infer<typeof CompilerLLMOutputSchema> }
  | { ok: false; raw_excerpt: string; repair_attempted: boolean; error: string };

export function parseCompiledPromptOutput(rawText: string): CompileParseResult {
  const fenced = extractJsonFence(rawText);

  if (!fenced) {
    return {
      ok: false,
      raw_excerpt: rawText.slice(0, 500),
      repair_attempted: false,
      error: 'No JSON code fence found in Compiler response.',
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

  const result = CompilerLLMOutputSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false,
      raw_excerpt: fenced.slice(0, 500),
      repair_attempted: false,
      error: `Schema validation failed: ${result.error.issues.map((i: { message: string }) => i.message).join('; ')}`,
    };
  }

  return { ok: true, llmOutput: result.data };
}

// ── Compiler call ─────────────────────────────────────────────────────────────

export async function compilerCall(
  brief: ScopingBriefData,
  dialectChoice: DialectChoice,
  provider: ProviderClient,
  ids: { id: string; intake_id: string; scoping_brief_id: string }
): Promise<{ ok: true; compiled: CompiledPromptPackageData } | { ok: false; raw_excerpt: string; repair_attempted: boolean; error: string }> {
  const prompt = buildCompilePrompt(brief, dialectChoice);
  const model = resolveModel('compiler', provider.name);

  const response = await provider.call({
    provider: provider.name,
    model,
    messages: [{ role: 'user', content: prompt }],
  });

  const firstAttempt = parseCompiledPromptOutput(response.text);

  if (!firstAttempt.ok) {
    // One-shot repair
    const repairPrompt = `The previous response did not produce valid JSON matching the required CompiledPromptPackage schema.

Previous response excerpt:
${response.text.slice(0, 800)}

Return ONLY a corrected JSON object inside a \`\`\`json code fence. No prose before or after the fence.`;

    const repairResponse = await provider.call({
      provider: provider.name,
      model,
      messages: [
        { role: 'user', content: prompt },
        { role: 'assistant', content: response.text },
        { role: 'user', content: repairPrompt },
      ],
    });

    const repairAttempt = parseCompiledPromptOutput(repairResponse.text);
    if (!repairAttempt.ok) {
      return { ok: false, raw_excerpt: repairAttempt.raw_excerpt, repair_attempted: true, error: repairAttempt.error };
    }

    return {
      ok: true,
      compiled: {
        ...repairAttempt.llmOutput,
        ...ids,
        dialect: dialectChoice.selected,
        prompt_version: 'v0.1',
        created_at: new Date().toISOString(),
        provider_used: response.metadata,
      },
    };
  }

  return {
    ok: true,
    compiled: {
      ...firstAttempt.llmOutput,
      ...ids,
      dialect: dialectChoice.selected,
      prompt_version: 'v0.1',
      created_at: new Date().toISOString(),
      provider_used: response.metadata,
    },
  };
}
