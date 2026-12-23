/**
 * lib/schemas/compiledPrompt.schema.ts
 * Zod schema for CompiledPromptPackage — validates LLM Compiler output.
 */

import { z } from 'zod';
import { PROVIDERS } from '@/lib/providers/types';

// The LLM produces this inner shape (no provider/id fields — added server-side)
export const CompilerLLMOutputSchema = z.object({
  title: z.string().min(1),
  system_prompt: z
    .string()
    .min(100, 'system_prompt is too short to be a real prompt (min 100 chars)'),
  design_notes: z.array(z.string()).default([]),
  assumptions_log: z.array(z.string()).default([]),
  safety_notes: z.array(z.string()).default([]),
  test_scenarios: z.array(z.string()).default([]),
});

// Full package including server-added fields
export const CompiledPromptPackageSchema = CompilerLLMOutputSchema.extend({
  id: z.string(),
  intake_id: z.string(),
  scoping_brief_id: z.string(),
  dialect: z.enum(['symbolic_persona', 'pipeline_instruction']),
  prompt_version: z.string(),
  created_at: z.string(),
  provider_used: z.object({
    provider: z.enum(PROVIDERS),
    model: z.string(),
    base_url_label: z.string().optional(),
    timestamp: z.string(),
    success: z.boolean(),
    error_code: z.string().optional(),
  }),
});

export type CompiledPromptPackageData = z.infer<typeof CompiledPromptPackageSchema>;
