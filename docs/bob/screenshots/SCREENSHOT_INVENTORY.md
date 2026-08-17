# Screenshot Inventory — MetaForge BOB_LOG Evidence

**Status:** M4 FINAL — last updated 2026-08-16
**Required:** 5–8 sanitized screenshots minimum (CHP §5 M4 Task 3)
**All 17 refs:** mapped below with status and guidance

---

## Priority Minimum Set (take these first)

| # | File | BOB_LOG Entry | Status | Priority |
|---|------|---------------|--------|----------|
| 1 | `01-plan-architecture.png` | Entry 001 | NEEDED | ⭐ High — proves Plan mode use |
| 2 | `06-m2-domain-agent.png` | Entry 006 | NEEDED | ⭐ High — proves Agent mode implementation |
| 3 | `10-m30-provider-spike.png` | Entry 010 | NEEDED | ⭐ High — proves real Poe call |
| 4 | `12-m3-test-bench-poe.png` | Entry 011 | NEEDED | ⭐ High — proves live Test Bench with metadata |
| 5 | `14-m35-pipeline-template.png` | Entry 012 | NEEDED | ⭐ High — proves PIPEFORGE output |
| 6 | `16-m4-readme-complete.png` | Entry 013 | NEEDED | ⭐ High — proves M4 Bob usage |
| 7 | `17-m4-final-build.png` | Entry 014 | NEEDED | High — proves clean build |
| 8 | `13-m3-export-page.png` | Entry 011 | NEEDED | Medium — proves Export |

---

## Full Shot List

### 01-plan-architecture.png
**BOB_LOG:** Entry 001 — M1 Architecture Planning
**Bob Mode:** Plan mode
**What to show:** Bob Plan mode chat window — the M1 execution plan being generated or the m1-skeleton-plan.md output visible. Clearly shows Plan mode label in the UI.
**What to avoid:** No API keys, no .env.local visible, no private prompt content, no personal account pages.
**Suggested:** Screenshot of Bob UI with m1-skeleton-plan.md open, or the Plan mode session producing the file tree / task list.

---

### 02-agent-skeleton.png
**BOB_LOG:** Entry 002 — M1 Skeleton Implementation
**Bob Mode:** Agent mode
**What to show:** Bob Agent mode session — the skeleton folder structure being created, or the terminal showing the Next.js app initialized.
**What to avoid:** No API keys, no secrets.
**Suggested:** Bob Agent mode with a file creation action visible, or terminal with `npm install` output.
**Priority:** Medium (the M2 domain shot is stronger evidence of meaningful use)

---

### 03-provider-debug.png
**BOB_LOG:** Entry 004 — Poe Smoke Attempt
**Bob Mode:** Agent mode or browser
**What to show:** Browser showing `/api/smoke/poe` returning `{ ok: true, provider: "poe", model: "Claude-Opus-4.8" }`, or terminal showing the smoke-poe script result.
**What to avoid:** No API key value visible — only the response JSON. Blur or crop terminal if env vars are shown.
**Suggested:** Browser devtools Network tab or browser showing the JSON response directly at `http://localhost:3000/api/smoke/poe`.

---

### 04-m1-watsonx-smoke.png
**BOB_LOG:** Entry 003 — watsonx Hello-World Attempt
**Status:** ⏳ OPEN/PENDING — take when (if) watsonx is provisioned
**What to show:** watsonx smoke result — pass or documented fail with error type.
**What to avoid:** No API key, no project ID, no personal account pages.
**Note:** If watsonx is never provisioned before submission, this screenshot is skipped. Entry 003 is documented as OPEN/PENDING.

---

### 05-m2-plan.png
**BOB_LOG:** Entry 005 — M2 Architecture Planning
**Bob Mode:** Plan mode
**What to show:** Bob Plan mode — m2-core-plan.md being generated or the plan file open.
**What to avoid:** No secrets.
**Priority:** Medium

---

### 06-m2-domain-agent.png
**BOB_LOG:** Entry 006 — M2 Domain Logic
**Bob Mode:** Agent mode
**What to show:** Bob Agent mode — domain files being created (scoping.ts, compiler.ts, or API routes). Shows substantial implementation work.
**What to avoid:** No private prompt content visible in editor, no secrets.
**Suggested:** Bob Agent mode with multiple file creation actions visible.
**Priority:** ⭐ High

---

### 07-m2-ui-agent.png
**BOB_LOG:** Entry 007 — M2 UI
**Bob Mode:** Agent mode
**What to show:** Bob Agent mode — app/intake/page.tsx or app/forge/page.tsx being written.
**What to avoid:** No secrets.
**Priority:** Medium

---

### 08-m2-pipeline-smoke.png
**BOB_LOG:** Entry 008 — M2 Dry-Run Pipeline Smoke
**What to show:** Browser — Forge page showing the MeetingOps fixture pipeline with "⚠️ Dry Run — No LLM. Not real AI." warning banner visible.
**What to avoid:** No keys. Dry-run label must be clearly visible to prove honesty.
**Suggested:** Browser at `http://localhost:3000/forge` in Blueprint Ready step with dry-run banner.
**Priority:** Medium

---

### 09-m25-source-integration.png
**BOB_LOG:** Entry 009 — M2.5 Source Integration
**Bob Mode:** Agent mode
**What to show:** Bob Agent mode — scoper.prompt.md being updated, or the public template open in editor showing the "Discipline Quality Rules" section.
**What to avoid:** No private source content visible (`/private/` must not be open).
**Priority:** Medium

---

### 10-m30-provider-spike.png
**BOB_LOG:** Entry 010 — M3.0 Provider Spike
**What to show:** Browser or terminal — real Poe smoke result: `{ ok: true, provider: "poe", model: "Claude-Opus-4.8", excerpt: "..." }`. Proves real LLM integration.
**What to avoid:** No API key value, no auth header, no request details. Only response JSON.
**Suggested:** Browser at `http://localhost:3000/api/smoke/poe` showing the JSON.
**Priority:** ⭐ High

---

### 11-not-referenced
**Status:** Not referenced in any BOB_LOG entry — skip.

---

### 12-m3-test-bench-poe.png
**BOB_LOG:** Entry 011 — M3 Test Bench
**What to show:** Browser — Test Bench at `/test-bench` with a real Poe response visible. Metadata footer must be visible: `poe · Claude-Opus-4.8 · [timestamp] · v0.1 · real_llm`.
**What to avoid:** No API key, no .env.local, no private prompt content. Blur terminal if visible.
**Suggested:** Full-page screenshot of Test Bench with one real Poe exchange showing the metadata footer.
**Priority:** ⭐ High

---

### 13-m3-export-page.png
**BOB_LOG:** Entry 011 — M3 Export
**What to show:** Browser — Export page at `/export` with blueprint visible and Download as Markdown / Download as JSON buttons visible.
**What to avoid:** No API keys in the exported content visible on screen.
**Priority:** High

---

### 14-m35-pipeline-template.png
**BOB_LOG:** Entry 012 — M3.5 PIPEFORGE Template
**What to show:** Browser — Blueprint Ready step at `/forge` with a PIPEFORGE-structured system prompt visible (box header, M1–M7 stages) and Compile Diagnostics panel expanded showing template=compiler-pipeline.prompt.md and requested_dialect=pipeline_instruction.
**What to avoid:** No API key, no private content.
**Priority:** ⭐ High — visually proves the PIPEFORGE output

---

### 15-m35-persona-template.png
**BOB_LOG:** Entry 012 — M3.5 Lumina Template
**What to show:** Browser — Blueprint Ready with a Lumina-style system prompt visible (🌟 frame, context tags, persona dossier) and Compile Diagnostics showing requested_dialect=symbolic_persona, effective_dialect=symbolic_persona.
**What to avoid:** No API key, no private content.
**How to get:** Use dialect override — any non-workflow concept, override to Symbolic Persona, compile.
**Priority:** High — proves the dialect override works

---

### 16-m4-readme-complete.png
**BOB_LOG:** Entry 013 — M4 Documentation
**Bob Mode:** Agent mode
**What to show:** Bob Agent mode — README.md being written/updated, or the completed README.md open showing the full AI Approach section and Judging Criteria table.
**What to avoid:** No secrets, no private content.
**Suggested:** Bob Agent mode session with README.md edit visible, or VS Code showing the completed README.
**Priority:** ⭐ High — proves M4 Bob usage

---

### 17-m4-final-build.png
**BOB_LOG:** Entry 014 — Final Build
**What to show:** Terminal — `npm run build` output showing `✓ Compiled successfully`, all 14 routes listed, zero errors.
**What to avoid:** No API keys or env vars visible in terminal. Close any other terminal tabs with secrets.
**Suggested:** Full terminal screenshot after running `npm run build` from project root.
**Priority:** High — proves clean build for judges

---

## Safety Checklist Before Taking Any Screenshot

- [ ] No API key values visible (not in terminal, not in browser URL, not in network tab)
- [ ] No `.env.local` file open in editor
- [ ] No `/private/` directory content visible
- [ ] No personal account pages (IBM Cloud, Poe, GitHub settings) visible
- [ ] No personal eligibility details (school name, student ID, legal name) visible
- [ ] Bob UI shows real mode labels (Plan / Agent) — not renamed or fabricated
- [ ] Dry-run shots clearly show the "No LLM / Not real AI" label — never hide it
