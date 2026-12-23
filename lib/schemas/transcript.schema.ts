/**
 * lib/schemas/transcript.schema.ts
 * Zod schema for TestBenchTranscript — M3 implementation.
 *
 * CORRECTION (M3): per-message metadata is stored on every assistant message,
 * not just at the transcript level. run_type is distinct from provider:
 *   provider: 'ollama' | 'openai' | 'dry_run'
 *   run_type: 'real_llm' | 'dry_run'
 */

import { z } from 'zod';
import { PROVIDERS } from '@/lib/providers/types';

// ── Per-message metadata (stored on every assistant message) ─────────────────

export const MessageMetadataSchema = z.object({
  provider: z.enum(PROVIDERS),
  model: z.string(),
  timestamp: z.string(),
  prompt_version: z.string(),
  /** real_llm = actual provider call; dry_run = no LLM, UI testing only */
  run_type: z.enum(['real_llm', 'dry_run']),
  success: z.boolean(),
  error_code: z.string().optional(),
  base_url_label: z.string().optional(),
});

export type MessageMetadata = z.infer<typeof MessageMetadataSchema>;

// ── Message ──────────────────────────────────────────────────────────────────

export const TranscriptMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system_visible_note']),
  content: z.string(),
  timestamp: z.string(),
  /** Present on assistant messages only */
  metadata: MessageMetadataSchema.optional(),
});

export type TranscriptMessage = z.infer<typeof TranscriptMessageSchema>;

// ── Transcript ───────────────────────────────────────────────────────────────

export const TestBenchTranscriptSchema = z.object({
  id: z.string(),
  compiled_prompt_id: z.string(),
  messages: z.array(TranscriptMessageSchema),
  prompt_version: z.string(),
  notes: z.array(z.string()),
});

export type TestBenchTranscriptData = z.infer<typeof TestBenchTranscriptSchema>;
