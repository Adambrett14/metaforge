'use client';

/**
 * components/ui/PromptPanel.tsx
 * Forged artifact panel — Sunset Arcane Forge theme.
 * Dark plum/violet gradient header, readable light prompt body.
 */

import * as React from 'react';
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
    <div className="border border-border-default rounded-lg overflow-hidden shadow-card-md" style={{ background: '#FFF9FC' }}>
      {/* Dry-run banner */}
      {isDryRun && (
        <Alert variant="dry-run" className="rounded-none border-0 border-b border-sunset-peach/30">
          This prewritten MeetingOps prompt uses no AI credits.
        </Alert>
      )}

      {/* Panel header — dark plum gradient */}
      <div
        className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        style={{
          background: 'linear-gradient(135deg, #241638 0%, #3B245C 60%, #5B2A86 100%)',
          borderBottom: '1px solid rgba(233, 215, 245, 0.15)',
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold" style={{ color: '#E9D7F5' }}>
            Forged System Prompt{title ? ` — ${title}` : ''}
          </span>
          {version && (
            <span className="inline-flex items-center h-5 px-2 rounded-full text-xs font-medium border"
              style={{ background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(233,215,245,0.3)', color: '#E9D7F5' }}>
              {version}
            </span>
          )}
          {dialect && (
            <span className="inline-flex items-center h-5 px-2 rounded-full text-xs font-medium border"
              style={{ background: 'rgba(142,231,242,0.15)', borderColor: 'rgba(142,231,242,0.35)', color: '#8EE7F2' }}>
              {dialect === 'pipeline_instruction' ? 'Pipeline' : 'Persona'}
            </span>
          )}
          {provider && (
            <span className="inline-flex items-center gap-1 h-5 px-2 rounded-full text-xs font-medium border"
              style={{ background: isDryRun ? 'rgba(246,169,143,0.15)' : 'rgba(255,255,255,0.08)', borderColor: isDryRun ? 'rgba(246,169,143,0.4)' : 'rgba(233,215,245,0.3)', color: isDryRun ? '#F6A98F' : '#E9D7F5' }}>
              {!isDryRun && <span className="inline-block h-1.5 w-1.5 rounded-full bg-magic-cyan flex-shrink-0" />}
              {isDryRun ? 'MeetingOps preview' : provider}
              {model && !isDryRun ? ` · ${model}` : ''}
            </span>
          )}
          {timestamp && (
            <span className="text-xs" style={{ color: 'rgba(233,215,245,0.6)' }}>
              {new Date(timestamp).toLocaleString()}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {onCopy && (
            <button
              onClick={onCopy}
              className="h-7 px-3 text-xs font-medium rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              style={{ color: 'rgba(233,215,245,0.8)', background: 'rgba(255,255,255,0.07)' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.14)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.07)'; }}
            >
              {copiedState ? '✓ Copied' : 'Copy'}
            </button>
          )}
          {onExportMd && (
            <button
              onClick={onExportMd}
              className="h-7 px-3 text-xs font-medium rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              style={{ color: 'rgba(233,215,245,0.8)', background: 'rgba(255,255,255,0.07)' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.14)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.07)'; }}
            >
              Markdown
            </button>
          )}
          {onExportJson && (
            <button
              onClick={onExportJson}
              className="h-7 px-3 text-xs font-medium rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              style={{ color: 'rgba(233,215,245,0.8)', background: 'rgba(255,255,255,0.07)' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.14)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.07)'; }}
            >
              JSON
            </button>
          )}
        </div>
      </div>

      {/* Prompt body — light, readable */}
      <pre className="prompt-scroll px-4 py-4 font-mono text-mono-sm leading-5 max-h-[420px] overflow-auto whitespace-pre-wrap break-words text-ink" style={{ background: '#FFF9FC' }}>
        {content}
      </pre>
    </div>
  );
}

export default PromptPanel;
