/**
 * app/api/forge/compile/route.ts
 *
 * POST /api/forge/compile
 *
 * Orchestrates: validate inputs → [dry-run fixture OR real Compiler call] → return CompiledPromptPackage.
 */

import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { ScopingBriefSchema } from '@/lib/schemas/scoping.schema';
import { compilerCall } from '@/lib/domain/compiler';
import { getDefaultProvider } from '@/lib/providers/registry';
import { normalizeUnknownError } from '@/lib/utils/errors';
import { buildForgeDiagnostics } from '@/lib/utils/metadata';
import { loadTaxonomyIndex } from '@/lib/domain/taxonomy';
import { FIXTURE_SCOPING_BRIEF, FIXTURE_COMPILED_PROMPT_PACKAGE } from '@/lib/domain/fixtures';
import type { DialectChoice } from '@/lib/domain/dialect';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { brief: rawBrief, dialectChoice } = body as Record<string, unknown>;

  // Validate brief
  const briefParsed = ScopingBriefSchema.safeParse(rawBrief);
  if (!briefParsed.success) {
    return NextResponse.json(
      { error: 'Invalid ScopingBrief.', fields: briefParsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  // Validate dialectChoice shape
  if (
    !dialectChoice ||
    typeof dialectChoice !== 'object' ||
    !('selected' in dialectChoice) ||
    !['pipeline_instruction', 'symbolic_persona'].includes((dialectChoice as Record<string,string>).selected)
  ) {
    return NextResponse.json({ error: 'Invalid dialectChoice.' }, { status: 400 });
  }

  const brief = briefParsed.data;
  const dialect = dialectChoice as DialectChoice;
  const provider = getDefaultProvider();

  // ── Helpers ─────────────────────────────────────────────────────────────────
  function loadSourceCount(): number {
    try {
      const p = path.join(process.cwd(), 'data', 'taxonomy', 'disciplines.source.json');
      const raw = fs.readFileSync(p, 'utf-8');
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.length : 0;
    } catch { return 0; }
  }

  const selectedIds = brief.selected_disciplines.map((d) => d.taxonomy_id);
  const selectedNames = brief.selected_disciplines.map((d) => d.name);
  const templateName = dialect.selected === 'pipeline_instruction'
    ? 'compiler-pipeline.prompt.md' : 'compiler-persona.prompt.md';

  // ── Dry-run fixture path ────────────────────────────────────────────────────
  if (provider.name === 'dry_run') {
    const isFixtureBrief = brief.one_job === FIXTURE_SCOPING_BRIEF.one_job;

    if (isFixtureBrief) {
      let indexCount = 0;
      try { indexCount = loadTaxonomyIndex().length; } catch { /* non-fatal */ }
      const compiled = {
        ...FIXTURE_COMPILED_PROMPT_PACKAGE,
        id: uuidv4(),
        intake_id: brief.intake_id ?? uuidv4(),
        scoping_brief_id: brief.id ?? uuidv4(),
        dialect: dialect.selected,
        created_at: new Date().toISOString(),
        _dry_run: true,
        _dry_run_label: '⚠️ Dry Run — No LLM. Not real AI. Fixture data for UI testing only.',
      };
      const diagnostics = buildForgeDiagnostics({
        provider: 'dry_run', model: 'dry-run-v1', run_type: 'dry_run',
        requested_dialect: dialect.selected,
        effective_dialect: dialect.selected,
        taxonomy_source_count: loadSourceCount(),
        taxonomy_index_count: indexCount,
        selected_taxonomy_entry_count: brief.selected_disciplines.length,
        selected_taxonomy_ids: selectedIds,
        selected_taxonomy_names: selectedNames,
        compiler_template_name: templateName,
      });
      return NextResponse.json({ compiled, dry_run: true, diagnostics });
    }

    return NextResponse.json(
      {
        error: {
          type: 'dry_run_no_fixture',
          user_message:
            '⚠️ Dry Run mode: no fixture is available for this scoping brief. Use the MeetingOps Copilot demo seed to test the full pipeline, or configure a real provider.',
          provider: 'dry_run',
          retryable: false,
        },
      },
      { status: 200 }
    );
  }

  // ── Real provider path ──────────────────────────────────────────────────────
  try {
    const ids = {
      id: uuidv4(),
      intake_id: brief.intake_id ?? uuidv4(),
      scoping_brief_id: brief.id ?? uuidv4(),
    };

    const result = await compilerCall(brief, dialect, provider, ids);

    if (!result.ok) {
      return NextResponse.json(
        {
          error: {
            type: 'parser_error',
            stage: 'compiler',
            user_message:
              'The Compiler could not produce a valid prompt package. You can retry or switch providers.',
            raw_excerpt: result.raw_excerpt,
            repair_attempted: result.repair_attempted,
            developer_details: result.error,
          },
        },
        { status: 200 }
      );
    }

    let indexCount = 0;
    try { indexCount = loadTaxonomyIndex().length; } catch { /* non-fatal */ }
    const diagnostics = buildForgeDiagnostics({
      provider: provider.name,
      model: result.compiled.provider_used.model,
      run_type: 'real_llm',
      requested_dialect: dialect.selected,
      effective_dialect: result.compiled.dialect ?? dialect.selected,
      taxonomy_source_count: loadSourceCount(),
      taxonomy_index_count: indexCount,
      selected_taxonomy_entry_count: brief.selected_disciplines.length,
      selected_taxonomy_ids: selectedIds,
      selected_taxonomy_names: selectedNames,
      compiler_template_name: templateName,
    });
    return NextResponse.json({ compiled: result.compiled, diagnostics });
  } catch (err) {
    const normalized = normalizeUnknownError(err, provider.name);
    return NextResponse.json({ error: normalized }, { status: 200 });
  }
}
