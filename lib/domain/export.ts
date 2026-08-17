/**
 * lib/domain/export.ts
 * Export bundle logic — M3 implementation.
 *
 * RULE: Never include API keys, secrets, or personal eligibility details in export.
 * All export functions scrub any field named 'api_key', 'key', 'secret', or 'token'.
 */

import type { IntakeSpec } from '@/lib/domain/intake';
import type { ScopingBrief } from '@/lib/domain/scoping';
import type { CompiledPromptPackage } from '@/lib/domain/compiler';
import type { TestBenchTranscriptData } from '@/lib/schemas/transcript.schema';
import { transcriptToMarkdown } from '@/lib/domain/testbench';

export interface ExportBundle {
  intake: IntakeSpec;
  scoping_brief: ScopingBrief;
  compiled_prompt: CompiledPromptPackage;
  transcripts: TestBenchTranscriptData[];
  exported_at: string;
  /** Warnings surfaced at export time (e.g. dry-run included, private content). */
  warnings: string[];
}

// ── Bundle builder ────────────────────────────────────────────────────────────

export function buildExportBundle(
  intake: IntakeSpec,
  scoping_brief: ScopingBrief,
  compiled_prompt: CompiledPromptPackage,
  transcripts: TestBenchTranscriptData[] = []
): ExportBundle {
  const warnings: string[] = [];

  if (compiled_prompt.provider_used.provider === 'dry_run') {
    warnings.push(
      '⚠️ Dry Run — No LLM. This compiled prompt is fixture data for UI testing only, not real AI output.'
    );
  }

  const hasTranscriptDryRun = transcripts.some((t) =>
    t.notes.includes('dry_run_used')
  );
  if (hasTranscriptDryRun) {
    warnings.push(
      '⚠️ Dry Run — One or more Test Bench exchanges used dry_run (no real LLM). Not real AI output.'
    );
  }

  return {
    intake,
    scoping_brief,
    compiled_prompt,
    transcripts,
    exported_at: new Date().toISOString(),
    warnings,
  };
}

// ── Markdown export ───────────────────────────────────────────────────────────

export function exportToMarkdown(bundle: ExportBundle): string {
  const { compiled_prompt: c, scoping_brief: b, warnings } = bundle;

  const sections: string[] = [
    `# ${c.title}`,
    ``,
    `*Prompt version: ${c.prompt_version} | Dialect: ${c.dialect} | Exported: ${bundle.exported_at}*`,
    ``,
  ];

  if (warnings.length > 0) {
    sections.push(`## Warnings`);
    warnings.forEach((w) => sections.push(`> ${w}`));
    sections.push('');
  }

  sections.push(
    `## Provider`,
    `- Provider: ${c.provider_used.provider}`,
    `- Model: ${c.provider_used.model}`,
    `- Compiled at: ${c.provider_used.timestamp}`,
    ``
  );

  sections.push(`## System Prompt`, ``, c.system_prompt, ``);

  if (c.design_notes.length > 0) {
    sections.push(`## Design Notes`);
    c.design_notes.forEach((n) => sections.push(`- ${n}`));
    sections.push('');
  }

  if (c.assumptions_log.length > 0) {
    sections.push(`## Assumptions`);
    c.assumptions_log.forEach((a) => sections.push(`- ${a}`));
    sections.push('');
  }

  if (c.safety_notes.length > 0) {
    sections.push(`## Safety Notes`);
    c.safety_notes.forEach((s) => sections.push(`- ${s}`));
    sections.push('');
  }

  if (c.test_scenarios.length > 0) {
    sections.push(`## Test Scenarios`);
    c.test_scenarios.forEach((t) => sections.push(`- ${t}`));
    sections.push('');
  }

  sections.push(
    `## Scoping Summary`,
    `**One Job:** ${b.one_job}`,
    `**End Users:** ${b.end_users}`,
    `**Stakes:** ${b.stakes_tier} — ${b.stakes_reason}`,
    ``
  );

  if (bundle.transcripts.length > 0) {
    sections.push(`---`, ``);
    bundle.transcripts.forEach((t) => {
      sections.push(transcriptToMarkdown(t), '');
    });
  }

  return sections.join('\n');
}

// ── JSON export ───────────────────────────────────────────────────────────────

const SECRET_KEYS = new Set(['api_key', 'key', 'secret', 'token', 'apikey', 'api-key']);

function scrubSecrets(obj: unknown): unknown {
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(scrubSecrets);
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    result[k] = SECRET_KEYS.has(k.toLowerCase()) ? '[REDACTED]' : scrubSecrets(v);
  }
  return result;
}

export function exportToJson(bundle: ExportBundle): string {
  return JSON.stringify(scrubSecrets(bundle), null, 2);
}
