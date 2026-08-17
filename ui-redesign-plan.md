# MetaForge UI Redesign Plan — Blueprint Studio

**Scope:** Front-end visual redesign only.
**Constraint:** No changes to routes, API logic, provider code, templates, taxonomy,
/private/, or .env.local. All existing functionality preserved.
**Target:** Professional Blueprint Studio aesthetic per the PixelPolish mandate.
**Status:** [ ] IN PROGRESS

---

## Audit Findings (Pre-Plan)

**Styling:** 100% Tailwind utility classes. No CSS modules. No CSS-in-JS.
**Tokens:** 6 CSS variables defined in `globals.css` but never used — all colors are
hardcoded hex literals throughout every component.
**Fonts:** No custom font. System sans-serif only.
**Containers:** `max-w-5xl` on landing, `max-w-3xl` on workflow pages — too narrow.
**Current colors:** `#1f2328`, `#57606a`, `#3b82d4`, `#f7f8fa`, `#e5e7eb`.
**Collapsibles:** Native `<details>/<summary>` with no JS — keep this pattern.
**Reusable today:** Nav, ProviderStatus, ProviderSelector, CompiledPromptViewer.
**Inline sub-components:** Field (Intake), Collapsible (CompiledPromptViewer),
MessageBubble (Test Bench), StepIndicator (Forge).
**No shadows:** Flat border-only design. Introduce minimal shadow as an option.

---

## Sub-Task 1 — Design Token Foundation

**Intent:**
Replace all hardcoded hex values with a single authoritative token layer.
Wire tokens into the Tailwind config so every component inherits them
without per-file edits. Add font setup (IBM Plex Sans + IBM Plex Mono via
`next/font/google`) so the app no longer depends on browser defaults.

**Expected Outcomes:**
- `tailwind.config.ts` has `theme.extend` with all color, font, spacing, radius, and
  shadow tokens matching the mandate.
- `app/globals.css` CSS variables are updated to match new token values and are the
  single source of truth.
- `app/layout.tsx` imports IBM Plex Sans and IBM Plex Mono via `next/font/google`,
  applies them as CSS variables, and passes them to `<body>`.
- All hardcoded hex literals replaced with Tailwind semantic class names
  (e.g., `text-[#1f2328]` → `text-ink`, `bg-[#3b82d4]` → `bg-blueprint`).
- `npm run build` remains clean.

**Todo List:**
1. Install nothing new — `next/font/google` is already available in Next.js 15.
2. Edit `tailwind.config.ts`:
   - Extend colors: `ink` (#0F172A), `ink-secondary` (#475569), `ink-muted` (#64748B),
     `surface` (#FFFFFF), `surface-muted` (#F1F5F9), `bg-base` (#F8FAFC),
     `border-default` (#D9E2EC), `border-soft` (#E5EAF1),
     `blueprint` (#2563EB), `blueprint-soft` (#EFF6FF),
     `forge-amber` (#F59E0B), `primary` (#111827), `primary-hover` (#030712),
     `success` (#16A34A), `warning` (#D97706), `danger` (#DC2626),
     `focus-ring` (#93C5FD).
   - Extend fontFamily: `sans: ['var(--font-sans)', 'ui-sans-serif', ...]`,
     `mono: ['var(--font-mono)', 'ui-monospace', ...]`.
   - Extend borderRadius: `sm: 8px`, `md: 10px`, `lg: 14px`, `xl: 18px`.
   - Extend boxShadow: `card: '0 1px 2px rgba(15,23,42,0.04)'`.
3. Edit `app/globals.css`: update CSS variable names and values to match new tokens.
   Keep `@import "tailwindcss"` at top.
4. Edit `app/layout.tsx`: import `IBM_Plex_Sans` and `IBM_Plex_Mono` from
   `next/font/google`, assign to `--font-sans` and `--font-mono` CSS variables,
   apply to `<body className>`.
5. Global find-and-replace all hardcoded hex class instances across all component
   and page files (see color mapping table below).
6. Run `npm run build` — fix any class-name resolution errors.

**Color Mapping (old → new Tailwind class):**

| Old class fragment | New Tailwind class |
|---|---|
| `text-[#1f2328]` / `text-[#0F172A]` | `text-ink` |
| `text-[#57606a]` / `text-[#475569]` | `text-ink-secondary` |
| `text-[#64748B]` | `text-ink-muted` |
| `bg-[#1f2328]` / `bg-[#111827]` | `bg-primary` |
| `bg-[#f7f8fa]` / `bg-[#F1F5F9]` | `bg-surface-muted` |
| `bg-[#F8FAFC]` | `bg-base` |
| `bg-[#EFF6FF]` / `bg-blue-50` | `bg-blueprint-soft` |
| `border-[#e5e7eb]` / `border-[#D9E2EC]` | `border-border-default` |
| `border-[#E5EAF1]` | `border-border-soft` |
| `text-[#3b82d4]` / `text-[#2563EB]` | `text-blueprint` |
| `bg-[#3b82d4]` / `hover:bg-[#3b82d4]` | `bg-blueprint` / `hover:bg-blueprint` |
| `ring-[#3b82d4]` / `focus:ring-[#3b82d4]` | `ring-focus-ring` |
| `border-[#3b82d4]` | `border-blueprint` |
| `accent-[#3b82d4]` | `accent-blueprint` |
| `hover:bg-[#3b82d4]` on primary button | `hover:bg-blueprint` |

**Relevant Files:**
- `tailwind.config.ts`
- `app/globals.css`
- `app/layout.tsx`
- All files containing hardcoded `#` hex values in class strings:
  `app/page.tsx`, `app/intake/page.tsx`, `app/forge/page.tsx`,
  `app/test-bench/page.tsx`, `app/export/page.tsx`,
  `components/layout/Nav.tsx`, `components/compiler/CompiledPromptViewer.tsx`,
  `components/status/ProviderStatus.tsx`, `components/test-bench/ProviderSelector.tsx`

**Status:** [ ] pending

---

## Sub-Task 2 — Shared Component Library

**Intent:**
Extract and create the reusable primitives the redesigned pages will all use.
Build these before touching any page so page rewrites are clean and consistent.

**Expected Outcomes:**
- `components/ui/Button.tsx` — primary / secondary / ghost / link variants,
  44px height, loading state, disabled state, focus ring.
- `components/ui/Badge.tsx` — provider / status / version / priority badge variants.
- `components/ui/Alert.tsx` — info / warning / error / dry-run variants. Replaces
  all inline amber/red alert boxes across pages.
- `components/ui/Collapsible.tsx` — extracted from CompiledPromptViewer's inline
  `<Collapsible>`, with count badge slot and description slot.
- `components/ui/PromptPanel.tsx` — the new polished prompt/code artifact panel
  (header with title + badges + actions, scrollable monospaced body).
- `components/layout/AppShell.tsx` — the wider 1120px shell with `px-6` padding.
- `npm run build` remains clean.

**Todo List:**

### 2a — `components/ui/Button.tsx`
- Props: `variant: 'primary' | 'secondary' | 'ghost' | 'link'`,
  `size: 'sm' | 'md'` (default md), `loading?: boolean`, standard HTML button props.
- Primary: `h-11 px-[18px] rounded-md bg-primary text-white font-semibold text-sm
  hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-focus-ring
  focus-visible:ring-offset-2 disabled:bg-slate-300 disabled:text-ink-muted
  disabled:cursor-not-allowed transition-colors`.
- Secondary: same height/radius, `bg-surface border border-border-default text-ink
  hover:bg-base`.
- Ghost: no border, `text-ink-secondary hover:text-ink hover:bg-base`.
- Link: `text-blueprint text-sm font-medium hover:underline` — min 40px click target.
- Loading: replace children with `<span aria-hidden>…</span>` spinner and
  add `aria-busy="true"`.
- Export as named + default.

### 2b — `components/ui/Badge.tsx`
- Props: `variant: 'neutral' | 'blueprint' | 'amber' | 'success' | 'danger' | 'dry-run'`,
  `dot?: boolean`, `children`.
- Base: `inline-flex items-center gap-1.5 h-6 px-2 rounded-full text-xs font-medium`.
- Variants map to color token classes.
- `dot` prop adds a 6px filled circle before children.
- Never rely on color alone — always include text label.

### 2c — `components/ui/Alert.tsx`
- Props: `variant: 'info' | 'warning' | 'error' | 'dry-run'`, `children`, `title?: string`.
- Maps to existing amber/red/blue patterns but using token classes.
- `dry-run` variant: amber colors + "⚠️ Dry Run — No LLM. Not real AI." prefix.

### 2d — `components/ui/Collapsible.tsx`
- Props: `title: string`, `count?: number`, `description?: string`,
  `defaultOpen?: boolean`, `children`.
- Uses native `<details>/<summary>` — no JS state needed.
- Summary row: left-aligned title + description, right-aligned count badge + chevron.
- Add CSS `details[open] > summary .chevron { transform: rotate(180deg) }` transition.
- Export as named + default.

### 2e — `components/ui/PromptPanel.tsx`
- Props: `title: string`, `version?: string`, `provider?: string`, `model?: string`,
  `timestamp?: string`, `content: string`, `onCopy?: () => void`,
  `onExportMd?: () => void`, `onExportJson?: () => void`,
  `isDryRun?: boolean`.
- Structure:
  - Panel wrapper: `bg-surface border border-border-default rounded-lg overflow-hidden
    shadow-card`.
  - Header: `bg-surface-muted border-b border-border-soft px-4 py-3 flex items-center
    justify-between`.
  - Header left: title (`text-sm font-semibold text-ink`) + version Badge +
    provider/model Badge.
  - Header right: Copy / Export MD / Export JSON buttons (ghost/icon size).
  - Body: `bg-base p-4 font-mono text-mono-sm leading-5 max-h-[420px] overflow-auto
    whitespace-pre-wrap break-words`.
  - If `isDryRun` show the amber Alert above the header.
- Add a `copied` state (2s timeout) that swaps the Copy button text to "Copied ✓".

### 2f — `components/layout/AppShell.tsx`
- A simple wrapper: `<div className="max-w-[1120px] mx-auto px-6">`.
- Used inside each page's `<main>` instead of inline `mx-auto max-w-*`.
- Accepts `className` prop for page-specific overrides.

**Relevant Files (new):**
- `components/ui/Button.tsx`
- `components/ui/Badge.tsx`
- `components/ui/Alert.tsx`
- `components/ui/Collapsible.tsx`
- `components/ui/PromptPanel.tsx`
- `components/layout/AppShell.tsx`

**Relevant Files (modified):**
- `components/compiler/CompiledPromptViewer.tsx` — refactor to use PromptPanel +
  new Collapsible + Alert instead of inline equivalents.

**Status:** [ ] pending

---

## Sub-Task 3 — Navigation Redesign

**Intent:**
Redesign Nav to 56px height, active-page underline, blueprint accent on active,
wider shell, `Reset Demo` demoted to tertiary visual weight.

**Expected Outcomes:**
- Nav is 56px tall.
- Active page link has `text-ink` + `2px border-b border-blueprint` underline.
- Inactive links are `text-ink-secondary`, hover `text-ink`.
- `Reset Demo` is visually tertiary — small, ghost, no competing with primary CTAs.
- Nav uses `AppShell` max-width.
- `usePathname()` detects active route.

**Todo List:**
1. Edit `components/layout/Nav.tsx`.
2. Add `usePathname` from `next/navigation`.
3. Set `<nav>` to `h-14 border-b border-border-soft bg-surface`.
4. Inner wrapper: use `AppShell` or equivalent `max-w-[1120px] mx-auto px-6`.
5. Logo: `font-semibold text-sm text-ink tracking-tight`.
6. Nav links: map over `NAV_LINKS`, apply active state when
   `pathname.startsWith(href)`. Active = `text-ink border-b-2 border-blueprint pb-[2px]`,
   inactive = `text-ink-secondary hover:text-ink`.
7. Reset Demo button: `text-xs text-ink-muted hover:text-ink-secondary px-2 py-1
   rounded` — no border, no competing weight.

**Relevant Files:** `components/layout/Nav.tsx`

**Status:** [ ] pending

---

## Sub-Task 4 — Landing Page Redesign

**Intent:**
Replace the current centered narrow landing with a two-column hero + "How It Works"
section + demoted dev/provider status section. The product must feel real.

**Expected Outcomes:**
- Two-column hero on desktop (text left, Blueprint Preview card right).
- Primary CTA: "Start building →" → `/intake`.
- Secondary CTA: "Load sample brief" → `/intake?demo=1` (or just `/intake`; the
  seed button is on intake — this just navigates there with a note).
- "How It Works" section: four step cards with icons, tighter copy per mandate.
- Provider status / dev diagnostics demoted to a collapsed `<details>` section
  at the bottom — not removed, just secondary.
- No M1/skeleton badge language visible to end users.
- Uses `AppShell` (1120px max-width).

**Todo List:**
1. Edit `app/page.tsx`.
2. Wrap content in `AppShell`.
3. **Hero section** — `grid grid-cols-1 lg:grid-cols-2 gap-12 py-16 items-center`:
   - Left: eyebrow (`text-xs font-semibold text-blueprint uppercase tracking-wider`),
     H1 (`text-4xl font-bold text-ink leading-tight`), subtitle
     (`text-lg text-ink-secondary`), CTA group.
   - Right: `BlueprintPreviewCard` — a static card showing what the product outputs
     (project name, disciplines, output formats, status badge). Styled as
     `bg-surface border border-border-default rounded-lg p-6 shadow-card`.
4. **CTA group**: primary Button "Start building →" to `/intake`, secondary Button
   "Load sample brief" to `/intake` (seed loads on that page).
5. **How It Works** — `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-12`:
   - Each card: step number (blueprint pill), title, one sentence, `rounded-lg border
     border-border-soft bg-surface p-5 shadow-card`.
   - Updated copy per mandate.
6. **Dev status section** — wrap existing `<ProviderStatus />` inside a `<details>`
   with summary "Development status" styled as secondary. Position at bottom of page.
7. Remove the inline M1 badge / skeleton language from the user-facing UI.

**Relevant Files:** `app/page.tsx`

**Status:** [ ] pending

---

## Sub-Task 5 — Intake Page Redesign

**Intent:**
Two-column desktop layout (main form + helper rail), improved field labels with
helper text, optional fields in a collapsed section, one dominant CTA.

**Expected Outcomes:**
- Desktop: `grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8`.
- All required fields have visible `<label>` + helper text below, not just placeholder.
- Optional fields section collapsed by default using native `<details>`.
- Helper rail on desktop: "What makes a good brief?" tips + character count / field
  completion indicator.
- Seed button is secondary, not competing with the primary CTA.
- Primary CTA: "Continue to Forge →" (per mandate copy change).
- Field sizes match mandate minimums: concept textarea `min-h-[128px]`,
  core problem + desired outcome `min-h-[96px]`.
- Error messages appear below their field, not in a global banner.
- Accessibility: all inputs have `id` + `htmlFor` pairing, `required` attribute,
  `aria-describedby` for helper text.
- `npm run build` clean.

**Todo List:**
1. Edit `app/intake/page.tsx`.
2. Wrap in two-column grid: left = form, right = helper rail.
3. Update `input()` / `textarea()` utility to use token classes.
4. For each required field: add `<label htmlFor={id}>`, helper text `<p>`,
   wire `aria-describedby`.
5. Update placeholder text and labels per mandate copy table.
6. Wrap optional fields (tone, constraints, privacy, risk) in a `<Collapsible>`
   (from Sub-Task 2d) labeled "Optional guidance".
7. Build `HelperRail` sub-component (inline, right column): tips card + completion
   indicator + "Load sample brief" secondary Button.
8. Update primary submit button text to "Continue to Forge →".
9. Seed button: secondary Button, not competing with primary.
10. Keep existing `onSubmit` / API call logic unchanged.

**Relevant Files:** `app/intake/page.tsx`

**Status:** [ ] pending

---

## Sub-Task 6 — Forge / Compile Page Redesign

**Intent:**
Scope Review and Dialect steps get polish. Blueprint Ready step gets the two-column
layout with PromptPanel as the dominant artifact and an audit/actions rail.

**Expected Outcomes:**
- **Scope Review:** Discipline cards feel like proper cards (white bg, border, rounded-lg,
  shadow-card). Stakes badge uses Badge component. Collapsibles (Assumptions, Open
  Questions, etc.) use the new Collapsible component.
- **Dialect:** Clean recommendation panel with clear override section.
- **Blueprint Ready:** Two-column desktop layout. Left = PromptPanel (dominant artifact).
  Right = audit rail with Blueprint Status badge, Collapsibles for Design Notes /
  Assumptions / Safety / Test Scenarios / Compile Diagnostics, and primary CTA
  "Open in Test Bench →".
- Local Forge substep indicator (`Scope → Dialect → Compile`) visible only inside Forge,
  styled as connected steps (not competing with global nav).
- All actions grouped per mandate: primary (Open in Test Bench), secondary (Copy,
  Export MD, Export JSON), tertiary (Build another).
- One dominant CTA per screen.
- `npm run build` clean.

**Todo List:**
1. Edit `app/forge/page.tsx`.
2. Update `StepIndicator` component (local): use blueprint accent for active step,
   checkmark for completed steps, muted for future steps.
3. **Scope Review step**: wrap discipline list in card-per-item with `rounded-lg
   shadow-card`. Replace inline badge styles with `<Badge>` component.
   Replace `<details>` collapsibles with new `<Collapsible>` (count badge visible).
4. **Dialect step**: polished recommendation panel (`bg-surface border border-border-soft
   rounded-lg p-5`). Override section uses `<Collapsible>`.
5. **Compiling step**: keep spinner; improve text to show substep states
   ("Scoping idea… → Selecting dialect… → Compiling blueprint…") using a step list
   that advances. Note: only show states the app can honestly represent — use a
   simple time-based sequence on the spinner, not fake API signals.
6. **Blueprint Ready step**:
   - Replace current layout with two-column: `grid grid-cols-1 lg:grid-cols-[1fr_320px]
     gap-8`.
   - Left: `<PromptPanel>` fed with compiled prompt data.
   - Right: audit rail —
     a. Blueprint status badge (green "Ready to test").
     b. `<Collapsible title="Design Notes" count={n}>`.
     c. `<Collapsible title="Assumptions" count={n}>`.
     d. `<Collapsible title="Safety Notes" count={n}>`.
     e. `<Collapsible title="Test Scenarios" count={n}>`.
     f. `<Collapsible title="Compile Diagnostics" defaultOpen={false}>`.
     g. Primary Button "Open in Test Bench →".
     h. Ghost/secondary group: Copy prompt, Export Markdown, Export JSON.
     i. Link button "Build another".
7. Move `compileDiagnostics` display entirely into the `Compile Diagnostics` collapsible.
8. Keep all existing state logic (`compileDiagnostics`, `dialectChoice`, `compiled`,
   session storage writes) unchanged.

**Relevant Files:** `app/forge/page.tsx`, `components/compiler/CompiledPromptViewer.tsx`

**Note:** `CompiledPromptViewer` may be superseded by `PromptPanel` + individual
`Collapsible` instances in the Blueprint Ready step. Decide during implementation
whether to refactor `CompiledPromptViewer` to wrap `PromptPanel` or inline the
new structure directly in `forge/page.tsx`. Either approach is valid.

**Status:** [ ] pending

---

## Sub-Task 7 — Test Bench Page Redesign

**Intent:**
Two-column desktop layout: chat area left, blueprint summary + test scenarios rail
right. Improve message bubbles, metadata footer, and provider selector placement.

**Expected Outcomes:**
- Desktop: `grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6`.
- Chat transcript: scrollable area with clear user/assistant distinction.
  User bubbles: right-aligned, `bg-primary text-white`. Assistant bubbles:
  left-aligned, `bg-surface border border-border-soft`.
- Metadata footer: stays as-is functionally, styled with token classes.
  Dry-run badge uses `<Badge variant="dry-run">`.
- Side rail: co-worker name (from compiled.title), provider/model badge,
  safety notes summary (first item), test scenario cards.
- Test scenario cards: each scenario from `compiled.test_scenarios` shown as a
  clickable card that populates the input box — same behavior as today if it exists,
  or simply populates input if not.
- Provider selector: placed above the chat input (same as today), uses token classes.
- Send button: primary Button.
- Reset chat / Start Over: ghost / link buttons.
- `npm run build` clean.

**Todo List:**
1. Edit `app/test-bench/page.tsx`.
2. Wrap in two-column grid.
3. Left column: existing chat transcript + input area. Apply token classes.
   Use `<Badge variant="dry-run">` for dry-run messages.
   Use `<Alert variant="dry-run">` for session-level dry-run banner.
4. Right column: new `<TestBenchRail>` sub-component (inline):
   - Co-worker name and version from `compiled.title`.
   - `<Badge>` for provider/model.
   - First safety note from `compiled.safety_notes` if present.
   - Test scenario cards (map over `compiled.test_scenarios`, each has a
     "Use this →" ghost button that sets `input` state).
5. Replace all hardcoded hex classes with token classes throughout.
6. Keep all existing session storage, provider, send, transcript logic unchanged.

**Relevant Files:** `app/test-bench/page.tsx`, `components/test-bench/ProviderSelector.tsx`

**Status:** [ ] pending

---

## Sub-Task 8 — Export Page Redesign

**Intent:**
Replace the current single export block with three format cards (Markdown, JSON,
Copy), clear hierarchy, and one dominant CTA.

**Expected Outcomes:**
- Three export format cards in a grid or list.
- Each card: format name, one-sentence explanation, action button, last-generated
  timestamp if available.
- Primary CTA: "Download Markdown".
- Secondary: "Copy JSON", "Copy prompt".
- Tertiary: "Back to Test Bench" link button.
- Dry-run warning (if applicable) uses `<Alert variant="dry-run">`.
- Blueprint summary section (title, dialect, provider) uses token classes.
- `npm run build` clean.

**Todo List:**
1. Edit `app/export/page.tsx`.
2. Wrap in `AppShell`.
3. Build format card grid: `grid grid-cols-1 sm:grid-cols-3 gap-4`.
   Each card: `bg-surface border border-border-soft rounded-lg p-5 shadow-card`.
4. Primary Button on Markdown card: "Download Markdown".
5. Secondary Button on JSON card: "Copy JSON" (or download if that's current behavior —
   preserve existing action, just restyle).
6. Ghost Button: "Copy prompt".
7. Link button: "← Back to Test Bench".
8. Blueprint summary: small card above the format cards showing title, dialect badge,
   provider badge, prompt version.
9. Dry-run: `<Alert variant="dry-run">` if `bundle.warnings` contains dry-run note.
10. Replace all hardcoded hex classes with token classes.

**Relevant Files:** `app/export/page.tsx`

**Status:** [ ] pending

---

## Sub-Task 9 — Final Polish + QA Pass

**Intent:**
Confirm the full app uses one consistent visual system. Verify all interactive states,
mobile layout, accessibility basics, and that nothing functionally broke.

**Expected Outcomes:**
- `npm run build` clean, zero TypeScript errors.
- `npm run build:taxonomy` still passes.
- Git safety: `/private/` and `.env.local` not tracked.
- Full browser test path (Reset → Intake → Forge → Test Bench → Export) passes
  with real Poe provider.
- No hardcoded hex class literals remain in any component or page file.
- No `<!-- TODO -->` markers introduced.
- No secrets introduced.
- Responsive: landing, intake, forge all work on mobile (single column).
- Dry-run clearly labeled everywhere.
- watsonx remains OPEN/PENDING — no false claims.

**Todo List:**
1. Run `npm run build` — fix any type errors.
2. Run `npm run build:taxonomy`.
3. Run `git ls-files --error-unmatch private/` + `.env.local` — confirm untracked.
4. Run `grep` for remaining hardcoded hex values: `grep -r "#[0-9a-fA-F]\{6\}"
   --include="*.tsx" --include="*.ts" app/ components/` — resolve any remaining.
5. Manual browser pass: desktop and mobile viewport (Firefox/Chrome responsive mode).
6. Keyboard navigation: Tab through Intake form fields, Forge steps, Test Bench input.
7. Verify copy-to-clipboard feedback (toast or button-text change) works on Forge +
   Export pages.
8. Verify dry-run amber labels visible everywhere they were before.
9. Verify Compile Diagnostics collapsible still opens and shows all fields.
10. Update `docs/bob/BOB_LOG.md` with a new entry (Entry 015) covering the redesign.

**Relevant Files:** All modified files above, `docs/bob/BOB_LOG.md`

**Status:** [ ] pending

---

## Implementation Order (for Agent mode)

```
Sub-Task 1 (tokens + fonts)        → build check
Sub-Task 2 (shared components)     → build check
Sub-Task 3 (nav)                   → build check
Sub-Task 4 (landing)               → build check
Sub-Task 5 (intake)                → build check
Sub-Task 6 (forge/compile)         → build check
Sub-Task 7 (test bench)            → build check
Sub-Task 8 (export)                → build check
Sub-Task 9 (QA + BOB_LOG entry)    → final
```

Each sub-task is independently buildable. Do not merge sub-tasks.
Run `npm run build` after each.

---

## What Is NOT Changing

- All routes (`/`, `/intake`, `/forge`, `/test-bench`, `/export`, all `/api/*`).
- All API route logic (`/api/forge/scope`, `/api/forge/compile`, `/api/llm`, etc.).
- All provider logic (`poe.ts`, `watsonx.ts`, `dry-run.ts`, `registry.ts`).
- All domain logic (`scoping.ts`, `compiler.ts`, `dialect.ts`, etc.).
- All schemas (`intake.schema.ts`, `scoping.schema.ts`, etc.).
- All prompt templates (`compiler-pipeline.prompt.md`, etc.).
- All taxonomy files.
- `/private/` — not touched.
- `.env.local` — not touched.
- BOB_LOG claims — watsonx remains OPEN/PENDING, no new provider claims.
- Session storage key names or structure.
- The MeetingOps demo fixture or seed behavior.
- Export bundle format or content.

---

## Agent-Mode Execution Prompt

Use this prompt when switching to Agent mode:

```
Execute MetaForge UI redesign per ui-redesign-plan.md. Process one sub-task
at a time. After each sub-task run npm run build and confirm clean before
continuing.

Overriding constraints:
- Do not touch /private/, .env.local, or any API/provider/domain/schema/template file.
- Do not change any route, session storage key, or export format.
- Do not claim watsonx works — it remains OPEN/PENDING.
- Do not add features. Only redesign the visual layer.
- Use token class names (e.g. text-ink, bg-blueprint) after Sub-Task 1 establishes them.
- Every interactive component must have hover, focus, disabled states.
- Dry-run must remain clearly labeled everywhere it was before.

Start with Sub-Task 1. Read ui-redesign-plan.md first.
Report: files changed, build result, any deviations from plan.
```
