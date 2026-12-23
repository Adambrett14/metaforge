import { NextResponse } from 'next/server';
import type { ProviderName } from '@/lib/providers/types';

// Only these app-authored messages may reach a client. Upstream response bodies
// and exception messages may contain credentials, prompts or infrastructure details.
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly type: string,
    message: string,
    readonly retryable = false,
  ) {
    super(message);
  }
}

export function errorResponse(err: unknown, provider?: ProviderName) {
  const safe = err instanceof ApiError
    ? err
    : new ApiError(500, 'unknown', 'MetaForge could not finish this request. Please try again.', true);
  return NextResponse.json({
    error: { type: safe.type, user_message: safe.message, retryable: safe.retryable, provider },
  }, { status: safe.status, headers: { 'Cache-Control': 'no-store' } });
}

export function providerFailure(status: number, name: 'ollama' | 'openai') {
  const byok = name === 'openai';
  if (status === 401 || status === 403 || status === 404) {
    return new ApiError(byok ? 401 : 503, 'auth_failed', byok
      ? 'Check your OpenAI key and its access to GPT-5.4 mini.'
      : 'The hosted Gemma model is unavailable. The owner needs to check Ollama access.');
  }
  if (status === 402 || status === 429) {
    return new ApiError(429, 'rate_limited', byok
      ? 'Check your OpenAI billing or rate limit before retrying.'
      : 'The hosted Gemma allowance is unavailable. Try later or use your own OpenAI key.', true);
  }
  return new ApiError(502, 'provider_unavailable',
    byok ? 'OpenAI could not complete the request.' : 'Ollama could not complete the request.', true);
}
