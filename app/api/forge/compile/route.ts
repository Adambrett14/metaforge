import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { ScopingBriefSchema } from '@/lib/schemas/scoping.schema';
import { compilerCall } from '@/lib/domain/compiler';
import { handleModelRequest } from '@/lib/providers/request';
import { ApiError } from '@/lib/utils/errors';
import { buildForgeDiagnostics } from '@/lib/utils/metadata';
import { loadTaxonomyIndex } from '@/lib/domain/taxonomy';
import { FIXTURE_SCOPING_BRIEF, FIXTURE_COMPILED_PROMPT_PACKAGE } from '@/lib/domain/fixtures';

export const runtime = 'nodejs';
export const maxDuration = 200;

const Compile = z.strictObject({
  brief: ScopingBriefSchema,
  dialectChoice: z.strictObject({
    selected: z.enum(['pipeline_instruction', 'symbolic_persona']),
    source: z.enum(['auto_recommended', 'user_override']).default('user_override'),
    reason: z.string().default(''),
  }),
});

function loadSourceCount(): number {
  const file = path.join(process.cwd(), 'data', 'taxonomy', 'disciplines.source.json');
  const source = JSON.parse(fs.readFileSync(file, 'utf8'));
  return Array.isArray(source) ? source.length : 0;
}

export async function POST(req: Request) {
  return handleModelRequest(req, 'compiler', Compile, async ({ brief, dialectChoice }, provider) => {
    const preview = provider.name === 'dry_run';
    if (preview && brief.one_job !== FIXTURE_SCOPING_BRIEF.one_job) {
      throw new ApiError(400, 'dry_run_no_fixture', 'The offline preview requires the MeetingOps example.');
    }
    const ids = {
      id: randomUUID(), intake_id: brief.intake_id ?? randomUUID(), scoping_brief_id: brief.id ?? randomUUID(),
    };
    const result = preview ? {
      ok: true as const,
      compiled: { ...FIXTURE_COMPILED_PROMPT_PACKAGE, ...ids, created_at: new Date().toISOString() },
    } : await compilerCall(brief, dialectChoice, provider, ids);

    if (!result.ok) {
      throw new ApiError(502, 'parser_error',
        'The model could not produce a valid prompt after a correction. Check the brief and try again.', true);
    }
    const { compiled } = result;
    return {
      compiled, dry_run: preview,
      diagnostics: buildForgeDiagnostics({
        provider: provider.name, model: compiled.provider_used.model,
        run_type: preview ? 'dry_run' : 'real_llm',
        requested_dialect: dialectChoice.selected,
        effective_dialect: compiled.dialect,
        taxonomy_source_count: loadSourceCount(),
        taxonomy_index_count: loadTaxonomyIndex().length,
        selected_taxonomy_entry_count: brief.selected_disciplines.length,
        selected_taxonomy_ids: brief.selected_disciplines.map(d => d.taxonomy_id),
        selected_taxonomy_names: brief.selected_disciplines.map(d => d.name),
        compiler_template_name: preview ? undefined : compiled.dialect === 'pipeline_instruction'
          ? 'compiler-pipeline.prompt.md' : 'compiler-persona.prompt.md',
      }),
    };
  });
}
