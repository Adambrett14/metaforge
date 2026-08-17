/**
 * app/api/forge/scope/route.ts
 *
 * POST /api/forge/scope
 *
 * Orchestrates: validate IntakeSpec → [dry-run fixture OR real Scoper call] → return ScopingBrief.
 *
 * Dry-run fixture path (CHP M2 confirmed decision):
 * - If DEFAULT_PROVIDER === 'dry_run' AND project_name === 'MeetingOps Copilot':
 *   returns FIXTURE_SCOPING_BRIEF with dry_run metadata.
 * - Otherwise dry-run returns a labeled error (no valid JSON from dry-run provider text).
 */

import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { IntakeSpecSchema } from '@/lib/schemas/intake.schema';
import { scoperCall } from '@/lib/domain/scoping';
import { getDefaultProvider } from '@/lib/providers/registry';
import { normalizeUnknownError } from '@/lib/utils/errors';
import { buildForgeDiagnostics } from '@/lib/utils/metadata';
import { loadTaxonomyIndex } from '@/lib/domain/taxonomy';
import { resolveModel } from '@/lib/utils/env';
import { FIXTURE_SCOPING_BRIEF } from '@/lib/domain/fixtures';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  // ── Parse and validate request body ────────────────────────────────────────
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = IntakeSpecSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Intake validation failed.',
        fields: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const intake = parsed.data;
  const provider = getDefaultProvider();

  // ── Dry-run fixture path ────────────────────────────────────────────────────
  if (provider.name === 'dry_run') {
    if (intake.project_name === 'MeetingOps Copilot') {
      let indexCount = 0;
      try { indexCount = loadTaxonomyIndex().length; } catch { /* non-fatal */ }
      // Return fixture with fresh IDs
      const brief = {
        ...FIXTURE_SCOPING_BRIEF,
        id: uuidv4(),
        intake_id: uuidv4(),
        _dry_run: true,
        _dry_run_label: '⚠️ Dry Run — No LLM. Not real AI. Fixture data for UI testing only.',
      };
      const diagnostics = buildForgeDiagnostics({
        provider: 'dry_run', model: 'dry-run-v1', run_type: 'dry_run',
        taxonomy_index_count: indexCount, selected_taxonomy_entry_count: 0,
      });
      return NextResponse.json({ brief, dry_run: true, diagnostics });
    }

    // Non-MeetingOps dry-run: return the parser error path
    return NextResponse.json(
      {
        error: {
          type: 'dry_run_no_fixture',
          user_message:
            '⚠️ Dry Run mode: no fixture is available for this project name. Load the "MeetingOps Copilot" demo to test the full pipeline with dry-run, or configure a real provider.',
          provider: 'dry_run',
          retryable: false,
        },
      },
      { status: 200 }
    );
  }

  // ── Real provider path ──────────────────────────────────────────────────────
  try {
    const result = await scoperCall(intake, provider);

    if (!result.ok) {
      return NextResponse.json(
        {
          error: {
            type: 'parser_error',
            stage: 'scoper',
            provider: provider.name,
            model: resolveModel('scoper', provider.name),
            user_message:
              'The Scoper could not produce a valid structured brief. You can retry or switch providers.',
            raw_excerpt: result.raw_excerpt,
            repair_attempted: result.repair_attempted,
            developer_details: result.error,
          },
        },
        { status: 200 }
      );
    }

    const brief = {
      ...result.brief,
      id: uuidv4(),
      intake_id: uuidv4(),
    };

    const diagnostics = buildForgeDiagnostics({
      provider: provider.name,
      model: result.metadata?.model ?? 'unknown',
      run_type: 'real_llm',
      taxonomy_index_count: result.taxonomy_index_count ?? 0,
      taxonomy_index_used_count: result.taxonomy_index_used_count ?? result.taxonomy_index_count ?? 0,
      selected_taxonomy_entry_count: 0,
    });

    return NextResponse.json({
      brief,
      provider_metadata: result.metadata ?? null,
      diagnostics,
    });
  } catch (err) {
    const normalized = normalizeUnknownError(err, provider.name);
    return NextResponse.json({ error: normalized }, { status: 200 });
  }
}
