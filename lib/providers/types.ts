export const PROVIDERS = ['ollama', 'openai', 'dry_run'] as const;
export type ProviderName = typeof PROVIDERS[number];
export type Stage = 'scoper' | 'compiler' | 'testbench';

export interface ProviderMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ProviderRequest {
  system?: string;
  messages: ProviderMessage[];
  model: string;
  provider: ProviderName;
}

export interface ProviderMetadata {
  provider: ProviderName;
  model: string;
  base_url_label?: string;
  timestamp: string;
  success: boolean;
  error_code?: string;
}

export interface ProviderResponse {
  text: string;
  metadata: ProviderMetadata;
}

export interface ProviderClient {
  name: ProviderName;
  isConfigured: () => boolean;
  call: (request: ProviderRequest) => Promise<ProviderResponse>;
}
