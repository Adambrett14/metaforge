/**
 * lib/domain/testbench.ts
 * Test Bench session logic — M3 implementation.
 *
 * Pure data functions — no LLM calls here.
 * run_type is distinct from provider:
 *   run_type: 'real_llm' = real provider call
 *   run_type: 'dry_run'  = no LLM, UI testing only
 */

import { v4 as uuidv4 } from 'uuid';
import type { ProviderMetadata } from '@/lib/providers/types';
import type { CompiledPromptPackageData } from '@/lib/schemas/compiledPrompt.schema';
import type { MessageMetadata, TranscriptMessage, TestBenchTranscriptData } from '@/lib/schemas/transcript.schema';

// Re-export for consumers that import from this module
export type { TestBenchTranscriptData as TestBenchTranscript };
export type { TranscriptMessage as TestBenchMessage };
export type { MessageMetadata };

// ── run_type helper ───────────────────────────────────────────────────────────

export function resolveRunType(provider: string): 'real_llm' | 'dry_run' {
  return provider === 'dry_run' ? 'dry_run' : 'real_llm';
}

// ── Build per-message metadata from provider response ────────────────────────

export function buildMessageMetadata(
  providerMeta: ProviderMetadata,
  promptVersion: string
): MessageMetadata {
  return {
    provider: providerMeta.provider,
    model: providerMeta.model,
    timestamp: providerMeta.timestamp,
    prompt_version: promptVersion,
    run_type: resolveRunType(providerMeta.provider),
    success: providerMeta.success,
    error_code: providerMeta.error_code,
    base_url_label: providerMeta.base_url_label,
  };
}

// ── Transcript factory ────────────────────────────────────────────────────────

export function createTranscript(compiled: CompiledPromptPackageData): TestBenchTranscriptData {
  return {
    id: uuidv4(),
    compiled_prompt_id: compiled.id,
    messages: [],
    prompt_version: compiled.prompt_version,
    notes: [],
  };
}

// ── Immutable message appenders ───────────────────────────────────────────────

export function appendUserMessage(
  transcript: TestBenchTranscriptData,
  content: string
): TestBenchTranscriptData {
  const msg: TranscriptMessage = {
    role: 'user',
    content,
    timestamp: new Date().toISOString(),
  };
  return { ...transcript, messages: [...transcript.messages, msg] };
}

export function appendAssistantMessage(
  transcript: TestBenchTranscriptData,
  content: string,
  providerMeta: ProviderMetadata,
  promptVersion: string
): TestBenchTranscriptData {
  const meta = buildMessageMetadata(providerMeta, promptVersion);
  const msg: TranscriptMessage = {
    role: 'assistant',
    content,
    timestamp: meta.timestamp,
    metadata: meta,
  };

  // Add dry-run note to transcript.notes if not already present
  const notes = [...transcript.notes];
  if (meta.run_type === 'dry_run' && !notes.includes('dry_run_used')) {
    notes.push('dry_run_used');
  }

  return { ...transcript, messages: [...transcript.messages, msg], notes };
}

export function appendSystemNote(
  transcript: TestBenchTranscriptData,
  content: string
): TestBenchTranscriptData {
  const msg: TranscriptMessage = {
    role: 'system_visible_note',
    content,
    timestamp: new Date().toISOString(),
  };
  return { ...transcript, messages: [...transcript.messages, msg] };
}

// ── Markdown export ───────────────────────────────────────────────────────────

export function transcriptToMarkdown(transcript: TestBenchTranscriptData): string {
  const lines: string[] = [
    `## Test Bench Transcript`,
    ``,
    `**Compiled prompt:** ${transcript.compiled_prompt_id}`,
    `**Prompt version:** ${transcript.prompt_version}`,
    transcript.notes.includes('dry_run_used')
      ? `> ⚠️ **Dry Run — No LLM. Not real AI.** This transcript contains dry-run output.\n`
      : '',
    `---`,
    ``,
  ];

  for (const msg of transcript.messages) {
    if (msg.role === 'user') {
      lines.push(`**User** *(${msg.timestamp})*`);
      lines.push(msg.content);
      lines.push('');
    } else if (msg.role === 'assistant') {
      const m = msg.metadata;
      const metaLine = m
        ? `*${m.provider} · ${m.model} · ${m.timestamp} · ${m.prompt_version} · run_type: ${m.run_type}*`
        : `*${msg.timestamp}*`;
      lines.push(`**Assistant** ${metaLine}`);
      if (m?.run_type === 'dry_run') {
        lines.push(`> ⚠️ Dry Run — No LLM / Not real AI`);
      }
      lines.push(msg.content);
      lines.push('');
    } else if (msg.role === 'system_visible_note') {
      lines.push(`> **Note:** ${msg.content}`);
      lines.push('');
    }
  }

  return lines.filter((l) => l !== undefined).join('\n');
}
