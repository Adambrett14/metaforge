import type { ProviderName, Stage } from '@/lib/providers/types';

// The Ollama CLI alias gemma4:31b-cloud is gemma4:31b on the hosted API.
// Never accept a model name, base URL, or the host's credentials from a visitor.
const models = {
  ollama: 'gemma4:31b',
  openai: 'gpt-5.4-mini',
  dry_run: 'dry-run-v1',
} as const;

export function resolveModel(_stage: Stage, provider: ProviderName): string {
  return models[provider];
}

export function hostKey() {
  return process.env.OLLAMA_API_KEY?.trim() || '';
}
