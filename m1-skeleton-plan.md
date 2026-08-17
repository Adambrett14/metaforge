# MetaForge — M1_SKELETON Execution Plan

> **Confirmed build decisions (2026-08-08):**
> - Init in workspace root — no nested `metaforge/` subfolder. Package name: `metaforge`.
> - watsonx provisioning is in parallel. Do NOT block M1 skeleton on credentials.
>   Smoke route is scaffolded and env vars are documented. BOB_LOG entry for watsonx
>   hello-world is marked **OPEN** until real credentials are added and the call succeeds.

## Top-Level Overview

**Goal:** Stand up the project shell for MetaForge: AI Co-Worker Blueprint Studio so that every
subsequent milestone (M2–M4) has a stable, clean foundation to build on.

**Scope (M1 only):**
- Next.js + TypeScript app initialized and running locally.
- Full folder structure matching the CHP §3 file tree.
- Environment contract documented in `.env.template`; secrets protected.
- Public/private IP boundary enforced by `.gitignore`.
- Taxonomy source normalized and index build script in place.
- Provider interface defined (Poe, watsonx, dry-run) — no real LLM logic yet, just the shape.
- Two smoke-check API routes (one per real provider) that return pass/fail — no full Scoper/Compiler logic.
- BOB_LOG.md created with first milestone entry.
- Landing page with stub navigation to Intake / Forge / Test Bench / Export.

**Out of scope for M1:** Scoper logic, Compiler logic, Dialect recommendation, Test Bench chat, Export, any real UI beyond the nav shell.

**Authority:** CHP v1.3 §5 M1_SKELETON + all cross-referenced sections.

---

## Sub-Task 1 — Initialize Next.js + TypeScript App

**Intent:** Bootstrap the app with `create-next-app` using TypeScript directly in the
workspace root (no extra nested folder). Package/project identity is `metaforge`.

**Confirmed decisions:**
- Init in current workspace root — do NOT create an extra `metaforge/` subfolder.
- Package name: `metaforge` (in `package.json`).
- watsonx credentials are NOT required to complete M1. Smoke route is scaffolded; the
  hello-world attempt is marked OPEN in BOB_LOG.md until credentials arrive.

**Expected Outcomes:**
- `package.json` (name: "metaforge"), `tsconfig.json`, `next.config.*` exist at repo root.
- `npm run dev` starts without errors.
- Default Next.js page loads in browser.

**Todo List:**
1. From the workspace root, run:
   `npx create-next-app@latest . --typescript --eslint --tailwind --app --src-dir=no --import-alias "@/*"`
   (the `.` installs into the current directory; accept Tailwind; use App Router).
2. Confirm `npm run dev` succeeds and default page renders.
3. Delete placeholder content from `app/page.tsx` (keep the file; clear JSX body for Sub-Task 8).

**Relevant Context:**
- CHP §2 VERSIONS: Node.js active LTS, Next.js current stable, npm unless Bob prefers pnpm.
- CHP §2 REJECTED ALTERNATIVE: Python/FastAPI — do not create a second service.

**Status:** [ ] pending

---

## Sub-Task 2 — Scaffold Folder Structure

**Intent:** Create every directory and placeholder file specified in CHP §3 FILE TREE so that
later sub-tasks have stable import paths and Bob can navigate the project predictably.

**Expected Outcomes:**
- All directories listed below exist in the repo.
- Each leaf directory contains at minimum a `.gitkeep` or a stub `index.ts` so git tracks it.
- No application logic is written yet — stubs only.

**Todo List:**

Create the following directories (relative to project root):

```
app/intake/
app/forge/
app/test-bench/
app/export/
app/api/llm/
app/api/smoke/poe/
app/api/smoke/watsonx/
components/layout/
components/intake/
components/taxonomy/
components/scoping/
components/compiler/
components/test-bench/
components/export/
components/status/
lib/domain/
lib/providers/
lib/prompts/templates/
lib/schemas/
lib/utils/
data/taxonomy/
scripts/
docs/bob/screenshots/
docs/submission/
docs/reference-public/
private/prompts/source/
private/reference/
```

Stub files to create (empty exports or `// TODO` comments):
- `lib/domain/intake.ts`
- `lib/domain/taxonomy.ts`
- `lib/domain/scoping.ts`
- `lib/domain/dialect.ts`
- `lib/domain/compiler.ts`
- `lib/domain/testbench.ts`
- `lib/domain/export.ts`
- `lib/providers/types.ts`
- `lib/providers/poe.ts`
- `lib/providers/watsonx.ts`
- `lib/providers/dry-run.ts`
- `lib/providers/registry.ts`
- `lib/schemas/intake.schema.ts`
- `lib/schemas/scoping.schema.ts`
- `lib/schemas/compiledPrompt.schema.ts`
- `lib/schemas/transcript.schema.ts`
- `lib/utils/env.ts`
- `lib/utils/errors.ts`
- `lib/utils/tokens.ts`
- `lib/utils/metadata.ts`

Template placeholder files (empty markdown):
- `lib/prompts/templates/scoper.prompt.md`
- `lib/prompts/templates/compiler-persona.prompt.md`
- `lib/prompts/templates/compiler-pipeline.prompt.md`
- `lib/prompts/templates/meetingops-demo-intake.md`

Taxonomy placeholder files:
- `data/taxonomy/disciplines.source.json` (empty array `[]` as placeholder)
- `data/taxonomy/taxonomy.index.json` (empty array `[]` as placeholder)
- `data/taxonomy/taxonomy.sample.json` (empty array `[]` as placeholder)

Script stubs:
- `scripts/build-taxonomy-index.ts`
- `scripts/smoke-watsonx.ts`
- `scripts/smoke-poe.ts`

**Relevant Context:**
- CHP §3 FILE TREE is the canonical reference.
- `/private/` must exist locally but must never be committed (handled in Sub-Task 3).

**Status:** [ ] pending

---

## Sub-Task 3 — .gitignore and Environment Contract

**Intent:** Lock down the public/private IP boundary and secrets boundary before the first
commit, so it is structurally impossible to accidentally push sensitive files.

**Expected Outcomes:**
- `.gitignore` blocks `.env.local`, `/private/`, and local screenshot files containing secrets.
- `.env.template` documents every variable the app needs with no real values.
- `.env.local` is never committed.

**Todo List:**

1. Create/update `.gitignore` with at minimum:
   ```
   .env.local
   /private/
   *.env.local
   # local screenshots before sanitization
   /docs/bob/screenshots/raw/
   ```
   Plus standard Next.js ignores: `.next/`, `node_modules/`, `out/`, `build/`.

2. Create `.env.template` with exactly these variables and no values:
   ```
   # Provider selection
   DEFAULT_PROVIDER=

   # Poe (development / fallback)
   POE_API_KEY=
   POE_BASE_URL=
   POE_MODEL_SCOPER=
   POE_MODEL_COMPILER=
   POE_MODEL_TESTBENCH=

   # watsonx / Granite (preferred IBM demo path)
   WATSONX_API_KEY=
   WATSONX_PROJECT_ID=
   WATSONX_URL=
   WATSONX_AUTH_URL=
   WATSONX_MODEL_ID=

   # App config (public, safe to commit)
   NEXT_PUBLIC_APP_NAME=MetaForge
   NEXT_PUBLIC_DEMO_MODE=true
   ```

3. Verify `.env.local` is NOT tracked by git (`git status` should not show it).

**Relevant Context:**
- CHP §8 ENV_VAR_TEMPLATE is the canonical variable list.
- CHP §8 SECURITY: secrets never client-side, never in repo.
- CHP §3 GITIGNORE REQUIREMENT.

**Status:** [ ] pending

---

## Sub-Task 4 — Source Asset and IP Inventory

**Intent:** Create the private prompt source directory and placeholder files so that M2 Task 3
(Scoper adaptation) is unblocked. Record what exists, what needs the user to supply, and
what needs reconstruction approval.

**Expected Outcomes:**
- `/private/prompts/source/` exists with placeholder `.md` files for each required source asset.
- Each placeholder is clearly labeled with its status: `SUPPLIED`, `NEEDS USER INPUT`, or
  `RECONSTRUCTED FROM SOURCE NOTES — USER APPROVAL REQUIRED`.
- A short `private/README-private.md` explains the folder is local-only and gitignored.
- Public runtime template stubs exist in `lib/prompts/templates/` (already created in Sub-Task 2).

**Todo List:**

1. Create `private/README-private.md` with content:
   ```
   # Private Prompt Sources
   This folder is gitignored and NEVER committed to the public repo.
   It holds raw user IP: source prompt files used to adapt public runtime templates.
   See CHP §3 SOURCE ASSET & IP INVENTORY for full policy.
   ```

2. Create placeholder files (user fills in content):
   - `private/prompts/source/station1-scoper-source.md`
     → Header: `<!-- STATUS: NEEDS USER INPUT — paste or reconstruct Station 1 Scoper source here. Blocks M2 Task 3. -->`
   - `private/prompts/source/lumina-symbolic-compiler.md`
     → Header: `<!-- STATUS: NEEDS USER INPUT — paste Lumina symbolic/personality compiler source here. -->`
   - `private/prompts/source/lumina-legend-kb.md`
     → Header: `<!-- STATUS: NEEDS USER INPUT — paste Lumina legend KB source here. -->`
   - `private/prompts/source/pipeforge-pipeline-compiler.md`
     → Header: `<!-- STATUS: NEEDS USER INPUT — paste PIPEFORGE instruction/pipeline compiler source here. -->`

3. Create optional private reference placeholders:
   - `private/reference/psycheforge-example.md`
   - `private/reference/anima-forge-example.md`
   - `private/reference/veritas-prose-example.md`
   Each with header: `<!-- PRIVATE REFERENCE ONLY — never contest-facing. -->`

**Relevant Context:**
- CHP §3 PRIVATE LOCAL BUILD INPUTS and IP RULE.
- CHP §5 M1 Task 0c.
- CHP §6 EDGE CASES: "Station 1 source missing" blocks M2 Task 3.
- CHP A27, A28, A30.

**Human action required:** User must paste actual source prompt content into these files before M2 Task 3 begins.

**Status:** [ ] pending

---

## Sub-Task 5 — Taxonomy Normalization and Index Build Script

**Intent:** Accept the user's ~74KB taxonomy source, normalize it to a stable schema,
and produce a lightweight index that Scoper calls will use. Never inject the full taxonomy
per LLM call.

**Expected Outcomes:**
- `data/taxonomy/disciplines.source.json` contains real (or sample) taxonomy data in normalized schema.
- `scripts/build-taxonomy-index.ts` reads the source and writes `data/taxonomy/taxonomy.index.json`.
- Running `npx ts-node scripts/build-taxonomy-index.ts` (or `tsx`) produces a valid index file.
- Each index entry has: `id`, `name`, `parent_category`, `short_summary`, `tags[]`.
- `data/taxonomy/taxonomy.sample.json` contains a small public-safe subset (≥10 entries) for tests.

**Todo List:**

1. Define the normalized `TaxonomyIndexEntry` type in `lib/domain/taxonomy.ts`:
   ```
   id, name, parent_category, short_summary, tags[], aliases[]
   ```
   And `TaxonomyEntry` with full fields:
   ```
   id, name, parent_category, summary, subdisciplines[], concepts[], use_cases[], related_disciplines[]
   ```

2. Write `scripts/build-taxonomy-index.ts` to:
   - Read `data/taxonomy/disciplines.source.json`.
   - Validate each entry has `id`, `name`, `parent_category`.
   - Extract index fields only.
   - Write `data/taxonomy/taxonomy.index.json`.
   - Log count, any entries with missing summaries (allowed but flagged).
   - Log any duplicate IDs (error).

3. Create `data/taxonomy/taxonomy.sample.json` with 10–15 hand-crafted entries covering disciplines relevant to MeetingOps Copilot (project management, organizational communication, decision science, meeting facilitation, operations/productivity).

4. Confirm script runs and index output is valid JSON.

**Relevant Context:**
- CHP §3 DATA MODELS: TaxonomyIndexEntry and TaxonomyEntry schemas.
- CHP §8 TAXONOMY RULES: never inject full 74KB.
- CHP A10, A11, A12: two-stage loading is mandatory.
- CHP §6 INPUTS: taxonomy validation rules.
- User supplies the real taxonomy source; if not yet available, the sample file unblocks M1.

**Human action required:** User should provide or confirm the real taxonomy source JSON. If unavailable at M1, sample file is sufficient to unblock M1 checkpoint.

**Status:** [ ] pending

---

## Sub-Task 6 — Provider Interface and Dry-Run Client

**Intent:** Define the normalized provider contract that all LLM providers must conform to,
and implement the dry-run provider. This is the only provider with real logic in M1; Poe and
watsonx get their structure but credential-dependent logic is smoke-test-only.

**Expected Outcomes:**
- `lib/providers/types.ts` exports `ProviderRequest`, `ProviderResponse`, `ProviderMetadata`, `ProviderError` types.
- `lib/providers/dry-run.ts` returns a clearly labeled fake response with metadata.
- `lib/providers/poe.ts` and `lib/providers/watsonx.ts` export the same interface shape (bodies are placeholder/TODO for M2).
- `lib/providers/registry.ts` exports a function that returns the correct provider based on `DEFAULT_PROVIDER` env var.
- `lib/utils/env.ts` validates required env vars server-side and returns typed config.
- `lib/utils/errors.ts` exports `ProviderError` normalizer.

**Todo List:**

1. In `lib/providers/types.ts` define:
   - `ProviderRequest`: `{ system?: string; messages: { role: string; content: string }[]; model: string; provider: ProviderName }`
   - `ProviderResponse`: `{ text: string; metadata: ProviderMetadata }`
   - `ProviderMetadata`: `{ provider: ProviderName; model: string; base_url_label?: string; timestamp: string; success: boolean; error_code?: string }`
   - `ProviderName`: `'poe' | 'watsonx' | 'dry_run' | 'other'`
   - `ProviderError` type with fields from CHP §6 ERROR CONTRACTS.

2. In `lib/providers/dry-run.ts`:
   - Implement `call(req: ProviderRequest): Promise<ProviderResponse>`.
   - Always return: `text = "[DRY RUN — No LLM called. This is UI testing output only.]"`.
   - `metadata.provider = 'dry_run'`, `success = true`.
   - Never simulate real AI output.

3. In `lib/providers/poe.ts`:
   - Export the same `call` signature.
   - Body: `throw new Error('Poe provider not yet implemented — M2')`.
   - Export `isConfigured(): boolean` that checks `POE_API_KEY` exists.

4. In `lib/providers/watsonx.ts`:
   - Same pattern as Poe.
   - Export `isConfigured(): boolean` checking `WATSONX_API_KEY + WATSONX_PROJECT_ID + WATSONX_URL + WATSONX_MODEL_ID`.

5. In `lib/providers/registry.ts`:
   - Export `getProvider(name: ProviderName)` returning the matching client.
   - Export `listConfiguredProviders()` returning which providers have env vars set.

6. In `lib/utils/env.ts`:
   - Validate and return typed server-side env config.
   - Throw clear error if required vars for a chosen provider are missing.
   - Never expose values to client.

**Relevant Context:**
- CHP §3 DOMAIN MODULES §6 Provider.
- CHP §8 PROVIDER RULES and SECURITY.
- CHP §6 EDGE CASES: missing creds disable provider, show setup message.
- CHP §2 RUNTIME PROVIDERS: dry-run "clearly labeled" rule.

**Status:** [ ] pending

---

## Sub-Task 7 — Smoke-Check API Routes

**Intent:** Create two thin API routes — one for Poe, one for watsonx — that attempt a
minimal hello-world call and return pass/fail + metadata. These are checkpoint validation
tools, not production routes.

**Expected Outcomes:**
- `GET /api/smoke/poe` returns `{ ok: true, provider: 'poe', model, response_excerpt }` if credentials work, or `{ ok: false, error: 'safe message' }` if not.
- `GET /api/smoke/watsonx` returns same shape for watsonx.
- Neither route leaks API keys, full error objects, or request details in the response.
- `app/api/llm/route.ts` is a stub POST handler for the eventual real LLM proxy (body: 501 Not Implemented for M1).

**Todo List:**

1. Create `app/api/smoke/poe/route.ts`:
   - Check `isConfigured()` from `lib/providers/poe.ts`; if false, return `{ ok: false, reason: 'POE_API_KEY not configured' }`.
   - If configured, attempt a minimal Poe API call (single user message: `"Say hello from MetaForge smoke test"`).
   - Return `{ ok: true, provider: 'poe', model: <model>, excerpt: <first 100 chars> }` or safe error object.
   - Use `[VERIFY]` comment noting Poe endpoint/request shape must be verified against current Poe docs before this works.

2. Create `app/api/smoke/watsonx/route.ts`:
   - Same pattern for watsonx.
   - Use `[VERIFY]` comment noting watsonx endpoint, auth URL, and request shape must be verified.

3. Create `app/api/llm/route.ts`:
   - Export a POST handler that returns `{ status: 501, body: 'LLM proxy not implemented — M2' }`.

4. All routes: server-only, no secrets in response body, errors normalized.

**Relevant Context:**
- CHP §5 M1 Tasks 7 and 8: smoke attempts are required M1 checkpoints.
- CHP §3 FILE TREE: `app/api/smoke/poe/route.ts`, `app/api/smoke/watsonx/route.ts`.
- CHP §8 PROVIDER RULES: never assume OpenAI-compatible shape for watsonx.
- CHP §6 EDGE CASES: both creds missing → disable and show message.

**Status:** [ ] pending

---

## Sub-Task 8 — Landing Page and Nav Shell

**Intent:** Give the app a navigable skeleton UI — landing page plus four stub pages — so
that the M1 checkpoint demo shows something running and all major page routes exist.

**Expected Outcomes:**
- Landing page (`app/page.tsx`) has product name, one-line description, and nav links.
- Stub pages exist for `/intake`, `/forge`, `/test-bench`, `/export` with "Coming in M2/M3" placeholder content.
- Navigation is visible and functional.
- Provider status strip shows which providers are configured (calls `listConfiguredProviders()`).
- Dry-run is always labeled clearly if displayed.

**Todo List:**

1. Create `components/layout/Nav.tsx`: links to Intake / Forge / Test Bench / Export.
2. Update `app/page.tsx`:
   - Product name: **MetaForge: AI Co-Worker Blueprint Studio**.
   - Tagline: "Turn a rough AI-worker idea into a scoped, auditable, exportable system prompt."
   - Links to all four main pages.
   - Provider status strip showing configured/unconfigured providers.
3. Create stub page files:
   - `app/intake/page.tsx` → "Intake — Coming in M2"
   - `app/forge/page.tsx` → "Forge — Coming in M2"
   - `app/test-bench/page.tsx` → "Test Bench — Coming in M3"
   - `app/export/page.tsx` → "Export — Coming in M3"
4. Confirm `npm run dev` loads all four routes without errors.

**Relevant Context:**
- CHP §5 M1 Task 10: Landing page + nav shell.
- CHP §3 FILE TREE: app directory structure.
- CHP §4 MUST §3 Demo Mode: "Load MeetingOps Copilot Demo" button is M2; nav shell is M1.

**Status:** [ ] pending

---

## Sub-Task 9 — BOB_LOG.md and docs/bob Setup

**Intent:** Create the evidence log that documents Bob's role in the build. This is
compliance-critical for the challenge. The first entry covers this M1 planning session.

**Expected Outcomes:**
- `docs/bob/BOB_LOG.md` exists with at least one real entry.
- `docs/bob/screenshots/` directory exists (can be empty in M1).
- Log format matches CHP §5 M4 Task 2 entry schema.
- No secrets, private prompt IP, or personal eligibility details in the log.

**Todo List:**

1. Create `docs/bob/BOB_LOG.md` using the template in the plan (see BOB_LOG.md entry template section below).
2. Create `docs/bob/screenshots/.gitkeep` to track the directory.
3. Create `docs/submission/demo-script.md` (stub — "To be completed in M4").
4. Create `docs/submission/README-draft.md` (stub — "To be completed in M4").
5. Create `docs/submission/checklist.md` (stub — "To be completed in M4").
6. Create `docs/reference-public/meetingops-example.md` (stub — "MeetingOps public demo reference. To be completed in M3.").

**Relevant Context:**
- CHP §5 M1 Task 9 and M4 Task 2.
- CHP A20, A21, A24, A26.
- CHP §8 DOCUMENTATION RULES: real Bob mode names only; no staged evidence.

**Status:** [ ] pending

---

## Sub-Task 10 — README Stub

**Intent:** Create a public-facing README that establishes the project identity and
documents setup steps for M1. Full content is M4; this stub is sufficient for the
checkpoint and makes the repo immediately legible.

**Expected Outcomes:**
- `README.md` at repo root.
- Includes: project name, one-sentence description, challenge track, setup instructions, env var reference, M1 status note.
- Includes placeholder sections for all CHP §8 DOCUMENTATION RULES items (to be filled in M4).
- No secrets, personal eligibility details, or raw prompt IP.

**Todo List:**

1. Write `README.md` with:
   - H1: MetaForge: AI Co-Worker Blueprint Studio
   - H2 sections (stubs where needed): Problem, Solution, Architecture, IBM Bob Usage, Setup, Environment Variables, Demo, Known Limitations, Judging Criteria Alignment.
   - Include CHP §8 verbatim provider warning under Known Limitations.
   - Setup section: `npm install`, copy `.env.template` to `.env.local`, fill credentials, `npm run dev`.
   - Status badge: M1 In Progress.

**Relevant Context:**
- CHP §8 DOCUMENTATION RULES and README WARNING.
- CHP §5 M4 Task 1 (full README is M4 — M1 stub only).

**Status:** [ ] pending

---

## Implementation Order

The sub-tasks must be executed in this sequence (each depends on or is safest after the previous):

```
1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10
```

Sub-Tasks 9 and 10 can be done in either order after Sub-Task 8.

---

## Human Actions Required (Not Bob)

These steps require direct human action — Bob cannot do them:

| # | Action | Blocks |
|---|--------|--------|
| H1 | Provision IBM Cloud account + watsonx.ai Runtime instance. Obtain API key, project ID, URL, model ID. | Sub-Task 7 smoke test (watsonx route returns unconfigured until H1 is done). |
| H2 | Copy `.env.template` → `.env.local` and fill in real credentials once provisioned. | All real provider calls. |
| H3 | Paste actual source prompt content into `/private/prompts/source/` files. | M2 Task 3 (Scoper adaptation). |
| H4 | Provide real taxonomy JSON (or confirm sample is sufficient for M1). | Sub-Task 5 real index. |
| H5 | Verify Poe API endpoint, request format, model names against current Poe docs before smoke route can work. | Sub-Task 7 Poe route. |
| H6 | Take and sanitize Bob screenshots (no keys, no private IP, no personal info) and add to `/docs/bob/screenshots/`. | M4 evidence. |

---

## Minimum .env.template Variables

```
# Provider selection
DEFAULT_PROVIDER=

# Poe (development / fallback) [VERIFY endpoint, models, ToS]
POE_API_KEY=
POE_BASE_URL=
POE_MODEL_SCOPER=
POE_MODEL_COMPILER=
POE_MODEL_TESTBENCH=

# watsonx / Granite (preferred IBM demo path) [VERIFY region, model IDs, quotas]
WATSONX_API_KEY=
WATSONX_PROJECT_ID=
WATSONX_URL=
WATSONX_AUTH_URL=
WATSONX_MODEL_ID=

# App config (safe to commit)
NEXT_PUBLIC_APP_NAME=MetaForge
NEXT_PUBLIC_DEMO_MODE=true
```

---

## .gitignore Entries Required

Add to `.gitignore` (in addition to standard Next.js entries):

```
# Secrets
.env.local
*.env.local

# Private prompt IP and personal details
/private/

# Raw/unsanitized screenshots
/docs/bob/screenshots/raw/

# Standard Next.js
.next/
node_modules/
out/
build/
```

---

## BOB_LOG.md First Entry Template

```markdown
# BOB_LOG.md — MetaForge: AI Co-Worker Blueprint Studio

AI Builders Challenge with IBM Bob — Wildcard: Build Intelligent Systems for the Future of Work.
IBM Bob activated: 2026-08-08.
[VERIFY Bobcoin quota in account before relying on estimates.]

---

## Entry 001 — M1 Architecture Planning

**Date:** 2026-08-08
**Bob Mode:** Plan
**Goal:** Produce the M1_SKELETON execution plan from the Coder Handoff Packet (CHP v1.3).
**Input Given to Bob:** Full CHP v1.3 document; instruction to output M1 plan only, no code.
**Bob Output / Action:** Generated m1-skeleton-plan.md covering file structure, task order,
human vs. Bob responsibilities, env template, .gitignore, BOB_LOG template, DoD, and
warning list for what NOT to build in M1.
**Human Decision:** [User: review plan, approve or revise before switching to Agent mode.]
**Files Affected:** m1-skeleton-plan.md (created)
**Verification:** Plan reviewed and approved by user before Agent mode execution begins.
**Screenshot Ref:** 01-plan-architecture.png [to be added]
**Bobcoin Note:** [VERIFY usage in account after this session.]
```

---

## M1 Definition of Done

M1 is complete when ALL of the following are true:

- [ ] `npm run dev` starts and loads landing page without errors.
- [ ] All CHP §3 file tree directories exist in repo.
- [ ] `.env.template` contains all 13 required variables with no real values committed.
- [ ] `.env.local` is gitignored and not tracked.
- [ ] `/private/` is gitignored and not tracked.
- [ ] Taxonomy sample file exists with ≥10 entries; build script runs and produces `taxonomy.index.json`.
- [ ] `/private/prompts/source/` placeholder files exist locally (not committed).
- [ ] Provider interface types defined in `lib/providers/types.ts`.
- [ ] Dry-run provider implemented and clearly labeled.
- [ ] `GET /api/smoke/poe` route exists and returns a safe response (pass or fail with safe error).
- [ ] `GET /api/smoke/watsonx` route exists and returns a safe response (pass or fail with safe error).
- [ ] Poe smoke attempt result logged in BOB_LOG.md (pass or fail — both are acceptable).
- [ ] watsonx hello-world attempt result logged in BOB_LOG.md (pass or fail — both are acceptable).
- [ ] `docs/bob/BOB_LOG.md` exists with at least Entry 001.
- [ ] Landing page and four stub route pages render without errors.
- [ ] `README.md` stub exists.
- [ ] No secrets in any committed file.
- [ ] No `/private/` content in any committed file.
- [ ] `git status` shows `.env.local` as untracked or absent.

**Date target:** Aug 12 (per CHP §0 CALENDAR).

---

## What NOT to Build Yet (M1 Warning List)

Do NOT implement any of the following during M1. They belong to M2, M3, or M4:

1. **Scoper prompt logic** — adapting Station 1 source into a real LLM call is M2 Task 3/4.
2. **Compiler logic** — Lumina / PIPEFORGE template adaptation is M2 Task 6/7.
3. **Dialect recommendation engine** — M2 Task 5.
4. **IntakeSpec validation form** — M2 Task 1.
5. **MeetingOps Copilot demo seed button** — M2 Task 2.
6. **Test Bench live chat** — M3 Task 7.
7. **Export page functionality** — M3 Task 6.
8. **Provider/model selector UI** — M3 Task 8.
9. **Local persistence (session/localStorage)** — M3 Task 11.
10. **Full Poe and watsonx provider implementations** — smoke routes only in M1; full clients in M2.
11. **README final content** — M4 Task 1.
12. **BOB_LOG.md full 8–15 entries** — accumulated across milestones; only Entry 001 required at M1.
13. **Demo video** — M4 Task 8.
14. **Any real LLM call beyond the smoke test routes** — smoke routes may return "not yet implemented" if credentials are absent; that is acceptable for M1 checkpoint.
15. **Vector DB, embeddings, or RAG** — not in v1 at all.
16. **Auth, payments, teams, cloud DB, marketplace** — not in v1 at all.
17. **VERITAS, ANIMA-FORGE, or detector-evasion content** — never public-facing.
