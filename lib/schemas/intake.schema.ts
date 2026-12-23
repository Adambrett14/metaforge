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
  constraints: z.array(z.string().max(200)).max(32).default([]),
  non_negotiables: z.array(z.string().max(200)).max(32).default([]),
  platform_context: z.string().max(300).optional(),
  privacy_notes: z.string().max(500).optional(),
  risk_notes: z.string().max(500).optional(),
  preferred_dialect: z
    .enum(['auto', 'symbolic_persona', 'pipeline_instruction'])
    .default('auto'),
});

export type IntakeSpecInput = z.infer<typeof IntakeSpecSchema>;

// ── MeetingOps Copilot seed (kept for reference / dry-run fixture compat) ─────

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

// ── LaunchOps War Room Copilot seed (final demo) ──────────────────────────────

export const LAUNCHOPS_SEED: IntakeSpecInput = {
  project_name: 'LaunchOps War Room Copilot',
  target_ai_worker_name: 'LaunchOps War Room Copilot',
  raw_concept:
    'I want an AI co-worker that helps small teams, student founders, indie builders, and product leads turn a messy product launch idea into a clear launch operating plan. It should take scattered notes about the product, audience, timeline, assets, risks, dependencies, goals, and unknowns, then produce a structured launch plan with workstreams, milestones, owner questions, asset checklist, risk register, decision log, and go/no-go criteria.',
  target_users:
    'Student founders, indie makers, startup teams, product managers, marketing leads, and small business operators preparing a launch without a full operations team.',
  core_problem:
    'Launches fail because teams start with scattered ideas instead of an operating plan. They forget dependencies, underdefine owners, miss required assets, ignore risks, and do not create a clear go/no-go checklist before launch week.',
  desired_outcome:
    'The user should leave with a practical launch command center: prioritized workstreams, timeline, dependencies, risks, unresolved questions, asset checklist, decision log, and next actions they can use immediately.',
  must_feel_like:
    'Sharp, organized, strategic, practical, calm under pressure, and slightly like a launch producer running a war room.',
  constraints: [
    'Do not invent facts, owners, launch dates, budgets, analytics, or commitments',
    'Separate stated facts from assumptions',
    'If information is missing, ask targeted questions or mark it as unknown',
    'Keep the plan realistic for a small team',
    'Do not pretend to access calendars, analytics, ad accounts, files, or private company data',
    'Avoid generic motivational advice',
    'Produce structured outputs that can be copied into a project tracker',
    'Must identify dependencies and blockers',
    'Must produce a risk register',
    'Must produce launch workstreams',
    'Must produce owner questions when owners are not provided',
    'Must include a go/no-go checklist',
    'Must keep unknowns visible instead of filling them in',
  ],
  non_negotiables: [
    'Output must be structured and parseable',
    'Risks, dependencies, and blockers must be surfaced even if not explicitly mentioned',
    'Unknown owners must be flagged — never invented',
    'Go/no-go criteria must always be included',
  ],
  platform_context:
    'Local web app demo. The generated AI co-worker will be tested in MetaForge Test Bench and exported as Markdown.',
  privacy_notes:
    'Do not request sensitive business, customer, payment, or private analytics data. Use placeholders when private details are unnecessary.',
  risk_notes:
    'Bad launch plans can waste time, confuse teams, or cause missed commitments, but the user remains responsible for business decisions.',
  preferred_dialect: 'auto',
};
