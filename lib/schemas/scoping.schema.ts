/**
 * lib/schemas/scoping.schema.ts
 * Zod schema for ScopingBrief — used to validate LLM parser output.
 */

import { z } from 'zod';

export const SelectedDisciplineSchema = z.object({
  taxonomy_id: z.string().min(1),
  name: z.string().min(1),
  reason: z.string().min(1),
  contribution_to_bot: z.string().min(1),
  priority: z.enum(['core', 'supporting', 'optional']),
});

export const ScopingBriefSchema = z.object({
  one_job: z.string().min(1),
  user_goal: z.string().min(1),
  end_users: z.string().min(1),
  core_workflow: z.string().min(1),
  stakes_tier: z.enum(['tier0', 'tier1', 'tier2', 'tier3']),
  stakes_reason: z.string().min(1),
  selected_disciplines: z
    .array(SelectedDisciplineSchema).max(12)
    .min(1, 'At least one discipline must be selected'),
  assumptions: z.array(z.string()).default([]),
  open_questions: z.array(z.string()).default([]),
  must_have_capabilities: z.array(z.string()).default([]),
  should_have_capabilities: z.array(z.string()).default([]),
  out_of_scope: z.array(z.string()).default([]),
  recommended_dialect: z.enum(['symbolic_persona', 'pipeline_instruction']),
  recommendation_reason: z.string().min(1),
  // Server-added fields (not from LLM)
  id: z.string().optional(),
  intake_id: z.string().optional(),
});

export type ScopingBriefData = z.infer<typeof ScopingBriefSchema>;
