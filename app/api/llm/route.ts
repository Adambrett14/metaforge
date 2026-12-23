import { z } from 'zod';
import { handleModelRequest } from '@/lib/providers/request';
import { resolveModel } from '@/lib/utils/env';

export const runtime = 'nodejs';
export const maxDuration = 100;

const Chat = z.strictObject({
  system: z.string().trim().min(1).max(32000),
  messages: z.array(z.strictObject({
    role: z.enum(['user', 'assistant']),
    content: z.string().trim().min(1).max(16000),
  })).min(1).max(12),
}).refine(({ messages }) =>
  messages.at(-1)?.role === 'user' &&
  messages.reduce((n, message) => n + message.content.length, 0) <= 24000
);

export async function POST(req: Request) {
  return handleModelRequest(req, 'testbench', Chat, async (input, provider) =>
    provider.call({
      ...input,
      provider: provider.name,
      model: resolveModel('testbench', provider.name),
    })
  );
}
