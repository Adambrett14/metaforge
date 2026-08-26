'use client';

/**
 * app/forge/page.tsx
 * Forge stepper — 3 steps driven by sessionStorage.
 * sessionStorage keys: metaforge_intake, metaforge_brief, metaforge_dialect, metaforge_compiled
 *
 * Visual redesign: Sub-Task 6 — Blueprint Studio aesthetic.
 * Logic unchanged.
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Nav from '@/components/layout/Nav';
import AppShell from '@/components/layout/AppShell';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Alert from '@/components/ui/Alert';
import Collapsible from '@/components/ui/Collapsible';
import PromptPanel from '@/components/ui/PromptPanel';
import { recommendDialect, applyUserDialectOverride as _applyUserDialectOverride, type DialectChoice, type DialectType } from '@/lib/domain/dialect';
import type { ScopingBriefData } from '@/lib/schemas/scoping.schema';
import type { CompiledPromptPackageData } from '@/lib/schemas/compiledPrompt.schema';

type Step = 'scope_review' | 'dialect' | 'compiling' | 'prompt_ready' | 'error';
type ForgeDiagnostics = Record<string, unknown>;

/** Structured error surfaced from API — safe, no secrets */
type ForgeError = {
  message: string;
  provider?: string;
  model?: string;
  stage?: string;
  type?: string;
  raw_excerpt?: string;
};

const STAKES_LABELS: Record<string, string> = {
  tier0: 'Tier 0 — Low risk',
  tier1: 'Tier 1 — Operational',
  tier2: 'Tier 2 — Team impact',
  tier3: 'Tier 3 — High stakes',
};

type ScopeMeta = {
  dry_run: boolean;
  provider: string | null;
  model: string | null;
  timestamp: string | null;
};

export default function ForgePage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('scope_review');
  const [brief, setBrief] = useState<ScopingBriefData | null>(null);
  const [scopeMeta, setScopeMeta] = useState<ScopeMeta | null>(null);
  const [dialectChoice, setDialectChoice] = useState<DialectChoice | null>(null);
  const [selectedDialect, setSelectedDialect] = useState<DialectType>('pipeline_instruction');
  const [compiled, setCompiled] = useState<CompiledPromptPackageData | null>(null);
  const [compileDiagnostics, setCompileDiagnostics] = useState<ForgeDiagnostics | null>(null);
  const [error, setError] = useState<ForgeError | null>(null);
  const [, setCompiling] = useState(false);
  const [copied, setCopied] = useState(false);

  // Read brief + scope metadata from sessionStorage on mount
  useEffect(() => {
    const raw = sessionStorage.getItem('metaforge_brief');
    if (!raw) {
      router.replace('/intake');
      return;
    }
    try {
      const parsed = JSON.parse(raw) as ScopingBriefData;
      setBrief(parsed);
    } catch {
      router.replace('/intake');
      return;
    }
    try {
      const metaRaw = sessionStorage.getItem('metaforge_scope_meta');
      if (metaRaw) setScopeMeta(JSON.parse(metaRaw) as ScopeMeta);
    } catch { /* non-critical — display degrades gracefully */ }
  }, [router]);

  function startOver() {
    ['metaforge_intake', 'metaforge_brief', 'metaforge_dialect', 'metaforge_compiled', 'metaforge_scope_meta'].forEach(
      (k) => sessionStorage.removeItem(k)
    );
    router.push('/intake');
  }

  // ── Step 1 → 2: accept recommendation ────────────────────────────────────

  function acceptDialect() {
    if (!brief) return;
    const choice = recommendDialect(brief);
    setDialectChoice(choice);
    setSelectedDialect(choice.selected);
    sessionStorage.setItem('metaforge_dialect', JSON.stringify(choice));
    setStep('dialect');
  }

  // ── Step 2 → 3: compile ───────────────────────────────────────────────────

  async function runCompile(choiceOverride?: DialectChoice) {
    const effectiveChoice = choiceOverride ?? dialectChoice;
    if (!brief || !effectiveChoice) return;
    setCompiling(true);
    setStep('compiling');
    setError(null);

    try {
      const res = await fetch('/api/forge/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief, dialectChoice: effectiveChoice }),
      });

      const data = await res.json();

      if (data.error) {
        const e = typeof data.error === 'object' ? data.error as Record<string, unknown> : null;
        setError({
          message: e ? String(e.user_message ?? 'Compiler failed. Please try again.') : String(data.error),
          provider: e ? String(e.provider ?? '') : '',
          model: e ? String(e.model ?? '') : '',
          stage: e ? String(e.stage ?? 'compiler') : 'compiler',
          type: e ? String(e.type ?? '') : '',
          raw_excerpt: e && typeof e.raw_excerpt === 'string' ? e.raw_excerpt.slice(0, 300) : undefined,
        });
        setStep('error');
        return;
      }

      const pkg = data.compiled as CompiledPromptPackageData;
      setCompiled(pkg);
      if (data.diagnostics) setCompileDiagnostics(data.diagnostics as ForgeDiagnostics);
      sessionStorage.setItem('metaforge_compiled', JSON.stringify(pkg));
      setStep('prompt_ready');
    } catch {
      setError({ message: 'Network error — could not reach the Compiler.', stage: 'compiler' });
      setStep('error');
    } finally {
      setCompiling(false);
    }
  }

  function handleCompile() {
    if (!brief || !dialectChoice) return;
    // Build final choice: if user changed the bubble selection, record it as an override
    let choice: DialectChoice;
    if (selectedDialect === dialectChoice.selected) {
      choice = dialectChoice;
    } else {
      choice = _applyUserDialectOverride(dialectChoice, selectedDialect);
      setDialectChoice(choice);
      sessionStorage.setItem('metaforge_dialect', JSON.stringify(choice));
    }
    runCompile(choice);
  }

  // ── Copy + export helpers (Blueprint Ready) ───────────────────────────────

  function copyPrompt() {
    if (!compiled) return;
    navigator.clipboard.writeText(compiled.system_prompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function exportMarkdown() {
    if (!compiled) return;
    const isDryRun = compiled.provider_used.provider === 'dry_run';
    const sections = [
      `# ${compiled.title}`,
      `\n*Prompt version: ${compiled.prompt_version} | Dialect: ${compiled.dialect} | Generated: ${compiled.created_at}*`,
      `*Provider: ${compiled.provider_used.provider} | Model: ${compiled.provider_used.model}*`,
      isDryRun ? `\n> ⚠️ **Dry Run — No LLM. Not real AI.** This output is fixture data for UI testing only.\n` : '',
      `\n## System Prompt\n`,
      compiled.system_prompt,
      compiled.design_notes.length
        ? `\n## Design Notes\n${compiled.design_notes.map((n) => `- ${n}`).join('\n')}`
        : '',
      compiled.assumptions_log.length
        ? `\n## Assumptions\n${compiled.assumptions_log.map((a) => `- ${a}`).join('\n')}`
        : '',
      compiled.safety_notes.length
        ? `\n## Safety Notes\n${compiled.safety_notes.map((s) => `- ${s}`).join('\n')}`
        : '',
      compiled.test_scenarios.length
        ? `\n## Test Scenarios\n${compiled.test_scenarios.map((t) => `- ${t}`).join('\n')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([sections], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${compiled.title.replace(/\s+/g, '-').toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportJson() {
    if (!compiled) return;
    const blob = new Blob([JSON.stringify(compiled, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${compiled.title.replace(/\s+/g, '-').toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!brief) return null; // redirecting

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      <Nav />
      <main className="py-10">
        <AppShell>

          {/* Stepper indicator */}
          <StepIndicator current={step} />

          {/* ── STEP 1: Scope Review ── */}
          {step === 'scope_review' && (
            <section className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-ink mb-1">Scope Review</h1>
                <p className="text-sm text-ink-muted">Review what the Scoper found before moving to dialect and compilation.</p>
              </div>

              {/* Provider run badge */}
              {scopeMeta?.dry_run ? (
                <Alert variant="dry-run">
                  This scoping result is fixture data for UI testing. Configure a real provider to generate an actual scoping brief.
                </Alert>
              ) : scopeMeta?.provider ? (
                <div className="border border-border-soft bg-surface-muted rounded-md px-4 py-2 text-xs text-ink-secondary font-mono">
                  Scoper ran on: <strong className="text-ink">{scopeMeta.provider}</strong>
                  {scopeMeta.model ? ` · ${scopeMeta.model}` : ''}
                  {scopeMeta.timestamp ? ` · ${new Date(scopeMeta.timestamp).toLocaleTimeString()}` : ''}
                </div>
              ) : null}

              {/* One-job */}
              <div className="pl-4 py-1" style={{ borderLeft: '4px solid #D96BAF' }}>
                <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: '#5B2A86' }}>One Job</p>
                <p className="text-base text-ink font-medium">{brief.one_job}</p>
              </div>

              {/* Stakes tier */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-ink-secondary uppercase tracking-wide">Stakes:</span>
                <Badge variant="neutral">{STAKES_LABELS[brief.stakes_tier] ?? brief.stakes_tier}</Badge>
                <span className="text-xs text-ink-secondary">{brief.stakes_reason}</span>
              </div>

              {/* Disciplines */}
              <div>
                <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-3">
                  Selected Disciplines ({brief.selected_disciplines.length})
                </p>
                <div className="space-y-2">
                  {brief.selected_disciplines.map((d) => (
                    <div key={d.taxonomy_id} className="rounded-lg p-4 shadow-card" style={{ background: 'rgba(255,249,252,0.88)', border: '1px solid #E9D7F5', backdropFilter: 'blur(4px)' }}>
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <Badge
                          variant={
                            d.priority === 'core'
                              ? 'blueprint'
                              : d.priority === 'supporting'
                              ? 'neutral'
                              : 'outline'
                          }
                        >
                          {d.priority}
                        </Badge>
                        <span className="text-sm font-semibold text-ink">{d.name}</span>
                      </div>
                      <p className="text-xs text-ink-secondary"><strong className="text-ink">Why:</strong> {d.reason}</p>
                      <p className="text-xs text-ink-secondary mt-0.5"><strong className="text-ink">Contribution:</strong> {d.contribution_to_bot}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Collapsibles */}
              {brief.assumptions.length > 0 && (
                <Collapsible title="Assumptions" count={brief.assumptions.length}>
                  <ul className="list-disc list-inside space-y-1 text-sm text-ink">
                    {brief.assumptions.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                </Collapsible>
              )}
              {brief.open_questions.length > 0 && (
                <Collapsible title="Open Questions" count={brief.open_questions.length}>
                  <ul className="list-disc list-inside space-y-1 text-sm text-ink">
                    {brief.open_questions.map((q, i) => <li key={i}>{q}</li>)}
                  </ul>
                </Collapsible>
              )}
              {brief.must_have_capabilities.length > 0 && (
                <Collapsible title="Must-Have Capabilities" count={brief.must_have_capabilities.length}>
                  <ul className="list-disc list-inside space-y-1 text-sm text-ink">
                    {brief.must_have_capabilities.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </Collapsible>
              )}
              {brief.out_of_scope.length > 0 && (
                <Collapsible title="Out of Scope" count={brief.out_of_scope.length}>
                  <ul className="list-disc list-inside space-y-1 text-sm text-ink">
                    {brief.out_of_scope.map((o, i) => <li key={i}>{o}</li>)}
                  </ul>
                </Collapsible>
              )}

              <div className="flex justify-between pt-2">
                <Button variant="ghost" onClick={startOver}>← Start Over</Button>
                <Button variant="primary" onClick={acceptDialect}>Continue to Prompt Type →</Button>
              </div>
            </section>
          )}

          {/* ── STEP 2: Prompt Type ── */}
          {step === 'dialect' && dialectChoice && (
            <section className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-ink mb-1">Prompt Type</h1>
                <p className="text-sm text-ink-muted">
                  Select a prompt style. Recommended:{' '}
                  <span className="font-semibold text-ink">
                    {dialectChoice.selected === 'pipeline_instruction' ? 'Pipeline' : 'Persona'}
                  </span>
                  <Badge variant="blueprint" className="ml-2">auto</Badge>
                </p>
              </div>

              {/* Two clickable bubbles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {([
                  {
                    value: 'pipeline_instruction' as DialectType,
                    label: 'Pipeline',
                    desc: 'Step-by-step workflows, decision support, coordination, and operations. Produces structured, auditable output.',
                  },
                  {
                    value: 'symbolic_persona' as DialectType,
                    label: 'Persona',
                    desc: 'Voice-heavy assistants: coaches, mentors, companions, and brand-voice bots. Shapes every response with character and tone.',
                  },
                ] as { value: DialectType; label: string; desc: string }[]).map(({ value, label, desc }) => {
                  const isSelected = selectedDialect === value;
                  const isRecommended = dialectChoice.selected === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setSelectedDialect(value)}
                      className="text-left rounded-lg p-5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      style={isSelected ? {
                        border: '2px solid #5B2A86',
                        background: '#F0E6FF',
                        boxShadow: '0 0 0 3px rgba(91,42,134,0.12)',
                      } : {
                        border: '2px solid #E9D7F5',
                        background: 'rgba(255,249,252,0.88)',
                      }}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm font-semibold" style={{ color: isSelected ? '#3B245C' : '#241638' }}>
                          {label}
                        </span>
                        {isRecommended && (
                          <Badge variant="blueprint">recommended</Badge>
                        )}
                        {isSelected && !isRecommended && (
                          <Badge variant="amber">override</Badge>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: isSelected ? '#5B2A86' : '#7B668E' }}>
                        {desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-between pt-2">
                <Button variant="ghost" onClick={startOver}>← Start Over</Button>
                <Button variant="primary" onClick={handleCompile}>Compile →</Button>
              </div>
            </section>
          )}

          {/* ── STEP 3: Compiling ── */}
          {step === 'compiling' && (
            <section className="py-20 text-center space-y-4">
              <div className="flex justify-center">
                <svg
                  className="animate-spin h-8 w-8"
                  style={{ color: '#D96BAF' }}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </div>
              <p className="text-base font-semibold text-ink">Compiling your AI co-worker blueprint…</p>
              <p className="text-sm text-ink-secondary">Selecting disciplines, applying dialect, building system prompt.</p>
            </section>
          )}

          {/* ── STEP 4: Blueprint Ready ── */}
          {step === 'prompt_ready' && compiled && (
            <section className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-ink mb-1">Blueprint Forged</h1>
                <p className="text-sm text-ink-muted">Your AI co-worker system prompt has been compiled.</p>
              </div>

              {/* Two-column layout */}
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-start">

                {/* Left — PromptPanel */}
                <PromptPanel
                  title={compiled.title}
                  version={compiled.prompt_version}
                  provider={compiled.provider_used.provider}
                  model={compiled.provider_used.model ?? undefined}
                  timestamp={compiled.provider_used.timestamp}
                  content={compiled.system_prompt}
                  isDryRun={compiled.provider_used.provider === 'dry_run'}
                  onCopy={copyPrompt}
                  onExportMd={exportMarkdown}
                  onExportJson={exportJson}
                  copiedState={copied}
                />

                {/* Right — Audit rail */}
                <aside className="space-y-4">

                  {/* Blueprint status */}
                  <div className="flex items-center gap-2">
                    <Badge variant="success" dot>Ready to test</Badge>
                    <Badge variant="neutral">
                      {compiled.dialect === 'pipeline_instruction' ? 'Pipeline' : 'Persona'}
                    </Badge>
                  </div>

                  {/* Collapsibles */}
                  {compiled.design_notes.length > 0 && (
                    <Collapsible title="Forge Notes" count={compiled.design_notes.length}>
                      <ul className="list-disc list-inside space-y-1 text-sm text-ink">
                        {compiled.design_notes.map((n, i) => <li key={i}>{n}</li>)}
                      </ul>
                    </Collapsible>
                  )}
                  {compiled.assumptions_log.length > 0 && (
                    <Collapsible title="Assumptions" count={compiled.assumptions_log.length}>
                      <ul className="list-disc list-inside space-y-1 text-sm text-ink">
                        {compiled.assumptions_log.map((a, i) => <li key={i}>{a}</li>)}
                      </ul>
                    </Collapsible>
                  )}
                  {compiled.safety_notes.length > 0 && (
                    <Collapsible title="Safety Notes" count={compiled.safety_notes.length}>
                      <ul className="list-disc list-inside space-y-1 text-sm text-ink">
                        {compiled.safety_notes.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </Collapsible>
                  )}
                  {compiled.test_scenarios.length > 0 && (
                    <Collapsible title="Test Scenarios" count={compiled.test_scenarios.length}>
                      <ul className="list-disc list-inside space-y-1 text-sm text-ink">
                        {compiled.test_scenarios.map((t, i) => <li key={i}>{t}</li>)}
                      </ul>
                    </Collapsible>
                  )}

                  {/* Compile diagnostics */}
                  {compileDiagnostics && (
                    <Collapsible title="Forge Diagnostics" defaultOpen={false}>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-xs text-ink-secondary">
                        <dt className="font-sans font-semibold text-ink">Provider</dt>
                        <dd>{String(compileDiagnostics.provider ?? '—')}</dd>
                        <dt className="font-sans font-semibold text-ink">Model</dt>
                        <dd>{String(compileDiagnostics.model ?? '—')}</dd>
                        <dt className="font-sans font-semibold text-ink">Run type</dt>
                        <dd>
                          {compileDiagnostics.run_type === 'dry_run'
                            ? <span className="text-forge-amber font-semibold">dry_run — No LLM</span>
                            : <span className="text-success font-semibold">real_llm</span>
                          }
                        </dd>
                        <dt className="font-sans font-semibold text-ink">Requested dialect</dt>
                        <dd>{String(compileDiagnostics.requested_dialect ?? compileDiagnostics.dialect ?? '—')}</dd>
                        <dt className="font-sans font-semibold text-ink">Effective dialect</dt>
                        <dd className={
                          compileDiagnostics.requested_dialect !== compileDiagnostics.effective_dialect
                            ? 'text-forge-amber font-semibold' : ''
                        }>{String(compileDiagnostics.effective_dialect ?? '—')}</dd>
                        <dt className="font-sans font-semibold text-ink">Template</dt>
                        <dd>{String(compileDiagnostics.compiler_template_name ?? '—')}</dd>
                        {compileDiagnostics.compiler_template_hash != null && (
                          <>
                            <dt className="font-sans font-semibold text-ink">Template hash</dt>
                            <dd>{String(compileDiagnostics.compiler_template_hash)}</dd>
                          </>
                        )}
                        {compileDiagnostics.compiler_template_updated_at != null && (
                          <>
                            <dt className="font-sans font-semibold text-ink">Template updated</dt>
                            <dd>{new Date(String(compileDiagnostics.compiler_template_updated_at)).toLocaleString()}</dd>
                          </>
                        )}
                        <dt className="font-sans font-semibold text-ink">Taxonomy source</dt>
                        <dd>{compileDiagnostics.taxonomy_source_count != null
                          ? `${String(compileDiagnostics.taxonomy_source_count)} entries`
                          : '—'}</dd>
                        <dt className="font-sans font-semibold text-ink">Taxonomy index</dt>
                        <dd>{String(compileDiagnostics.taxonomy_index_count ?? '—')} entries</dd>
                        <dt className="font-sans font-semibold text-ink">Selected entries</dt>
                        <dd>{String(compileDiagnostics.selected_taxonomy_entry_count ?? '—')}</dd>
                        {Array.isArray(compileDiagnostics.selected_taxonomy_ids) &&
                         (compileDiagnostics.selected_taxonomy_ids as string[]).length > 0 && (
                          <>
                            <dt className="font-sans font-semibold text-ink">Selected IDs</dt>
                            <dd className="break-all">
                              {(compileDiagnostics.selected_taxonomy_ids as string[]).join(', ')}
                            </dd>
                          </>
                        )}
                        {Array.isArray(compileDiagnostics.selected_taxonomy_names) &&
                         (compileDiagnostics.selected_taxonomy_names as string[]).length > 0 && (
                          <>
                            <dt className="font-sans font-semibold text-ink">Selected disciplines</dt>
                            <dd className="break-words">
                              {(compileDiagnostics.selected_taxonomy_names as string[]).join(', ')}
                            </dd>
                          </>
                        )}
                      </dl>
                    </Collapsible>
                  )}

                  {/* Primary CTA */}
                  <div className="pt-2 space-y-3">
                    <Button
                      variant="primary"
                      className="w-full justify-center"
                      onClick={() => router.push('/test-bench')}
                    >
                      Open in Test Bench →
                    </Button>

                    {/* Secondary group */}
                    <div className="flex gap-2 flex-wrap">
                      <Button variant="secondary" size="sm" onClick={copyPrompt}>
                        {copied ? 'Copied ✓' : 'Copy prompt'}
                      </Button>
                      <Button variant="secondary" size="sm" onClick={exportMarkdown}>
                        Export MD
                      </Button>
                      <Button variant="secondary" size="sm" onClick={exportJson}>
                        Export JSON
                      </Button>
                    </div>

                    {/* Tertiary */}
                    <Button variant="ghost" size="sm" onClick={startOver}>
                      ← Build another
                    </Button>
                  </div>

                </aside>
              </div>
            </section>
          )}

          {/* ── ERROR ── */}
          {step === 'error' && (
            <section className="space-y-4 py-8 max-w-xl">
              <Alert variant="error" title="Something went wrong">
                <p>{error?.message ?? 'An unexpected error occurred.'}</p>
                {(error?.provider || error?.stage || error?.model) && (
                  <p className="mt-1 text-xs font-mono opacity-80">
                    {[
                      error.stage && `stage: ${error.stage}`,
                      error.provider && `provider: ${error.provider}`,
                      error.model && `model: ${error.model}`,
                      error.type && `type: ${error.type}`,
                    ].filter(Boolean).join(' · ')}
                  </p>
                )}
                {error?.raw_excerpt && (
                  <details className="mt-2">
                    <summary className="text-xs cursor-pointer opacity-70">Response excerpt</summary>
                    <pre className="mt-1 text-xs whitespace-pre-wrap break-words opacity-70">{error.raw_excerpt}</pre>
                  </details>
                )}
              </Alert>
              <p className="text-sm text-ink-secondary">
                Suggestion:{' '}
                {error?.type === 'auth_failed'
                  ? 'Check your WATSONX_API_KEY and WATSONX_PROJECT_ID in .env.local.'
                  : error?.type === 'rate_limited'
                  ? 'Wait a moment, then retry. Or switch to a different provider in .env.local.'
                  : error?.type === 'parser_error'
                  ? 'The model response did not match the expected format. Retry or switch providers.'
                  : 'Switch provider in .env.local (set DEFAULT_PROVIDER=poe), or retry.'}
              </p>
              <div className="flex gap-3">
                <Button variant="primary" onClick={() => { setError(null); setStep('dialect'); }}>
                  Retry compile
                </Button>
                <Button variant="secondary" onClick={startOver}>Start Over</Button>
              </div>
            </section>
          )}

        </AppShell>
      </main>
    </>
  );
}

// ── Step indicator ─────────────────────────────────────────────────────────────

const STEPS: { key: Step[]; label: string }[] = [
  { key: ['scope_review'], label: '1 · Scope' },
  { key: ['dialect'], label: '2 · Dialect' },
  { key: ['compiling', 'prompt_ready'], label: '3 · Compile' },
];

function StepIndicator({ current }: { current: Step }) {
  return (
    <div className="flex items-center gap-2 mb-8" role="list" aria-label="Forge steps">
      {STEPS.map((s, i) => {
        const isActive = s.key.includes(current);
        const isDone =
          (current === 'dialect' && i === 0) ||
          ((current === 'compiling' || current === 'prompt_ready' || current === 'error') && i < 2);
        return (
          <div key={i} className="flex items-center gap-2" role="listitem">
            <span
              className="text-xs px-3 py-1 rounded-full font-medium transition-colors"
              style={isActive ? {
                background: 'linear-gradient(135deg, #5B2A86, #3B245C)',
                color: '#FFF9FC',
                boxShadow: '0 1px 4px rgba(91,42,134,0.30)',
              } : isDone ? {
                background: '#F0E6FF',
                color: '#5B2A86',
                border: '1px solid #D8B8F0',
              } : {
                color: '#7B668E',
              }}
            >
              {isDone && !isActive ? '✓ ' : ''}{s.label}
            </span>
            {i < STEPS.length - 1 && (
              <span className="text-border-default text-sm" aria-hidden="true">→</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
