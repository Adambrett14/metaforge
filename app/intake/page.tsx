'use client';

/**
 * app/intake/page.tsx
 * Intake form — two-column desktop layout, labeled fields with helper text,
 * optional guidance collapsed, one dominant CTA.
 */

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Nav from '@/components/layout/Nav';
import { AppShell } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import ProviderSelector from '@/components/providers/ProviderSelector';
import { RequestError, useProviderSession } from '@/components/providers/ProviderSession';
import { IntakeSpecSchema, LAUNCHOPS_SEED, MEETINGOPS_SEED, type IntakeSpecInput } from '@/lib/schemas/intake.schema';
import { fetchTaxonomyIndex, generateSurpriseIntake } from '@/lib/domain/surpriseMe';

type FieldErrors = Partial<Record<keyof IntakeSpecInput, string[]>>;

const EMPTY_FORM: IntakeSpecInput = {
  project_name: '',
  target_ai_worker_name: '',
  raw_concept: '',
  target_users: '',
  core_problem: '',
  desired_outcome: '',
  must_feel_like: '',
  constraints: [],
  non_negotiables: [],
  platform_context: '',
  privacy_notes: '',
  risk_notes: '',
  preferred_dialect: 'auto',
};

const REQUIRED_FIELDS: (keyof IntakeSpecInput)[] = [
  'project_name', 'raw_concept', 'target_users', 'core_problem', 'desired_outcome',
];

function IntakePageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { provider, ready, post } = useProviderSession();
  const preview = provider === 'dry_run';
  const [draft, setForm] = useState<IntakeSpecInput>(
    searchParams.get('sample') === 'launchops' ? LAUNCHOPS_SEED : EMPTY_FORM
  );
  const form = preview ? MEETINGOPS_SEED : draft;
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [surpriseLoading, setSurpriseLoading] = useState(false);
  const [surpriseError, setSurpriseError] = useState<string | null>(null);
  const [surprisedDisciplines, setSurprisedDisciplines] = useState<string[] | null>(null);

  const completedCount = REQUIRED_FIELDS.filter((f) => String(form[f] ?? '').trim().length > 0).length;

  // Auto-trigger Surprise Me when arriving from ?surprise=1
  const loadSurpriseCallback = useCallback(async () => {
    if (!searchParams.get('surprise')) return;
    // Clear the param from the URL without a navigation
    window.history.replaceState({}, '', '/intake');
    setSurpriseLoading(true);
    setSurpriseError(null);
    setSurprisedDisciplines(null);
    try {
      const { fetchTaxonomyIndex: fetchIdx, generateSurpriseIntake: generate } = await import('@/lib/domain/surpriseMe');
      const index = await fetchIdx();
      const { form: surprised, disciplines } = generate(index);
      setForm(surprised);
      setErrors({});
      setSurprisedDisciplines(disciplines.map((d) => d.name.replace(/ \(outline\)| \(also.*\)/gi, '').trim()));
    } catch (err) {
      setSurpriseError(err instanceof Error ? err.message : 'Surprise Me failed.');
    } finally {
      setSurpriseLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadSurpriseCallback();
  }, [loadSurpriseCallback]);

  function set(field: keyof IntakeSpecInput, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function loadSeed() {
    setForm(LAUNCHOPS_SEED);
    setErrors({});
    setApiError(null);
    setSurprisedDisciplines(null);
    setSurpriseError(null);
  }

  async function loadSurprise() {
    setSurpriseLoading(true);
    setSurpriseError(null);
    setSurprisedDisciplines(null);
    try {
      const index = await fetchTaxonomyIndex();
      const { form: surprised, disciplines } = generateSurpriseIntake(index);
      setForm(surprised);
      setErrors({});
      setApiError(null);
      setSurprisedDisciplines(disciplines.map((d) => d.name.replace(/ \(outline\)| \(also.*\)/gi, '').trim()));
    } catch (err) {
      setSurpriseError(err instanceof Error ? err.message : 'Surprise Me failed. Please try again.');
    } finally {
      setSurpriseLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || loading) return;
    setApiError(null);

    const parsed = IntakeSpecSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors as FieldErrors);
      return;
    }

    setLoading(true);
    try {
      const data = await post('/api/forge/scope', parsed.data);
      if (!data.brief) throw new Error();
      sessionStorage.removeItem('metaforge_transcript');
      sessionStorage.removeItem('metaforge_compiled');
      sessionStorage.removeItem('metaforge_dialect');
      sessionStorage.setItem('metaforge_intake', JSON.stringify(parsed.data));
      sessionStorage.setItem('metaforge_brief', JSON.stringify(data.brief));
      sessionStorage.setItem('metaforge_scope_meta', JSON.stringify({
        dry_run: data.dry_run ?? false,
        provider: data.provider_metadata?.provider ?? (data.dry_run ? 'dry_run' : null),
        model: data.provider_metadata?.model ?? null,
        timestamp: data.provider_metadata?.timestamp ?? null,
      }));
      router.push('/forge');
    } catch (error) {
      setApiError(error instanceof RequestError ? error.message : 'Could not load the brief. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Nav />
      <main className="pb-16">
        <AppShell className="py-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8 items-start">

            {/* ── Main form ─────────────────────────────────────────── */}
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
                <div>
                  <h1 className="text-2xl font-bold text-ink mb-1">Forge Brief</h1>
                  <p className="text-sm text-ink-secondary">
                    {preview ? 'Review the sample before continuing to Forge.' : 'Describe your AI co-worker idea. Required fields are marked with *.'}
                  </p>
                </div>
                {!preview && <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    variant="secondary"
                    size="sm"
                    type="button"
                    onClick={loadSurprise}
                    loading={surpriseLoading}
                    disabled={surpriseLoading || loading}
                  >
                    {surpriseLoading ? 'Conjuring…' : '✦ Surprise Me'}
                  </Button>
                  <Button variant="secondary" size="sm" type="button" disabled={loading} onClick={loadSeed} className="flex-shrink-0">
                    Load LaunchOps Demo
                  </Button>
                </div>}
              </div>

              <div className="mb-6 scroll-mt-28" id="model">
                <ProviderSelector busy={loading} onChange={() => setApiError(null)} />
              </div>

              {/* Surprise Me — discipline disclosure */}
              {!preview && surprisedDisciplines && (
                <div
                  className="rounded-lg px-4 py-3 mb-2 text-xs flex flex-wrap items-center gap-x-3 gap-y-1.5"
                  style={{ background: 'rgba(240,230,255,0.60)', border: '1px solid #D8B8F0' }}
                >
                  <span className="font-semibold text-ink shrink-0" style={{ color: '#5B2A86' }}>
                    ✦ Drawn from disciplines:
                  </span>
                  {surprisedDisciplines.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center h-5 px-2 rounded-full text-xs font-medium"
                      style={{ background: '#FFF9FC', border: '1px solid #D8B8F0', color: '#3B245C' }}
                    >
                      {d}
                    </span>
                  ))}
                  <span className="text-ink-muted">— edit any field freely before forging.</span>
                </div>
              )}

              {/* Surprise Me error */}
              {!preview && surpriseError && (
                <Alert variant="error">{surpriseError}</Alert>
              )}

              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {preview ? (
                  <div className="rounded-lg border border-border-soft bg-surface p-5 space-y-2">
                    <h2 className="text-base font-semibold text-ink">{form.project_name}</h2>
                    <p className="text-sm text-ink-secondary">{form.raw_concept}</p>
                    <p className="text-xs text-ink-muted">Switch to a live model to edit your own brief.</p>
                  </div>
                ) : (
                <fieldset className="space-y-5 min-w-0" disabled={loading}>

                {/* Project basics */}
                <fieldset className="space-y-4">
                  <legend className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-3">
                    Project basics
                  </legend>
                  <FormField id="project_name" label="Project name" required error={errors.project_name?.[0]}
                    hint="Give this AI co-worker blueprint a recognizable name.">
                    <input id="project_name" className={inputCls(!!errors.project_name?.length)} value={form.project_name}
                      onChange={(e) => set('project_name', e.target.value)} placeholder="e.g. LaunchOps War Room Copilot"
                      required aria-describedby="project_name-hint" />
                  </FormField>
                  <FormField id="worker_name" label="AI worker name" hint="Optional. This is the name the generated co-worker will use.">
                    <input id="worker_name" className={inputCls()} value={form.target_ai_worker_name ?? ''}
                      onChange={(e) => set('target_ai_worker_name', e.target.value)} placeholder="e.g. LaunchOps"
                      aria-describedby="worker_name-hint" />
                  </FormField>
                </fieldset>

                {/* Co-worker concept */}
                <fieldset className="space-y-4">
                  <legend className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-3">
                    Co-worker concept
                  </legend>
                  <FormField id="raw_concept" label="Concept" required error={errors.raw_concept?.[0]}
                    hint="Describe the job this AI co-worker should perform. For the demo, describe the messy launch-planning work it should handle.">
                    <textarea id="raw_concept" rows={4} className={`${inputCls(!!errors.raw_concept?.length)} min-h-[128px] resize-y`}
                      value={form.raw_concept} onChange={(e) => set('raw_concept', e.target.value)}
                      placeholder="Turns a messy product launch idea into a structured launch operating plan with workstreams, milestones, risks, and go/no-go criteria."
                      required aria-describedby="raw_concept-hint" />
                  </FormField>
                </fieldset>

                {/* Audience and outcome */}
                <fieldset className="space-y-4">
                  <legend className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-3">
                    Audience and outcome
                  </legend>
                  <FormField id="target_users" label="Target users" required error={errors.target_users?.[0]}
                    hint="Who will use this co-worker? Name the role, team, or workflow owner.">
                    <input id="target_users" className={inputCls(!!errors.target_users?.length)} value={form.target_users}
                      onChange={(e) => set('target_users', e.target.value)}
                      placeholder="Student founders, startup teams, product managers, indie makers…"
                      required aria-describedby="target_users-hint" />
                  </FormField>
                  <FormField id="core_problem" label="Core problem" required error={errors.core_problem?.[0]}
                    hint="What recurring messy work, planning gap, or decision burden should this co-worker solve?">
                    <textarea id="core_problem" rows={2} className={`${inputCls(!!errors.core_problem?.length)} min-h-[96px] resize-y`}
                      value={form.core_problem} onChange={(e) => set('core_problem', e.target.value)}
                      placeholder="Launches fail because teams start scattered — no operating plan, no clear dependencies, no go/no-go checklist."
                      required aria-describedby="core_problem-hint" />
                  </FormField>
                  <FormField id="desired_outcome" label="Desired outcome" required error={errors.desired_outcome?.[0]}
                    hint="What should the user walk away with after using the co-worker?">
                    <textarea id="desired_outcome" rows={2} className={`${inputCls(!!errors.desired_outcome?.length)} min-h-[96px] resize-y`}
                      value={form.desired_outcome} onChange={(e) => set('desired_outcome', e.target.value)}
                      placeholder="A practical launch command center: workstreams, milestones, risks, go/no-go checklist, and next actions."
                      required aria-describedby="desired_outcome-hint" />
                  </FormField>
                </fieldset>

                {/* Optional guidance */}
                <details className="rounded-lg overflow-hidden" style={{ border: '1px solid #E9D7F5' }}>
                  <summary className="flex items-center justify-between px-4 py-3 text-sm font-medium text-ink-secondary hover:bg-surface-muted cursor-pointer select-none list-none" style={{ background: 'rgba(255,249,252,0.88)' }}>
                    <span>Optional guidance <span className="text-ink-muted font-normal">— tone, constraints, privacy</span></span>
                    <svg aria-hidden="true" className="h-4 w-4 text-ink-muted" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <div className="border-t border-border-soft px-4 py-5 space-y-4" style={{ background: '#FFF9FC' }}>
                    <FormField id="must_feel_like" label="Must feel like" hint="Describe the tone and working style. Example: strategic, calm, direct, practical.">
                      <input id="must_feel_like" className={inputCls()} value={form.must_feel_like ?? ''}
                        onChange={(e) => set('must_feel_like', e.target.value)} placeholder="Sharp, organized, calm under pressure, like a launch producer…"
                        aria-describedby="must_feel_like-hint" />
                    </FormField>
                    <FormField id="platform_context" label="Platform context" hint="Where will this be used? Example: local demo, project tracker, startup launch process.">
                      <input id="platform_context" className={inputCls()} value={form.platform_context ?? ''}
                        onChange={(e) => set('platform_context', e.target.value)} placeholder="Local web app demo, project tracker, launch planning workflow…"
                        aria-describedby="platform_context-hint" />
                    </FormField>
                    <FormField id="privacy_notes" label="Privacy notes" hint="What data should the co-worker avoid requesting, storing, or exposing?">
                      <textarea id="privacy_notes" rows={2} className={`${inputCls()} resize-y`} value={form.privacy_notes ?? ''}
                        onChange={(e) => set('privacy_notes', e.target.value)} placeholder="Do not request payment info, private analytics, or confidential customer data…"
                        aria-describedby="privacy_notes-hint" />
                    </FormField>
                    <FormField id="risk_notes" label="Risk notes" hint="What could go wrong if the co-worker makes assumptions or gives bad advice?">
                      <textarea id="risk_notes" rows={2} className={`${inputCls()} resize-y`} value={form.risk_notes ?? ''}
                        onChange={(e) => set('risk_notes', e.target.value)} placeholder="Bad planning advice could cause missed commitments or team confusion…"
                        aria-describedby="risk_notes-hint" />
                    </FormField>
                    <FormField id="preferred_dialect" label="Prompt type" hint="MetaForge chooses based on the Scoper brief. You can override before compiling.">
                      <select id="preferred_dialect" className={inputCls()} value={form.preferred_dialect}
                        onChange={(e) => set('preferred_dialect', e.target.value)}
                        aria-describedby="preferred_dialect-hint">
                        <option value="auto">Auto recommended</option>
                        <option value="pipeline_instruction">Pipeline</option>
                        <option value="symbolic_persona">Persona</option>
                      </select>
                    </FormField>
                  </div>
                </details>
                </fieldset>
                )}

                {/* API error */}
                {apiError && (
                  <Alert variant="error">{apiError}</Alert>
                )}

                {/* Submit row */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2" style={{ borderTop: '1px solid #E9D7F5' }}>
                  <p className="text-xs text-ink-muted">
                    {ready ? (
                      preview ? 'MeetingOps preview' : provider === 'ollama' ? 'Hosted by MetaForge · Gemma 4 31B' : 'Your OpenAI account · GPT-5.4 mini'
                    ) : (
                      <a href="#model" className="underline text-ink-secondary">
                        {provider === 'openai' ? 'Enter your OpenAI key to continue' : 'Check your model selection'}
                      </a>
                    )}
                  </p>
                  <Button type="submit" loading={loading} disabled={!ready || surpriseLoading}>
                    {loading ? 'Scoping…' : 'Continue to Forge →'}
                  </Button>
                </div>
              </form>
            </div>

            {/* ── Helper rail ───────────────────────────────────────── */}
            <aside className="space-y-4 lg:sticky lg:top-20">

              {/* Forge Brief tips card */}
              <div
                className="rounded-lg p-5 shadow-card"
                style={{
                  background: 'rgba(255,249,252,0.88)',
                  border: '1px solid #E9D7F5',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <p
                  className="text-xs font-semibold uppercase tracking-wide mb-3"
                  style={{ color: '#5B2A86' }}
                >
                  Forge Brief
                </p>
                <ul className="space-y-2 text-sm text-ink-secondary">
                  {[
                    'The user role and workflow context',
                    'The recurring failure mode to fix',
                    'The desired structured output',
                    'Privacy or safety constraints',
                    'Tone and operating style',
                  ].map((tip) => (
                    <li key={tip} className="flex gap-2 items-start">
                      <span className="mt-0.5 flex-shrink-0" style={{ color: '#D96BAF' }} aria-hidden="true">✓</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Completion tracker */}
              <div
                className="rounded-lg p-5 shadow-card"
                style={{
                  background: 'rgba(255,249,252,0.88)',
                  border: '1px solid #E9D7F5',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide">
                    Required fields
                  </p>
                  <span className={`text-xs font-semibold ${completedCount === REQUIRED_FIELDS.length ? 'text-success' : 'text-ink-muted'}`}>
                    {completedCount}/{REQUIRED_FIELDS.length}
                  </span>
                </div>
                <div className="h-1.5 bg-surface-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${(completedCount / REQUIRED_FIELDS.length) * 100}%`,
                      background: 'linear-gradient(90deg, #D96BAF 0%, #F6A98F 100%)',
                    }}
                    role="progressbar"
                    aria-valuenow={completedCount}
                    aria-valuemin={0}
                    aria-valuemax={REQUIRED_FIELDS.length}
                    aria-label="Required fields completed"
                  />
                </div>
              </div>
            </aside>

          </div>
        </AppShell>
      </main>
    </>
  );
}

// ── Page export (Suspense boundary required for useSearchParams) ──────────────

export default function IntakePage() {
  return (
    <Suspense fallback={null}>
      <IntakePageInner />
    </Suspense>
  );
}

// ── Utility sub-components ────────────────────────────────────────────────────

function FormField({
  id, label, required, error, hint, children,
}: {
  id: string; label: string; required?: boolean; error?: string; hint?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink-secondary mb-1">
        {label}{required && <span className="text-danger ml-0.5" aria-hidden="true"> *</span>}
        {required && <span className="sr-only"> (required)</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="text-xs text-ink-muted mb-1.5">{hint}</p>}
      {children}
      {error && <p className="text-xs text-danger mt-1" role="alert">{error}</p>}
    </div>
  );
}

function inputCls(hasError = false): string {
  const base =
    'w-full border rounded-md px-3 py-2.5 text-sm text-ink bg-surface ' +
    'focus:outline-none focus:ring-2 focus:ring-focus-ring focus:border-blueprint ' +
    'disabled:bg-surface-muted disabled:opacity-50 transition-colors';
  return hasError ? `${base} border-danger` : `${base} border-border-default hover:border-ink-muted`;
}
