/**
 * lib/schemas/intake.schema.ts
 * Zod schema for IntakeSpec — single source of truth for validation and types.
 */

import { z } from 'zod';

export const IntakeSpecSchema = z.object({
  project_name: z.string().min(1, 'Project name is required').max(120),
  target_ai_worker_name: z.string().max(80).optional(),
  raw_concept: z
    .string()
    .min(10, 'Concept must be at least 10 characters')
    .max(2000, 'Concept is too long — keep under 2000 characters'),
  target_users: z.string().min(3, 'Target users is required').max(300),
  core_problem: z.string().min(5, 'Core problem is required').max(500),
  desired_outcome: z.string().min(5, 'Desired outcome is required').max(500),
  must_feel_like: z.string().max(300).optional(),
  constraints: z.array(z.string().max(200)).default([]),
  non_negotiables: z.array(z.string().max(200)).default([]),
  platform_context: z.string().max(300).optional(),
  privacy_notes: z.string().max(500).optional(),
  risk_notes: z.string().max(500).optional(),
  preferred_dialect: z
    .enum(['auto', 'symbolic_persona', 'pipeline_instruction'])
    .default('auto'),
});

export type IntakeSpecInput = z.infer<typeof IntakeSpecSchema>;

// ── MeetingOps Copilot seed (public — matches meetingops-demo-intake.md) ──────

export const MEETINGOPS_SEED: IntakeSpecInput = {
  project_name: 'MeetingOps Copilot',
  target_ai_worker_name: 'MeetingOps',
  raw_concept:
    'An AI co-worker that turns messy meeting notes into structured decisions, action items, risks, owners, and follow-ups.',
  target_users:
    'Project teams, team leads, scrum masters, and anyone responsible for meeting outcomes.',
  core_problem:
    'Meeting notes scatter; decisions, actions, and risks get lost or never assigned.',
  desired_outcome:
    'A structured, accountable post-meeting record that surfaces what was decided, who owns what, what risks emerged, and what needs follow-up.',
  must_feel_like:
    'Direct, organized, accountable — like a rigorous but efficient project coordinator.',
  constraints: [
    'No private-data leakage',
    'No hallucinated owners — if an owner is unknown, flag it explicitly',
    'Flag all unknowns rather than guessing',
  ],
  non_negotiables: [
    'Output must be structured and parseable',
    'Decisions must be clearly distinguished from action items',
    'Risks must be surfaced even if not explicitly mentioned in notes',
  ],
  platform_context:
    'Used in internal team settings; notes may contain project names, person names, and task references.',
  privacy_notes:
    'Do not store or repeat private personal information beyond what is needed for the structured output.',
  risk_notes:
    'Risk of hallucinated assignments — must flag unknown owners.',
  preferred_dialect: 'auto',
};
