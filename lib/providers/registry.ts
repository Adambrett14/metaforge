import { ApiError, providerFailure } from '@/lib/utils/errors';
import { hostKey, resolveModel } from '@/lib/utils/env';
import { makeMetadata } from '@/lib/utils/metadata';
import { reserveHostedCall } from './quota';
import { dryRunProvider } from './dry-run';
import { PROVIDERS, type ProviderClient, type Stage } from './types';

const labels = {
  ollama: 'Gemma 4 31B · Ollama Cloud',
  openai: 'GPT-5.4 mini · Your OpenAI key',
  dry_run: 'MeetingOps preview · No AI calls',
} as const;

export function listConfiguredProviders() {
  return PROVIDERS.map(name => ({
    name, label: labels[name], model: resolveModel('testbench', name),
    configured: name !== 'ollama' || Boolean(hostKey()),
  }));
}

const urls = {
  ollama: 'https://ollama.com/api/chat',
  openai: 'https://api.openai.com/v1/chat/completions',
} as const;

const outputLimits = { scoper: 3072, compiler: 6144, testbench: 2048 } as const;

// A fresh client per request keeps visitors' keys out of shared mutable state.
// Neither prompts nor credentials can select a destination or change the model.
export function requestProvider(req: Request, stage: Stage): ProviderClient {
  const name = req.headers.get('X-MetaForge-Provider') ?? 'ollama';
  const auth = req.headers.get('Authorization');
  if (name !== 'openai' && auth !== null) {
    throw new ApiError(400, 'invalid_request', 'Only OpenAI accepts a visitor API key.');
  }
  if (name === 'dry_run') return dryRunProvider;
  if (name !== 'ollama' && name !== 'openai') {
    throw new ApiError(400, 'invalid_provider', 'Choose Gemma, OpenAI or the MeetingOps preview.');
  }

  const key = name === 'ollama' ? hostKey() : /^Bearer (sk-[\w-]{12,500})$/i.exec(auth ?? '')?.[1];
  if (!key) {
    if (name === 'openai') {
      throw new ApiError(401, 'missing_config', 'Enter your OpenAI API key to continue.');
    }
    throw new ApiError(503, 'missing_config',
      'The owner needs to connect Ollama Cloud. You can still use your own OpenAI key or the preview.');
  }

  const model = resolveModel(stage, name);
  const maxTokens = outputLimits[stage];
  return {
    name,
    isConfigured: () => true,
    async call(input) {
      const messages = input.system
        ? [{ role: 'system', content: input.system }, ...input.messages]
        : input.messages;
      if (Buffer.byteLength(JSON.stringify(messages)) > 144 * 1024) {
        throw new ApiError(413, 'input_limit', 'Please shorten the brief or conversation and try again.');
      }
      const body = name === 'ollama'
        ? { model, messages, stream: false, think: false,
            options: { temperature: stage === 'testbench' ? 0.6 : 0.2, num_predict: maxTokens } }
        : { model, messages, stream: false, store: false, max_completion_tokens: maxTokens,
            ...(stage === 'testbench' ? {} : { response_format: { type: 'json_object' } }) };

      if (req.signal.aborted) throw new ApiError(408, 'cancelled', 'Request cancelled.');
      if (name === 'ollama') await reserveHostedCall();
      try {
        const response = await fetch(urls[name], {
          method: 'POST', cache: 'no-store', redirect: 'error',
          signal: AbortSignal.any([req.signal, AbortSignal.timeout(90000)]),
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
          body: JSON.stringify(body),
        });
        if (!response.ok) throw providerFailure(response.status, name);
        const data = await response.json();
        const answer = name === 'ollama' ? data : data?.choices?.[0];
        const text = answer?.message?.content;
        if (answer?.done_reason === 'length' || answer?.finish_reason === 'length') {
          throw new ApiError(502, 'invalid_response', 'The answer was cut off. Try a shorter request.', true);
        }
        if (typeof text !== 'string' || !text.trim() || text.includes(key) ||
            data?.error || answer?.done === false || answer?.message?.refusal) {
          throw new ApiError(502, 'invalid_response', 'The model returned no usable answer. Please retry.', true);
        }
        return {
          text: text.trim(),
          metadata: makeMetadata(name, model, true, { base_url_label: new URL(urls[name]).hostname }),
        };
      } catch (err) {
        if (err instanceof ApiError) throw err;
        if (err instanceof Error && ['AbortError', 'TimeoutError'].includes(err.name)) {
          throw new ApiError(504, 'timeout', 'The model took too long to answer. Try again.', true);
        }
        throw providerFailure(502, name);
      }
    },
  };
}
