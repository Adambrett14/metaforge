/**
 * app/page.tsx — MetaForge landing page (Sunset Arcane Forge theme)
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
        <section style={{ borderBottom: '1px solid #E9D7F5' }}>
          <AppShell className="py-16">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

                {/* Left: copy + CTAs */}
                <div>
                  <p
                    className="text-xs font-semibold uppercase tracking-widest mb-3"
                    style={{ color: '#D96BAF' }}
                  >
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
                      className="inline-flex items-center justify-center h-11 px-[18px] text-white text-sm font-semibold rounded-md transition-all hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
                      style={{
                        background: 'linear-gradient(135deg, #5B2A86 0%, #3B245C 100%)',
                        boxShadow: '0 2px 8px rgba(91, 42, 134, 0.30)',
                      }}
                    >
                      Start building →
                    </Link>
                    <Link
                      href="/intake?surprise=1"
                      className="inline-flex items-center justify-center h-11 px-[18px] text-sm font-medium rounded-md transition-all hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
                      style={{
                        background: 'linear-gradient(135deg, #D96BAF 0%, #F6A98F 100%)',
                        color: '#FFF9FC',
                        boxShadow: '0 2px 8px rgba(217,107,175,0.28)',
                      }}
                    >
                      ✦ Surprise Me
                    </Link>
                    <Link
                      href="/intake"
                      className="inline-flex items-center justify-center h-11 px-[18px] text-deep-plum text-sm font-medium rounded-md transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
                      style={{
                        background: '#FFF9FC',
                        border: '1px solid #D8B8F0',
                      }}
                    >
                      Load sample brief
                    </Link>
                  </div>
                </div>

                {/* Right: Blueprint Preview card */}
                <div
                  className="rounded-lg p-6 shadow-card-md"
                  style={{
                    background: 'rgba(255,249,252,0.90)',
                    border: '1px solid #D8B8F0',
                    backdropFilter: 'blur(8px)',
                  }}
                >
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
                          <span
                            key={d}
                            className="inline-flex items-center h-6 px-2 rounded-full text-xs font-medium"
                            style={{
                              background: '#F0E6FF',
                              color: '#5B2A86',
                              border: '1px solid #D8B8F0',
                            }}
                          >
                            {d}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted mb-1">Output</p>
                      <div className="flex flex-wrap gap-1.5">
                        {['System prompt', 'Markdown', 'JSON bundle'].map((o) => (
                          <span
                            key={o}
                            className="inline-flex items-center h-6 px-2 rounded-full text-xs font-medium"
                            style={{
                              background: '#FFF3F8',
                              color: '#7B668E',
                              border: '1px solid #E9D7F5',
                            }}
                          >
                            {o}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="pt-2" style={{ borderTop: '1px solid #E9D7F5' }}>
                      <span
                        className="inline-flex items-center gap-1.5 h-6 px-2 rounded-full text-xs font-medium"
                        style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0' }}
                      >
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
        <section style={{ borderBottom: '1px solid #E9D7F5', background: 'rgba(248,240,255,0.55)' }}>
          <AppShell className="py-12">
            <h2 className="text-xs font-semibold text-ink-muted uppercase tracking-widest mb-6">
              How it works
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PIPELINE_STEPS.map(({ step, label, desc, href, icon }) => (
                <Link
                  key={step}
                  href={href}
                  className="group block arcane-step-card rounded-lg p-5 shadow-card transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span
                      className="inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold"
                      style={{ background: '#F0E6FF', color: '#5B2A86' }}
                    >
                      {step}
                    </span>
                    <span className="text-base" aria-hidden="true">{icon}</span>
                  </div>
                  <p className="text-sm font-semibold text-ink mb-1 group-hover:text-royal-violet transition-colors">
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
            <div
              className="rounded-lg p-6 shadow-card max-w-2xl"
              style={{
                background: 'rgba(255,249,252,0.88)',
                border: '1px solid #E9D7F5',
                backdropFilter: 'blur(6px)',
              }}
            >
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
              <Link
                href="/intake"
                className="text-sm font-medium hover:underline"
                style={{ color: '#D96BAF' }}
              >
                Try the LaunchOps demo →
              </Link>
            </div>
          </AppShell>
        </section>

      </main>
    </>
  );
}
