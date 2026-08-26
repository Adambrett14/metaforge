'use client';

/**
 * app/test-bench/page.tsx
 * Live Test Bench — M3 implementation.
 *
 * Visual redesign: Sub-Task 7 — two-column layout, token classes, Badge/Alert components.
 * All session storage, provider, send, and transcript logic unchanged.
 */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Nav from '@/components/layout/Nav';
import AppShell from '@/components/layout/AppShell';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Alert from '@/components/ui/Alert';
import ProviderSelector from '@/components/test-bench/ProviderSelector';
import type { CompiledPromptPackageData } from '@/lib/schemas/compiledPrompt.schema';
import type { TestBenchTranscriptData, TranscriptMessage } from '@/lib/schemas/transcript.schema';
import type { ProviderName } from '@/lib/providers/types';
import {
  createTranscript,
  appendUserMessage,
  appendAssistantMessage,
} from '@/lib/domain/testbench';

// ── Session storage keys ──────────────────────────────────────────────────────

const SESSION_KEY = 'metaforge_transcript';
const COMPILED_KEY = 'metaforge_compiled';

// ── Error shape from /api/llm ─────────────────────────────────────────────────

interface LLMError {
  type: string;
  user_message: string;
  retryable: boolean;
  provider?: string;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function TestBenchPage() {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement>(null);

  const [compiled, setCompiled] = useState<CompiledPromptPackageData | null>(null);
  const [transcript, setTranscript] = useState<TestBenchTranscriptData | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<ProviderName>('dry_run');
  const [selectedModel, setSelectedModel] = useState<string>('dry-run-v1');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<LLMError | null>(null);

  // ── Load from sessionStorage on mount ────────────────────────────────────
  useEffect(() => {
    try {
      const rawCompiled = sessionStorage.getItem(COMPILED_KEY);
      if (!rawCompiled) return;
      const pkg = JSON.parse(rawCompiled) as CompiledPromptPackageData;
      setCompiled(pkg);

      const rawTranscript = sessionStorage.getItem(SESSION_KEY);
      if (rawTranscript) {
        const prior = JSON.parse(rawTranscript) as TestBenchTranscriptData;
        if (prior.compiled_prompt_id === pkg.id) {
          setTranscript(prior);
          return;
        }
      }
      setTranscript(createTranscript(pkg));
    } catch {
      // Non-fatal — fresh transcript
    }
  }, []);

  // ── Scroll to bottom on new messages ─────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript?.messages.length]);

  function handleProviderSelect(provider: ProviderName, model: string) {
    setSelectedProvider(provider);
    setSelectedModel(model);
  }

  // ── Send message ──────────────────────────────────────────────────────────
  async function handleSend() {
    if (!compiled || !transcript || !input.trim() || sending) return;
    setSendError(null);

    const userText = input.trim();
    setInput('');
    setSending(true);

    const withUser = appendUserMessage(transcript, userText);
    setTranscript(withUser);

    try {
      const res = await fetch('/api/llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider,
          model: selectedModel,
          system: compiled.system_prompt,
          messages: [{ role: 'user', content: userText }],
        }),
      });

      const data = await res.json() as { text?: string; metadata?: Record<string, unknown>; error?: LLMError | string };

      if (data.error) {
        const err: LLMError =
          typeof data.error === 'object'
            ? data.error as LLMError
            : { type: 'unknown', user_message: String(data.error), retryable: true };
        setSendError(err);
        setTranscript(transcript);
        return;
      }

      if (!data.text || !data.metadata) {
        setSendError({ type: 'invalid_response', user_message: 'Provider returned an empty response.', retryable: true });
        setTranscript(transcript);
        return;
      }

      const providerMeta = {
        provider: (data.metadata.provider ?? selectedProvider) as ProviderName,
        model: (data.metadata.model ?? selectedModel) as string,
        timestamp: (data.metadata.timestamp ?? new Date().toISOString()) as string,
        success: (data.metadata.success ?? true) as boolean,
        base_url_label: data.metadata.base_url_label as string | undefined,
        error_code: data.metadata.error_code as string | undefined,
      };

      const withAssistant = appendAssistantMessage(
        withUser,
        data.text,
        providerMeta,
        compiled.prompt_version
      );

      setTranscript(withAssistant);
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(withAssistant)); } catch { /* storage full — non-fatal */ }
    } catch {
      setSendError({ type: 'provider_unavailable', user_message: 'Could not reach the provider. Is the dev server running?', retryable: true });
      setTranscript(transcript);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function resetChat() {
    if (!compiled) return;
    const fresh = createTranscript(compiled);
    setTranscript(fresh);
    setSendError(null);
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* */ }
  }

  function startOver() {
    ['metaforge_intake', 'metaforge_brief', 'metaforge_scope_meta',
      'metaforge_dialect', 'metaforge_compiled', SESSION_KEY].forEach((k) => {
      try { sessionStorage.removeItem(k); } catch { /* */ }
    });
    router.push('/intake');
  }

  // ── No compiled prompt ────────────────────────────────────────────────────
  if (compiled === null && typeof window !== 'undefined') {
    return (
      <>
        <Nav />
        <main className="py-12">
          <AppShell>
            <div className="text-center space-y-4">
              <p className="text-base font-semibold text-ink">No blueprint loaded.</p>
              <p className="text-sm text-ink-secondary">
                Go to Intake, describe your AI co-worker, compile a blueprint, then return here.
              </p>
              <a href="/intake" className="inline-block text-sm text-blueprint hover:underline">
                ← Go to Intake
              </a>
            </div>
          </AppShell>
        </main>
      </>
    );
  }

  const isDryRunSession = transcript?.notes.includes('dry_run_used') ?? false;

  return (
    <>
      <Nav />
      <main className="py-8">
        <AppShell>
          <div className="space-y-5">

            {/* Header */}
            <div>
              <h1 className="text-2xl font-bold text-ink mb-1">Test Bench</h1>
              {compiled && (
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-sm font-semibold text-ink">{compiled.title}</span>
                  <Badge variant="neutral">{compiled.prompt_version}</Badge>
                  <Badge variant="blueprint">
                    {compiled.dialect === 'pipeline_instruction' ? 'Pipeline' : 'Persona'}
                  </Badge>
                  <span className="text-xs text-ink-muted">
                    forged on {compiled.provider_used.provider} · {compiled.provider_used.model}
                  </span>
                </div>
              )}
            </div>

            {/* Dry-run session warning */}
            {isDryRunSession && (
              <Alert variant="dry-run">
                This session contains Dry Run exchanges — No LLM / Not real AI.
              </Alert>
            )}

            {/* Two-column layout */}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">

              {/* LEFT — Provider selector + chat + input */}
              <div className="space-y-4">

                {/* Provider selector */}
                <div className="rounded-lg p-4" style={{ background: 'rgba(255,249,252,0.88)', border: '1px solid #E9D7F5' }}>
                  <ProviderSelector onSelect={handleProviderSelect} />
                </div>

                {/* Chat window */}
                <div className="rounded-lg overflow-hidden" style={{ background: 'rgba(255,249,252,0.90)', border: '1px solid #E9D7F5', backdropFilter: 'blur(6px)' }}>
                  <div className="px-4 py-2.5 flex items-center justify-between" style={{ borderBottom: '1px solid #E9D7F5' }}>
                    <span className="text-xs font-semibold text-ink-muted uppercase tracking-wide">Conversation</span>
                    {transcript && transcript.messages.length > 0 && (
                      <Button variant="ghost" size="sm" onClick={resetChat}>
                        Reset chat
                      </Button>
                    )}
                  </div>

                  <div className="min-h-48 max-h-[28rem] overflow-y-auto p-4 space-y-4">
                    {!transcript || transcript.messages.length === 0 ? (
                      <div className="py-6 space-y-4">
                        <p className="text-sm text-ink-secondary text-center">
                          Send a message to test your AI co-worker.
                        </p>
                        <SuggestedInputs onSelect={setInput} />
                      </div>
                    ) : (
                      transcript.messages.map((msg, i) => (
                        <MessageBubble key={i} msg={msg} />
                      ))
                    )}
                    <div ref={bottomRef} />
                  </div>
                </div>

                {/* Send error */}
                {sendError && (
                  <Alert variant="error" title={sendError.type}>
                    {sendError.user_message}
                    {sendError.retryable && (
                      <button
                        onClick={handleSend}
                        className="ml-2 text-xs underline hover:no-underline"
                      >
                        Retry
                      </button>
                    )}
                  </Alert>
                )}

                {/* Input area */}
                <div className="space-y-2">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={sending || !compiled}
                    placeholder={
                      selectedProvider === 'dry_run'
                        ? 'Type a message… (Dry Run — No LLM will be called)'
                        : 'Type a message and press Enter or Send…'
                    }
                    rows={3}
                    className="w-full rounded-lg px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-focus-ring focus:ring-offset-1 resize-none disabled:opacity-50 transition-colors"
                    style={{ background: 'rgba(255,249,252,0.90)', border: '1px solid #D8B8F0' }}
                  />
                  <div className="flex items-center justify-between gap-3">
                    <Button variant="ghost" onClick={startOver}>← Start Over</Button>
                    <div className="flex gap-3">
                      <a
                        href="/export"
                        className="inline-flex items-center h-10 px-4 text-sm rounded-md transition-colors hover:bg-surface-muted"
                        style={{ border: '1px solid #D8B8F0', color: '#3B245C', background: '#FFF9FC' }}
                      >
                        Export →
                      </a>
                      <Button
                        variant="primary"
                        onClick={handleSend}
                        disabled={sending || !input.trim() || !compiled}
                        loading={sending}
                      >
                        Send
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT — Blueprint summary rail */}
              {compiled && (
                <aside className="space-y-4">
                  {/* Co-worker info */}
                  <div className="rounded-lg p-4 space-y-3" style={{ background: 'rgba(255,249,252,0.88)', border: '1px solid #E9D7F5', backdropFilter: 'blur(4px)' }}>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: '#5B2A86' }}>Co-Worker</p>
                      <p className="text-sm font-semibold text-ink">{compiled.title}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="blueprint">{compiled.provider_used.provider}</Badge>
                      {compiled.provider_used.model && (
                        <Badge variant="neutral">{compiled.provider_used.model}</Badge>
                      )}
                      {compiled.provider_used.provider === 'dry_run' && (
                        <Badge variant="dry-run">No LLM</Badge>
                      )}
                    </div>
                  </div>

                  {/* First safety note */}
                  {compiled.safety_notes.length > 0 && (
                    <div className="rounded-lg p-4" style={{ background: '#FFF3F8', border: '1px solid #E9D7F5' }}>
                      <p className="text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: '#7B668E' }}>Safety Note</p>
                      <p className="text-xs text-ink-muted">{compiled.safety_notes[0]}</p>
                    </div>
                  )}

                  {/* Test scenarios */}
                  {compiled.test_scenarios.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#7B668E' }}>Test Scenarios</p>
                      {compiled.test_scenarios.map((scenario, i) => (
                        <div
                          key={i}
                          className="rounded-lg p-3 space-y-2"
                          style={{ background: 'rgba(255,249,252,0.88)', border: '1px solid #E9D7F5' }}
                        >
                          <p className="text-xs text-ink-secondary">{scenario}</p>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setInput(scenario)}
                          >
                            Use this →
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </aside>
              )}
            </div>
          </div>
        </AppShell>
      </main>
    </>
  );
}

// ── Message bubble ─────────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: TranscriptMessage }) {
  if (msg.role === 'system_visible_note') {
    return (
      <div className="text-xs text-ink-muted text-center italic border-t border-border-soft pt-2">
        {msg.content}
      </div>
    );
  }

  const isUser = msg.role === 'user';
  const m = msg.metadata;
  const isDryRun = m?.run_type === 'dry_run';

  return (
    <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-1`}>
      {/* Dry-run badge — assistant only */}
      {!isUser && isDryRun && (
        <Badge variant="dry-run">⚠️ Dry Run — No LLM / Not real AI</Badge>
      )}

      {/* Bubble */}
      <div
        className="max-w-[85%] px-4 py-3 rounded-lg text-sm whitespace-pre-wrap"
        style={isUser ? {
          background: 'linear-gradient(135deg, #5B2A86 0%, #3B245C 100%)',
          color: '#FFF9FC',
          borderRadius: '14px 14px 2px 14px',
        } : {
          background: 'rgba(255,243,248,0.90)',
          border: '1px solid #E9D7F5',
          color: '#241638',
          borderRadius: '14px 14px 14px 2px',
        }}
      >
        {msg.content}
      </div>

      {/* Metadata footer — assistant only */}
      {!isUser && m && (
        <div className="text-xs text-ink-muted font-mono">
          {m.provider} · {m.model} · {new Date(m.timestamp).toLocaleTimeString()} · {m.prompt_version} · run_type: {m.run_type}
        </div>
      )}
    </div>
  );
}

// ── Suggested inputs ──────────────────────────────────────────────────────────

const LAUNCHOPS_SAMPLES = [
  "We're launching an AI study planner in 3 weeks. We have a landing page half done, a rough demo video, two student ambassadors, and a small email list. What's the critical path to launch?",
  "Here are the messy launch notes: Product is a Chrome extension for summarising class readings. Target users: undergrads. Budget: $0. Team: just me. What do I actually need to do this week?",
  "Act like my launch war room. Give me the next 48 hours of work only — no fluff, no long-term strategy. Just the highest-leverage actions right now.",
];

function SuggestedInputs({ onSelect }: { onSelect: (text: string) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-center" style={{ color: '#7B668E' }}>Try a sample input</p>
      {LAUNCHOPS_SAMPLES.map((sample, i) => (
        <button
          key={i}
          onClick={() => onSelect(sample)}
          className="w-full text-left rounded-lg px-3 py-2.5 text-xs text-ink-secondary transition-colors hover:bg-surface-muted"
          style={{ background: 'rgba(255,249,252,0.88)', border: '1px solid #E9D7F5' }}
        >
          {sample.length > 120 ? sample.slice(0, 120) + '…' : sample}
        </button>
      ))}
    </div>
  );
}
