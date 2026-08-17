/**
 * lib/domain/dialect.ts
 * Dialect recommendation — deterministic heuristic, no LLM call.
 */

import type { ScopingBriefData } from '@/lib/schemas/scoping.schema';

// ── Types ─────────────────────────────────────────────────────────────────────

export type DialectType = 'symbolic_persona' | 'pipeline_instruction';

export interface DialectChoice {
  selected: DialectType;
  source: 'auto_recommended' | 'user_override';
  reason: string;
}

// ── Recommendation heuristic ──────────────────────────────────────────────────

const PIPELINE_KEYWORDS = [
  'workflow', 'process', 'decision', 'coordination', 'coordinate',
  'structured', 'output', 'action item', 'task', 'pipeline',
  'meeting', 'summary', 'report', 'analyse', 'analyze', 'track',
  'organise', 'organize', 'accountable', 'agenda', 'follow-up',
  'operations', 'productivity', 'schedule', 'planning', 'project',
];

const PERSONA_KEYWORDS = [
  'voice', 'personality', 'roleplay', 'character', 'persona',
  'companion', 'empathy', 'emotional', 'relationship', 'mentor',
  'coach', 'friend', 'tone', 'brand', 'creative writing',
];

function containsKeyword(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

/**
 * Recommends a dialect based on the ScopingBrief.
 * Always returns pipeline_instruction as the default (safe choice for future-of-work bots).
 */
export function recommendDialect(brief: ScopingBriefData): DialectChoice {
  // Trust the Scoper's recommendation if it produced one
  if (brief.recommended_dialect) {
    return {
      selected: brief.recommended_dialect,
      source: 'auto_recommended',
      reason: brief.recommendation_reason
        ?? `Recommended by Scoper Agent based on the scoping brief.`,
    };
  }

  // Heuristic fallback
  const signals = `${brief.one_job} ${brief.core_workflow}`;
  const hasPersonaSignals = containsKeyword(signals, PERSONA_KEYWORDS);
  const hasPipelineSignals = containsKeyword(signals, PIPELINE_KEYWORDS);

  if (hasPersonaSignals && !hasPipelineSignals) {
    return {
      selected: 'symbolic_persona',
      source: 'auto_recommended',
      reason:
        'The brief shows strong persona/voice signals and no clear workflow structure — Symbolic Persona dialect is recommended.',
    };
  }

  // Default: pipeline_instruction (CHP §4 MUST §4 heuristic)
  return {
    selected: 'pipeline_instruction',
    source: 'auto_recommended',
    reason:
      'The brief describes a workflow, decision-support, or coordination task — Pipeline/Instruction dialect produces structured, auditable output suited to this use case.',
  };
}

/**
 * Records a user-supplied dialect override, preserving the original recommendation context.
 */
export function applyUserDialectOverride(
  existing: DialectChoice,
  selected: DialectType
): DialectChoice {
  return {
    selected,
    source: 'user_override',
    reason: `User overrode the auto-recommendation of "${existing.selected}" and selected "${selected}".`,
  };
}
