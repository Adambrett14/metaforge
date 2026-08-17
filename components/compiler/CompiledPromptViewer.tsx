'use client';

/**
 * components/compiler/CompiledPromptViewer.tsx
 * Renders a CompiledPromptPackage with copy + Markdown export.
 * Dry-run output always shows a warning banner.
 *
 * Visual redesign: Sub-Task 6 — uses shared PromptPanel + Collapsible.
 * Logic unchanged.
 */

import { useState } from 'react';
import type { CompiledPromptPackageData } from '@/lib/schemas/compiledPrompt.schema';
import PromptPanel from '@/components/ui/PromptPanel';
import Collapsible from '@/components/ui/Collapsible';

interface Props {
  compiled: CompiledPromptPackageData;
}

export default function CompiledPromptViewer({ compiled }: Props) {
  const [copied, setCopied] = useState(false);
  const isDryRun = compiled.provider_used.provider === 'dry_run';

  function copyPrompt() {
    navigator.clipboard.writeText(compiled.system_prompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function exportMarkdown() {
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

  return (
    <div className="space-y-4">
      <PromptPanel
        title={compiled.title}
        version={compiled.prompt_version}
        provider={compiled.provider_used.provider}
        model={compiled.provider_used.model ?? undefined}
        timestamp={compiled.provider_used.timestamp}
        content={compiled.system_prompt}
        isDryRun={isDryRun}
        onCopy={copyPrompt}
        onExportMd={exportMarkdown}
        copiedState={copied}
      />

      {compiled.design_notes.length > 0 && (
        <Collapsible title="Design Notes" count={compiled.design_notes.length}>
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
    </div>
  );
}
