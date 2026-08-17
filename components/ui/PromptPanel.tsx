'use client';

/**
 * components/ui/PromptPanel.tsx
 * Polished prompt/code artifact panel.
 * Shows title, version, provider/model badges, copy/export actions, and the
 * monospaced prompt body.
 */

import * as React from 'react';
import { Badge } from './Badge';
import { Alert } from './Alert';

interface PromptPanelProps {
  title: string;
  version?: string;
  provider?: string;
  model?: string;
  timestamp?: string;
  dialect?: string;
  content: string;
  onCopy?: () => void;
  onExportMd?: () => void;
  onExportJson?: () => void;
  isDryRun?: boolean;
  copiedState?: boolean;
}

export function PromptPanel({
  title,
  version,
  provider,
  model,
  timestamp,
  dialect,
  content,
  onCopy,
  onExportMd,
  onExportJson,
  isDryRun = false,
  copiedState = false,
}: PromptPanelProps) {
  return (
    <div className="bg-surface border border-border-default rounded-lg overflow-hidden shadow-card">
      {/* Dry-run banner */}
      {isDryRun && (
        <Alert variant="dry-run" className="rounded-none border-0 border-b border-amber-200">
          This is fixture data for UI testing only. Not real AI output.
        </Alert>
      )}

      {/* Panel header */}
      <div className="bg-surface-muted border-b border-border-soft px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-ink">{title}</span>
          {version && <Badge variant="outline">{version}</Badge>}
          {dialect && (
            <Badge variant="blueprint">
              {dialect === 'pipeline_instruction' ? 'Pipeline' : 'Symbolic Persona'}
            </Badge>
          )}
          {provider && (
            <Badge variant={isDryRun ? 'dry-run' : 'neutral'} dot={!isDryRun}>
              {isDryRun ? 'Dry Run' : provider}
              {model && !isDryRun ? ` · ${model}` : ''}
            </Badge>
          )}
          {timestamp && (
            <span className="text-xs text-ink-muted">
              {new Date(timestamp).toLocaleString()}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {onCopy && (
            <button
              onClick={onCopy}
              className="h-8 px-3 text-xs font-medium text-ink-secondary rounded hover:bg-base hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {copiedState ? '✓ Copied' : 'Copy'}
            </button>
          )}
          {onExportMd && (
            <button
              onClick={onExportMd}
              className="h-8 px-3 text-xs font-medium text-ink-secondary rounded hover:bg-base hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              Markdown
            </button>
          )}
          {onExportJson && (
            <button
              onClick={onExportJson}
              className="h-8 px-3 text-xs font-medium text-ink-secondary rounded hover:bg-base hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              JSON
            </button>
          )}
        </div>
      </div>

      {/* Prompt body */}
      <pre className="prompt-scroll bg-base px-4 py-4 font-mono text-mono-sm leading-5 max-h-[420px] overflow-auto whitespace-pre-wrap break-words text-ink">
        {content}
      </pre>
    </div>
  );
}

export default PromptPanel;
