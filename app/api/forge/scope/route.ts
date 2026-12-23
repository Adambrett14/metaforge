import { randomUUID } from 'node:crypto';
import { IntakeSpecSchema } from '@/lib/schemas/intake.schema';
import { scoperCall } from '@/lib/domain/scoping';
import { handleModelRequest } from '@/lib/providers/request';
import { ApiError } from '@/lib/utils/errors';
import { makeMetadata, buildForgeDiagnostics } from '@/lib/utils/metadata';
import { loadTaxonomyIndex } from '@/lib/domain/taxonomy';
import { FIXTURE_SCOPING_BRIEF } from '@/lib/domain/fixtures';

export const runtime = 'nodejs';
export const maxDuration = 200;

export async function POST(req: Request) {
  return handleModelRequest(req, 'scoper', IntakeSpecSchema.strict(), async (intake, provider) => {
    const preview = provider.name === 'dry_run';
    if (preview && intake.project_name !== 'MeetingOps Copilot') {
      throw new ApiError(400, 'dry_run_no_fixture', 'The offline preview requires the MeetingOps example.');
    }

    const result = preview ? {
      ok: true as const, brief: FIXTURE_SCOPING_BRIEF,
      metadata: makeMetadata('dry_run', 'fixture-v1', true),
      taxonomy_index_count: loadTaxonomyIndex().length, taxonomy_index_used_count: 0,
    } : await scoperCall(intake, provider);

    if (!result.ok) {
      throw new ApiError(502, 'parser_error',
        'The model could not produce a valid brief after a correction. Try a more specific description.', true);
    }

    const brief = { ...result.brief, id: randomUUID(), intake_id: randomUUID() };
    return {
      brief, dry_run: preview, provider_metadata: result.metadata,
      diagnostics: buildForgeDiagnostics({
        provider: provider.name,
        model: result.metadata?.model ?? 'unknown',
        run_type: preview ? 'dry_run' : 'real_llm',
        taxonomy_index_count: result.taxonomy_index_count ?? 0,
        taxonomy_index_used_count: result.taxonomy_index_used_count ?? 0,
        selected_taxonomy_entry_count: brief.selected_disciplines.length,
      }),
    };
  });
}
