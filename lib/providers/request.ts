import { NextResponse } from 'next/server';
import type { z } from 'zod';
import { ApiError, errorResponse } from '@/lib/utils/errors';
import { requestProvider } from './registry';
import type { ProviderClient, Stage } from './types';

const MAX_BODY_BYTES = 128 * 1024;

async function readInput(req: Request): Promise<unknown> {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type') ?? '')) {
    throw new ApiError(415, 'invalid_request', 'Send a JSON request.');
  }
  if (req.headers.get('sec-fetch-site') === 'cross-site') {
    throw new ApiError(403, 'invalid_request', 'Open MetaForge to make this request.');
  }
  const tooLarge = new ApiError(413, 'input_limit', 'The request is too large. Shorten your input.');
  if (Number(req.headers.get('content-length')) > MAX_BODY_BYTES) throw tooLarge;
  if (!req.body) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body.getReader();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        throw tooLarge;
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(400, 'invalid_request', 'Send a valid JSON request.');
  } finally {
    reader.releaseLock();
  }
}

export async function handleModelRequest<T>(
  req: Request,
  stage: Stage,
  schema: z.ZodType<T>,
  run: (input: T, provider: ProviderClient) => Promise<object>,
) {
  let provider: ProviderClient | undefined;
  try {
    const parsed = schema.safeParse(await readInput(req));
    if (!parsed.success) {
      throw new ApiError(400, 'invalid_request', 'Check the submitted fields and their length.');
    }
    provider = requestProvider(req, stage);
    const result = await run(parsed.data, provider);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return errorResponse(err, provider?.name);
  }
}
