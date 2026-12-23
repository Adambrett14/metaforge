'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { ProviderMetadata, ProviderName, ProviderResponse } from '@/lib/providers/types';
import type { ScopingBriefData } from '@/lib/schemas/scoping.schema';
import type { CompiledPromptPackageData } from '@/lib/schemas/compiledPrompt.schema';

const STORAGE_KEY = 'metaforge_provider';
type Availability = 'checking' | 'available' | 'unconfigured' | 'offline';
type Results = {
  '/api/forge/scope': {
    brief: ScopingBriefData;
    dry_run?: boolean;
    provider_metadata?: ProviderMetadata;
  };
  '/api/forge/compile': {
    compiled: CompiledPromptPackageData;
    diagnostics?: Record<string, unknown>;
  };
  '/api/llm': ProviderResponse;
};

interface Session {
  provider: ProviderName;
  availability: Availability;
  hasKey: boolean;
  ready: boolean;
  select: (choice: ProviderName) => void;
  setKey: (key: string) => void;
  post: <Path extends keyof Results>(path: Path, body: object) => Promise<Results[Path]>;
}

const Context = createContext<Session | null>(null);

export function useProviderSession() {
  const session = useContext(Context);
  if (!session) throw new Error('A ProviderSession is required.');
  return session;
}

export class RequestError extends Error {
  constructor(message: string, readonly type: string, readonly retryable: boolean) {
    super(message);
  }
}

export function ProviderSession({ children }: { children: ReactNode }) {
  const [provider, setProvider] = useState<ProviderName>('ollama');
  const [availability, setAvailability] = useState<Availability>('checking');
  // Only the provider name survives a reload. Keep credentials out of the
  // context value, form data, session storage, transcript and export.
  const visitorKey = useRef('');
  const [hasKey, setHasKey] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved === 'openai' || saved === 'dry_run') setProvider(saved);
    } catch { /* Storage is optional for the provider choice. */ }

    const controller = new AbortController();
    fetch('/api/provider-status', { cache: 'no-store', signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const { providers } = await res.json() as {
          providers: { name: string; configured: boolean }[];
        };
        const hosted = providers.find(({ name }) => name === 'ollama');
        if (!hosted) throw new Error();
        setAvailability(hosted.configured ? 'available' : 'unconfigured');
      })
      .catch(() => {
        if (!controller.signal.aborted) setAvailability('offline');
      });
    return () => controller.abort();
  }, []);

  function setKey(key: string) {
    visitorKey.current = key.trim();
    setHasKey(Boolean(visitorKey.current));
  }

  function select(choice: ProviderName) {
    if (choice !== 'openai') setKey('');
    setProvider(choice);
    try { sessionStorage.setItem(STORAGE_KEY, choice); } catch { /* In memory only. */ }
  }

  const ready = provider === 'openai' ? hasKey
    : provider === 'dry_run' || availability === 'available';

  async function post<Path extends keyof Results>(path: Path, body: object): Promise<Results[Path]> {
    if (!ready || (provider === 'openai' && !visitorKey.current)) {
      throw new RequestError('Check your model settings before continuing.', 'missing_config', false);
    }
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-MetaForge-Provider': provider,
    };
    if (provider === 'openai') headers.Authorization = `Bearer ${visitorKey.current}`;

    const response = await fetch(path, {
      method: 'POST',
      mode: 'same-origin',
      redirect: 'error',
      headers,
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || data.error) {
      const error = data?.error;
      if (provider === 'openai' && response.status === 401 &&
          headers.Authorization === `Bearer ${visitorKey.current}`) setKey('');
      throw new RequestError(
        error?.user_message || 'MetaForge could not complete this request. Please try again.',
        error?.type || 'invalid_response',
        error?.retryable ?? response.status >= 500,
      );
    }
    return data;
  }

  return (
    <Context.Provider value={{ provider, availability, hasKey, ready, select, setKey, post }}>
      {children}
    </Context.Provider>
  );
}
