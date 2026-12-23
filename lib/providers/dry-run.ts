/**
 * lib/providers/dry-run.ts
 *
 * Dry-run provider — for UI testing only.
 *
 * RULES (CHP §2 and §8):
 * - Always clearly labeled "Dry Run / No LLM".
 * - NEVER masquerades as real AI output.
 * - NEVER used as final demo proof.
 * - Must be excluded from final submission evidence.
 */

import type { ProviderClient, ProviderRequest, ProviderResponse } from './types';
import { makeMetadata } from '@/lib/utils/metadata';

const DRY_RUN_MODEL = 'dry-run-v1';

export const dryRunProvider: ProviderClient = {
  name: 'dry_run',

  isConfigured() {
    // Dry-run is always available — no credentials required.
    return true;
  },

  async call(req: ProviderRequest): Promise<ProviderResponse> {
    const userMessage = req.messages.findLast(m => m.role === 'user')?.content ?? '';
    const excerpt = userMessage.slice(0, 80);
    return {
      text: [
        'MeetingOps preview · No AI call was made.',
        'A live assistant would look for decisions, owners and deadlines in these notes.',
        excerpt ? `Last user message excerpt: "${excerpt}${userMessage.length > 80 ? '…' : ''}"` : '',
      ].filter(Boolean).join('\n'),
      metadata: makeMetadata('dry_run', DRY_RUN_MODEL, true, {
        base_url_label: 'none — dry run',
      }),
    };
  },
};
