'use client';

/**
 * app/export/page.tsx
 * Export page — M3 implementation.
 * Reads session data and offers Markdown/JSON download and copy-prompt.
 * Never exports API keys. Includes transcript if present.
 *
 * Visual redesign: Sub-Task 8 — three format cards, token classes, AppShell.
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Nav from '@/components/layout/Nav';
import AppShell from '@/components/layout/AppShell';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Alert from '@/components/ui/Alert';
import { CompiledPromptPackageSchema, type CompiledPromptPackageData } from '@/lib/schemas/compiledPrompt.schema';
import { IntakeSpecSchema, type IntakeSpecInput } from '@/lib/schemas/intake.schema';
import { ScopingBriefSchema, type ScopingBriefData } from '@/lib/schemas/scoping.schema';
import { TestBenchTranscriptSchema, type TestBenchTranscriptData } from '@/lib/schemas/transcript.schema';
import {
  buildExportBundle,
  exportToMarkdown,
  exportToJson,
} from '@/lib/domain/export';

export default function ExportPage() {
  const router = useRouter();
  const [compiled, setCompiled] = useState<CompiledPromptPackageData | null>(null);
  const [intake, setIntake] = useState<IntakeSpecInput | null>(null);
  const [brief, setBrief] = useState<ScopingBriefData | null>(null);
  const [transcript, setTranscript] = useState<TestBenchTranscriptData | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
    try {
      const pkg = CompiledPromptPackageSchema.parse(JSON.parse(sessionStorage.getItem('metaforge_compiled') ?? 'null'));
      const scope = ScopingBriefSchema.parse(JSON.parse(sessionStorage.getItem('metaforge_brief') ?? 'null'));
      const spec = IntakeSpecSchema.parse(JSON.parse(sessionStorage.getItem('metaforge_intake') ?? 'null'));
      if (scope.id !== pkg.scoping_brief_id) return;
      setCompiled(pkg);
      setBrief(scope);
      setIntake(spec);
      const rawTranscript = sessionStorage.getItem('metaforge_transcript');
      if (rawTranscript) {
        const saved = TestBenchTranscriptSchema.parse(JSON.parse(rawTranscript));
        if (saved.compiled_prompt_id === pkg.id) setTranscript(saved);
      }
    } catch { /* non-fatal */ }
  }, []);

  function startOver() {
    ['metaforge_intake', 'metaforge_brief', 'metaforge_scope_meta',
      'metaforge_dialect', 'metaforge_compiled', 'metaforge_transcript'].forEach((k) => {
      try { sessionStorage.removeItem(k); } catch { /* */ }
    });
    router.push('/intake');
  }

  function getBundle() {
    if (!compiled || !intake || !brief) return null;
    return buildExportBundle(intake, brief, compiled, transcript ? [transcript] : []);
  }

  function downloadFile(content: string, filename: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadMd() {
    const bundle = getBundle();
    if (!bundle || !compiled) return;
    const slug = compiled.title.replace(/\s+/g, '-').toLowerCase();
    downloadFile(exportToMarkdown(bundle), `${slug}.md`, 'text/markdown');
  }

  function handleDownloadJson() {
    const bundle = getBundle();
    if (!bundle || !compiled) return;
    const slug = compiled.title.replace(/\s+/g, '-').toLowerCase();
    downloadFile(exportToJson(bundle), `${slug}.json`, 'application/json');
  }

  function handleCopyPrompt() {
    if (!compiled) return;
    navigator.clipboard.writeText(compiled.system_prompt).then(() => {
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    });
  }

  function handleCopyJson() {
    const bundle = getBundle();
    if (!bundle) return;
    navigator.clipboard.writeText(exportToJson(bundle)).then(() => {
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    });
  }

  // SSR guard
  if (!hasMounted) return null;

  if (!compiled) {
    return (
      <>
        <Nav />
        <main className="py-12">
          <AppShell>
            <div className="text-center space-y-4">
              <p className="text-base font-semibold text-ink">Nothing to export yet.</p>
              <p className="text-sm text-ink-secondary">
                Complete the Intake → Forge pipeline to generate a blueprint, then export it here.
              </p>
              <Link href="/intake" className="inline-block text-sm text-blueprint hover:underline">
                ← Go to Intake
              </Link>
            </div>
          </AppShell>
        </main>
      </>
    );
  }

  const isDryRun = compiled.provider_used.provider === 'dry_run';
  const hasTranscript = transcript && transcript.messages.length > 0;
  const transcriptHasDryRun = transcript?.notes.includes('dry_run_used') ?? false;
  const showDryRunWarning = isDryRun || transcriptHasDryRun;

  return (
    <>
      <Nav />
      <main className="py-8">
        <AppShell>
          <div className="space-y-6">

            {/* Page header */}
            <div>
              <h1 className="text-2xl font-bold text-ink mb-1">Export</h1>
              <p className="text-sm text-ink-muted">Download your AI co-worker blueprint as Markdown or JSON.</p>
            </div>

            {/* Dry-run warning */}
            {showDryRunWarning && (
              <Alert variant="dry-run" title="Includes preview content">
                This export includes a sample blueprint or simulated chat messages.
              </Alert>
            )}

            {/* Blueprint summary card */}
            <div className="rounded-lg p-5 space-y-3" style={{ background: 'rgba(255,249,252,0.90)', border: '1px solid #D8B8F0', backdropFilter: 'blur(6px)' }}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-semibold text-ink">{compiled.title}</span>
                <Badge variant="neutral">{compiled.prompt_version}</Badge>
                <Badge variant="blueprint">
                  {compiled.dialect === 'pipeline_instruction' ? 'Pipeline' : 'Persona'}
                </Badge>
                {isDryRun && <Badge variant="dry-run">MeetingOps preview</Badge>}
              </div>
              <p className="text-xs text-ink-secondary">
                Compiled on: <strong className="text-ink">{compiled.provider_used.provider}</strong>
                {' · '}{compiled.provider_used.model}
                {' · '}{new Date(compiled.provider_used.timestamp).toLocaleString()}
              </p>
              {hasTranscript && (
                <p className="text-xs text-ink-secondary">
                  Transcript: {transcript.messages.length} message(s)
                  {transcriptHasDryRun
                    ? <span className="text-amber-800 ml-1">· includes simulated messages</span>
                    : <span className="ml-1 text-success">· live chat</span>
                  }
                </p>
              )}
            </div>

            {/* Format cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

              {/* Markdown */}
              <div className="export-card-accent rounded-lg p-5 shadow-card flex flex-col gap-3" style={{ background: 'rgba(255,249,252,0.90)', border: '1px solid #E9D7F5', backdropFilter: 'blur(6px)' }}>
                <div>
                  <p className="text-sm font-semibold text-ink mb-1">Markdown</p>
                  <p className="text-xs text-ink-muted">
                    Includes the prompt, scope summary, design notes, test scenarios and any saved chat.
                  </p>
                </div>
                <div className="mt-auto">
                  <Button variant="primary" onClick={handleDownloadMd} className="w-full justify-center">
                    Download Markdown
                  </Button>
                </div>
              </div>

              {/* JSON */}
              <div className="export-card-accent rounded-lg p-5 shadow-card flex flex-col gap-3" style={{ background: 'rgba(255,249,252,0.90)', border: '1px solid #E9D7F5', backdropFilter: 'blur(6px)' }}>
                <div>
                  <p className="text-sm font-semibold text-ink mb-1">JSON Bundle</p>
                  <p className="text-xs text-ink-muted">
                    Includes your full intake, scope, compiled prompt and any saved chat. Review before sharing.
                  </p>
                </div>
                <div className="mt-auto flex flex-col gap-2">
                  <Button variant="secondary" onClick={handleDownloadJson} className="w-full justify-center">
                    Download JSON
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleCopyJson} className="w-full justify-center">
                    {copiedJson ? 'Copied ✓' : 'Copy JSON'}
                  </Button>
                </div>
              </div>

              {/* Copy prompt */}
              <div className="export-card-accent rounded-lg p-5 shadow-card flex flex-col gap-3" style={{ background: 'rgba(255,249,252,0.90)', border: '1px solid #E9D7F5', backdropFilter: 'blur(6px)' }}>
                <div>
                  <p className="text-sm font-semibold text-ink mb-1">Copy Prompt</p>
                  <p className="text-xs text-ink-muted">
                    Copy the raw system prompt to clipboard — ready to paste into any AI platform.
                  </p>
                </div>
                <div className="mt-auto">
                  <Button variant="secondary" onClick={handleCopyPrompt} className="w-full justify-center">
                    {copiedPrompt ? 'Copied ✓' : 'Copy Prompt Only'}
                  </Button>
                </div>
              </div>

            </div>

            {/* Footer navigation */}
            <div className="flex justify-between items-center pt-2 text-sm">
              <Button variant="ghost" onClick={startOver}>← Start Over</Button>
              <Link href="/test-bench" className="hover:underline text-sm" style={{ color: '#D96BAF' }}>
                ← Back to Test Bench
              </Link>
            </div>

          </div>
        </AppShell>
      </main>
    </>
  );
}
