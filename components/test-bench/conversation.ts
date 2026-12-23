import type { ProviderMessage, ProviderName } from '@/lib/providers/types';
import type { TranscriptMessage } from '@/lib/schemas/transcript.schema';

export const MESSAGE_LIMIT = 16_000;

// Send only complete recent turns. Never forward a previous provider's chat
// history to a newly selected provider or include transcript metadata.
export function chatMessages(history: TranscriptMessage[], text: string, provider: ProviderName) {
  const messages: ProviderMessage[] = [{ role: 'user', content: text }];
  let remaining = 24_000 - text.length;
  for (let i = history.length - 1; i > 0 && messages.length + 2 <= 12; i -= 2) {
    const answer = history[i];
    const question = history[i - 1];
    if (answer.role !== 'assistant' || answer.metadata?.provider !== provider || question.role !== 'user') break;
    const length = question.content.length + answer.content.length;
    if (length > remaining || question.content.length > MESSAGE_LIMIT || answer.content.length > MESSAGE_LIMIT) break;
    messages.unshift(
      { role: 'user', content: question.content },
      { role: 'assistant', content: answer.content },
    );
    remaining -= length;
  }
  return messages;
}
