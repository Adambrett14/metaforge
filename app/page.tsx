/**
 * app/page.tsx — MetaForge landing page (Blueprint Studio redesign)
 */

import Link from 'next/link';
import Nav from '@/components/layout/Nav';
import { AppShell } from '@/components/layout/AppShell';

const PIPELINE_STEPS = [
  {
    step: '1',
    label: 'Intake',
    desc: 'Describe the AI co-worker idea.',
    href: '/intake',
    icon: '✏️',
  },
  {
    step: '2',
    label: 'Forge',
    desc: 'Scope, structure, and compile the blueprint.',
    href: '/forge',
    icon: '⚙️',
  },
  {
    step: '3',
    label: 'Test Bench',
    desc: 'Chat with the generated co-worker.',
    href: '/test-bench',
    icon: '🔬',
  },
  {
    step: '4',
    label: 'Export',
    desc: 'Download Markdown or JSON.',
    href: '/export',
    icon: '↓',
  },
];

export default function HomePage() {
  return (
    <>
      <Nav />
      <main className="pb-20">

        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <section className="border-b border-border-soft bg-surface">
          <AppShell className="py-16">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

              {/* Left: copy + CTAs */}
              <div>
                <p className="text-xs font-semibold text-blueprint uppercase tracking-widest mb-3">
                  AI Builders Challenge · Wildcard: Future of Work
                </p>
                <h1 className="text-4xl font-bold text-ink leading-tight mb-4">
                  Forge auditable AI<br className="hidden sm:block" /> co-worker blueprints
                </h1>
                <p className="text-lg text-ink-secondary max-w-lg leading-relaxed mb-8">
                  Turn a rough AI-worker idea into a scoped, testable, exportable system
                  prompt — then validate the generated co-worker live.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/intake"
                    className="inline-flex items-center justify-center h-11 px-[18px] bg-primary text-white text-sm font-semibold rounded-md hover:bg-primary-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
                  >
                    Start building →
                  </Link>
                  <Link
                    href="/intake"
                    className="inline-flex items-center justify-center h-11 px-[18px] bg-surface border border-border-default text-ink text-sm font-medium rounded-md hover:bg-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
                  >
                    Load sample brief
                  </Link>
                </div>
              </div>

              {/* Right: Blueprint Preview card */}
              <div className="bg-surface border border-border-default rounded-lg p-6 shadow-card-md">
                <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-4">
                  Blueprint Preview
                </p>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-ink-muted mb-1">Project</p>
                    <p className="text-sm font-semibold text-ink">LaunchOps War Room</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted mb-1">Disciplines selected</p>
                    <div className="flex flex-wrap gap-1.5">
                      {['Project Management', 'Operations & Productivity', 'Decision Science', 'Risk Management'].map((d) => (
                        <span key={d} className="inline-flex items-center h-6 px-2 bg-blueprint-soft text-blueprint border border-blueprint/20 rounded-full text-xs font-medium">
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted mb-1">Output</p>
                    <div className="flex flex-wrap gap-1.5">
                      {['System prompt', 'Markdown', 'JSON bundle'].map((o) => (
                        <span key={o} className="inline-flex items-center h-6 px-2 bg-surface-muted text-ink-secondary border border-border-soft rounded-full text-xs font-medium">
                          {o}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-border-soft">
                    <span className="inline-flex items-center gap-1.5 h-6 px-2 bg-green-50 text-green-700 border border-green-200 rounded-full text-xs font-medium">
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-success" />
                      Ready to test
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </AppShell>
        </section>

        {/* ── How It Works ─────────────────────────────────────────────── */}
        <section className="border-b border-border-soft bg-base">
          <AppShell className="py-12">
            <h2 className="text-xs font-semibold text-ink-muted uppercase tracking-widest mb-6">
              How it works
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PIPELINE_STEPS.map(({ step, label, desc, href, icon }) => (
                <Link
                  key={step}
                  href={href}
                  className="group block bg-surface border border-border-soft rounded-lg p-5 shadow-card hover:border-blueprint hover:shadow-card-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blueprint-soft text-blueprint text-xs font-bold">
                      {step}
                    </span>
                    <span className="text-base" aria-hidden="true">{icon}</span>
                  </div>
                  <p className="text-sm font-semibold text-ink mb-1 group-hover:text-blueprint transition-colors">
                    {label}
                  </p>
                  <p className="text-xs text-ink-muted">{desc}</p>
                </Link>
              ))}
            </div>

            {/* Pipeline connector hint */}
            <p className="mt-4 text-xs text-ink-muted text-center">
              Intake → Forge → Test Bench → Export
            </p>
          </AppShell>
        </section>

        {/* ── Flagship Demo ─────────────────────────────────────────────── */}
        <section>
          <AppShell className="py-12">
            <div className="bg-surface border border-border-soft rounded-lg p-6 shadow-card max-w-2xl">
              <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-2">
                Flagship Demo
              </p>
              <h3 className="text-lg font-semibold text-ink mb-2">
                LaunchOps War Room Copilot
              </h3>
              <p className="text-sm text-ink-secondary leading-relaxed mb-4">
                Turns messy launch notes into a critical path, 48-hour sprint plan, surfaced
                blockers, and explicit risks — with no invented owners or deadlines. Generated
                entirely inside MetaForge using the discipline taxonomy and PIPEFORGE compiler.
              </p>
              <Link href="/intake" className="text-sm text-blueprint font-medium hover:underline">
                Try the LaunchOps demo →
              </Link>
            </div>
          </AppShell>
        </section>

      </main>
    </>
  );
}
