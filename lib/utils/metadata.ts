// lib/utils/metadata.ts
// Provider metadata helpers + safe diagnostics builder.

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { ProviderMetadata, ProviderName } from '@/lib/providers/types';

export function makeMetadata(
  provider: ProviderName,
  model: string,
  success: boolean,
  options?: { base_url_label?: string; error_code?: string }
): ProviderMetadata {
  return {
    provider,
    model,
    base_url_label: options?.base_url_label,
    timestamp: new Date().toISOString(),
    success,
    error_code: options?.error_code,
  };
}

// ── Safe diagnostics ──────────────────────────────────────────────────────────

/**
 * Returns safe diagnostic metadata for a forge API response.
 * Never includes API keys, .env values, private prompt content, or raw file paths.
 */
export function buildForgeDiagnostics(opts: {
  provider: ProviderName;
  model: string;
  run_type: 'real_llm' | 'dry_run';
  /** Requested dialect as sent by the client */
  requested_dialect?: string;
  /** Effective dialect actually used (may differ if fallback applied) */
  effective_dialect?: string;
  taxonomy_source_count?: number;
  taxonomy_index_count: number;
  /** How many index entries were actually sent to the model (after shortlist filter) */
  taxonomy_index_used_count?: number;
  selected_taxonomy_entry_count: number;
  selected_taxonomy_ids?: string[];
  selected_taxonomy_names?: string[];
  compiler_template_name?: string;
}): Record<string, unknown> {
  const diag: Record<string, unknown> = {
    provider: opts.provider,
    model: opts.model,
    run_type: opts.run_type,
    taxonomy_index_count: opts.taxonomy_index_count,
    taxonomy_index_used_count: opts.taxonomy_index_used_count ?? opts.taxonomy_index_count,
  };

  if (opts.taxonomy_source_count !== undefined) {
    diag.taxonomy_source_count = opts.taxonomy_source_count;
  }

  if (opts.requested_dialect !== undefined) {
    // Keep legacy `dialect` field for backward-compat with existing UI reads
    diag.dialect = opts.requested_dialect;
    diag.requested_dialect = opts.requested_dialect;
    diag.effective_dialect = opts.effective_dialect ?? opts.requested_dialect;
    diag.selected_taxonomy_entry_count = opts.selected_taxonomy_entry_count;
    diag.selected_taxonomy_ids = opts.selected_taxonomy_ids ?? [];
    diag.selected_taxonomy_names = opts.selected_taxonomy_names ?? [];
    diag.compiler_template_name = opts.compiler_template_name ?? null;

    // Hash the template file so the UI can confirm it changed — never show content.
    if (opts.compiler_template_name) {
      try {
        const templatePath = path.join(
          process.cwd(), 'lib', 'prompts', 'templates', opts.compiler_template_name
        );
        const content = fs.readFileSync(templatePath, 'utf-8');
        diag.compiler_template_hash = crypto
          .createHash('sha256')
          .update(content)
          .digest('hex')
          .slice(0, 12);
        const stat = fs.statSync(templatePath);
        diag.compiler_template_updated_at = new Date(stat.mtimeMs).toISOString();
      } catch {
        diag.compiler_template_hash = null;
      }
    }
  }

  return diag;
}
