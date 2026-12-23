'use client';

import { useRef } from 'react';
import { useProviderSession } from './ProviderSession';
import Button from '@/components/ui/Button';

const choices = [
  { id: 'ollama', title: 'Gemma 4 31B', detail: 'Ollama Cloud · Hosted' },
  { id: 'openai', title: 'GPT-5.4 mini', detail: 'OpenAI · Your key' },
  { id: 'dry_run', title: 'MeetingOps preview', detail: 'Fixed sample · No AI' },
] as const;

interface Props {
  busy?: boolean;
  allowPreview?: boolean;
  onChange?: () => void;
}

export default function ProviderSelector({ busy, allowPreview = true, onChange }: Props) {
  const { provider, availability, select, hasKey, setKey } = useProviderSession();
  const input = useRef<HTMLInputElement>(null);

  function connectVisitorKey() {
    const field = input.current;
    if (!field) return;
    const key = field.value.trim();
    field.setCustomValidity(/^sk-[\w-]{12,500}$/i.test(key) ? '' : 'Enter a valid OpenAI API key starting with sk-.');
    if (!field.reportValidity()) return;
    setKey(key);
    field.value = '';
    onChange?.();
  }

  return (
    <fieldset className="min-w-0 rounded-lg border border-border-soft bg-surface/90 p-4 shadow-card" disabled={busy}>
      <legend className="sr-only">Choose a model</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {choices.map(({ id, title, detail }) => {
          const selected = id === provider;
          const disabled = id === 'dry_run' && !allowPreview;
          return (
            <label
              key={id}
              className={`flex items-center gap-2.5 rounded-md border px-3 py-2.5 transition-colors focus-within:ring-2 focus-within:ring-focus-ring ${disabled
                ? 'cursor-not-allowed border-border-soft opacity-60'
                : selected
                  ? 'border-blueprint bg-blueprint-soft'
                  : 'cursor-pointer border-border-soft hover:border-blueprint'
              }`}
            >
              <input
                type="radio" name="provider" value={id} checked={selected} disabled={disabled}
                className="shrink-0 accent-blueprint"
                onChange={() => { select(id); onChange?.(); }}
              />
              <span>
                <span className="block text-sm font-semibold text-ink">{title}</span>
                <span className="block text-xs text-ink-secondary">
                  {disabled ? 'Start a preview in Intake' : detail}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <div className="mt-3 text-xs leading-relaxed text-ink-secondary" aria-live="polite">
        {provider === 'ollama' && (
          availability === 'checking' ? 'Checking Ollama Cloud…'
          : availability === 'unconfigured' ? 'Hosted AI is unavailable until the site owner connects Ollama. Choose another option to continue.'
          : availability === 'offline' ? 'Could not check Ollama Cloud. Reload the page or choose another option.'
          : 'The host covers your usage. MetaForge sends your input to Ollama Cloud.'
        )}
        {provider === 'dry_run' && (allowPreview
          ? 'Explore a prewritten MeetingOps example. This preview uses no credits.'
          : 'To compile this custom brief, select a live model.')}
        {provider === 'openai' && (
          <div className="space-y-2">
            <p>
              OpenAI bills your account. Each request sends your input and API key through the MetaForge server to OpenAI.
              MetaForge keeps the key only in memory and clears it when you reload, disconnect or switch models.
            </p>
            {hasKey ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold">Key loaded for this tab</span>
                <Button type="button" variant="secondary" size="sm" onClick={() => setKey('')}>Disconnect</Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={input} type="password" autoComplete="off" spellCheck={false} autoCapitalize="none"
                  placeholder="Enter your OpenAI API key" aria-label="OpenAI API key"
                  className="w-full sm:w-auto min-w-0 flex-1 basis-56 rounded-md border border-border-default bg-white px-3 py-2 text-sm text-ink focus:ring-2 focus:ring-focus-ring"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      connectVisitorKey();
                    }
                  }}
                />
                <Button type="button" variant="secondary" size="sm" onClick={connectVisitorKey}>Use key</Button>
              </div>
            )}
          </div>
        )}
      </div>
    </fieldset>
  );
}
