# MetaForge — M2_CORE Execution Plan

> **Authority:** CHP v1.3 §5 M2_CORE + confirmed build decisions from M1.
>
> **Provider status:** IBM Cloud / Red Hat AI Inference smoke attempted — OPEN (project ID
> error). Watsonx/RHAI provider proof remains OPEN/PENDING. M2 is built to run on
> dry-run for all UI and pipeline testing. Real provider proof is an additive step
> once credentials resolve — it does not block M2 completion.
>
> **Prompt template policy:** All prompt templates in M2 are written from scratch using
> CHP intent, required data models, MeetingOps seed, and public-safe future-of-work
> framing. No raw private prompt IP is used or committed.
> Templates are labeled: `PUBLIC-SAFE RECONSTRUCTION — USER APPROVAL REQUIRED`.
> Do NOT read from or depend on `/private/prompts/source/` — those files are
> placeholders. Templates are self-sufficient for the M2 prototype.
>
> **State management:** sessionStorage is the M2 state bus. IntakeSpec, ScopingBrief,
> DialectChoice, and CompiledPromptPackage are all written to and read from
> sessionStorage. No URL state, no context provider. Can be replaced in M3+.
>
> **Dry-run fixture path:** Dry-run supports a clearly labeled successful fixture path
> so the full UI pipeline is testable without a real provider. The `/api/forge/scope`
> and `/api/forge/compile` routes detect `provider === 'dry_run'` and return
> hard-coded `FIXTURE_SCOPING_BRIEF` and `FIXTURE_COMPILED_PROMPT_PACKAGE` for
> MeetingOps. Dry-run output is ALWAYS labeled "⚠️ Dry Run — No LLM. Not real AI."
> and is never described as real AI output. The error-path (parser failure) is also
> preserved for non-MeetingOps dry-run calls.

---

## Top-Level Overview

**Goal:** Build the first complete MetaForge pipeline:

```
MeetingOps seed → IntakeSpec → Scoper LLM call → ScopingBrief
→ Discipline display → Dialect recommendation → Compiler LLM call
→ CompiledPromptPackage → Prompt viewer → Markdown export
```

**Scope (M2 only):**
- IntakeSpec validation and MeetingOps seed button (Intake page).
- Taxonomy loader functions (`loadTaxonomyIndex`, `getTaxonomyEntries`).
- Scoper prompt template (public-safe, written from CHP + MeetingOps framing).
- `/api/forge/scope` route — calls Scoper, parses ScopingBrief.
- Dialect recommendation logic (deterministic heuristic, no LLM needed).
- Compiler prompt templates — pipeline and persona dialects (public-safe).
- `/api/forge/compile` route — calls Compiler, parses CompiledPromptPackage.
- `/api/llm` proxy — generalized provider call route (replaces 501 stub).
- Forge page stepper: Scope → Discipline review → Dialect → Compile.
- Compiled prompt viewer (title, system prompt, notes, assumptions).
- Markdown/text export from the compiled prompt.
- Zod validation schemas for IntakeSpec and API response parsing.
- BOB_LOG entries 005–008.

**Out of scope for M2:**
- Test Bench live chat (M3).
- Provider/model selector UI (M3).
- Full Export page with JSON bundle (M3).
- Auth, cloud DB, deployment, payments, teams, marketplace (never in v1).
- Any VERITAS, detector-evasion, or AI-humanizer content.
- Raw private prompt IP.
- Anything depending on `/private/prompts/source/` (placeholders only).
- URL-based state, React context, or persistent storage beyond sessionStorage.

---

## Data Flow (M2 end-to-end)

```
[Intake page]  ← sessionStorage: write IntakeSpec on submit
  User fills form OR clicks "Load MeetingOps Demo"
  → IntakeSpec validated (Zod)
  → sessionStorage.setItem('metaforge_intake', JSON.stringify(intake))
  → POST /api/forge/scope

[/api/forge/scope]
  if provider === 'dry_run' AND project_name === 'MeetingOps Copilot':
    → return FIXTURE_SCOPING_BRIEF (clearly labeled dry_run)
  else if provider === 'dry_run':
    → return { dry_run_error: true, raw_excerpt: '⚠️ DRY RUN...' }
  else:
    → loadTaxonomyIndex()
    → build Scoper prompt (template + index + IntakeSpec)
    → ProviderClient.call()
    → parseScopingBrief(raw LLM text)
  → return ScopingBrief

[Intake page] ← sessionStorage: write brief on success, navigate to /forge
  → sessionStorage.setItem('metaforge_brief', JSON.stringify(brief))
  → router.push('/forge')

[Forge stepper — Step 1: Scope Review]  ← reads brief from sessionStorage
  Show: one_job, disciplines (name + reason + priority), stakes_tier,
        assumptions, open_questions, recommended_dialect
  → "Continue" → Step 2

[Forge stepper — Step 2: Dialect]
  Show recommendation + reason
  Allow override (symbolic_persona | pipeline_instruction)
  → record DialectChoice
  → sessionStorage.setItem('metaforge_dialect', JSON.stringify(dialectChoice))
  → "Compile" → Step 3

[Forge stepper — Step 3: Compile]
  POST /api/forge/compile  (brief + dialectChoice from state)
  if provider === 'dry_run' AND brief is FIXTURE_SCOPING_BRIEF:
    → return FIXTURE_COMPILED_PROMPT_PACKAGE (clearly labeled dry_run)
  else if provider === 'dry_run':
    → return dry_run parser error
  else:
    → getTaxonomyEntries(selected_discipline IDs)
    → build Compiler prompt (template + full entries + brief + dialectChoice)
    → ProviderClient.call()
    → parseCompiledPromptPackage(raw)
  → sessionStorage.setItem('metaforge_compiled', JSON.stringify(compiled))
  → return CompiledPromptPackage

[Compiled prompt viewer]
  Show: title, system_prompt, design_notes, assumptions_log,
        safety_notes, test_scenarios, provider metadata
  DRY RUN banner if provider_used.provider === 'dry_run'

[Export]
  "Copy prompt" button (clipboard)
  "Download .md" button (client-side Blob download)
```

---

## Sub-Task 1 — Add Zod and UUID Dependencies

**Intent:** Install the two packages M2 depends on that are not yet in the project.
Zod handles runtime validation of both user input and LLM-parsed output.
UUID generates stable IDs for IntakeSpec, ScopingBrief, and CompiledPromptPackage.

**Expected Outcomes:**
- `zod` and `uuid` (+ `@types/uuid`) are in `package.json` dependencies.
- `npm run build` still passes.

**Todo List:**
1. Run `npm install zod uuid`.
2. Run `npm install --save-dev @types/uuid`.
3. Confirm `npm run build` passes.

**Relevant Context:**
- No other new dependencies are needed for M2.
- Do not add an LLM SDK — all provider calls go through `fetch` in the provider
  clients, keeping the dependency surface small.

**Status:** [ ] pending

---

## Sub-Task 2 — Taxonomy Loader Functions

**Intent:** Implement `loadTaxonomyIndex()` and `getTaxonomyEntries()` in
`lib/domain/taxonomy.ts`. These are the two missing functions every M2 domain
operation depends on.

**Expected Outcomes:**
- `loadTaxonomyIndex()` reads `data/taxonomy/taxonomy.index.json` at runtime
  (server-side only) and returns `TaxonomyIndexEntry[]`.
- `getTaxonomyEntries(ids)` reads `data/taxonomy/taxonomy.sample.json` (which
  doubles as the full source for v1), filters to the requested IDs, and returns
  `TaxonomyEntry[]`.
- Both functions throw a typed error if the file is missing or malformed.
- Neither function is callable from the client — they are server-only utilities.

**Todo List:**
1. In `lib/domain/taxonomy.ts`, implement `loadTaxonomyIndex()`:
   - Use `fs.readFileSync` with the path resolved relative to `process.cwd()`.
   - Parse JSON, validate it is an array, return `TaxonomyIndexEntry[]`.
   - Throw a clear error if the file is absent or empty.
2. Implement `getTaxonomyEntries(ids: string[]): TaxonomyEntry[]`:
   - Read `data/taxonomy/taxonomy.sample.json` (full-entry source for v1).
   - Filter to only the requested IDs.
   - Return the matching entries; log a warning for any ID not found.
3. Export both functions.

**Relevant Context:**
- `data/taxonomy/taxonomy.index.json` — 12 entries, built by `build-taxonomy-index.ts`.
- `data/taxonomy/taxonomy.sample.json` — 12 full entries, the v1 source of truth.
- CHP §8 TAXONOMY RULES: index for Scoper, selected full entries for Compiler.
- CHP A11, A12: two-stage loading is mandatory.

**Status:** [ ] pending

---

## Sub-Task 3 — IntakeSpec Validation Schema

**Intent:** Replace the empty `lib/schemas/intake.schema.ts` stub with a Zod schema
that validates the IntakeSpec form submission. This is the gate between the Intake
form and the Scoper call.

**Expected Outcomes:**
- `lib/schemas/intake.schema.ts` exports `IntakeSpecSchema` (Zod object).
- Required fields: `project_name`, `raw_concept`, `target_users`, `core_problem`,
  `desired_outcome`.
- Optional fields: all others from the `IntakeSpec` interface.
- `preferred_dialect` accepts `'auto' | 'symbolic_persona' | 'pipeline_instruction'`,
  defaults to `'auto'`.
- `constraints` and `non_negotiables` default to `[]`.
- `created_at` is auto-generated (not user-supplied).
- Export `type IntakeSpecInput = z.infer<typeof IntakeSpecSchema>`.
- The existing `IntakeSpec` interface in `lib/domain/intake.ts` is updated to
  derive from the Zod schema type so there is one source of truth.

**Todo List:**
1. Write `IntakeSpecSchema` in `lib/schemas/intake.schema.ts`.
2. Add `id` as a server-side generated field (not in schema — added after validation).
3. Update `lib/domain/intake.ts` to re-export the type from the schema.
4. Export a `MEETINGOPS_SEED` constant (typed as `IntakeSpecInput`) matching
   exactly the JSON content of `lib/prompts/templates/meetingops-demo-intake.md`.

**Relevant Context:**
- `lib/domain/intake.ts` — existing `IntakeSpec` interface.
- `lib/prompts/templates/meetingops-demo-intake.md` — seed JSON to encode as constant.
- CHP §6 INPUTS: required fields, validation rules, overlong-input warning.

**Status:** [ ] pending

---

## Sub-Task 4 — Scoper Prompt Template

**Intent:** Write a public-safe, functional Scoper prompt template at
`lib/prompts/templates/scoper.prompt.md`. Written from scratch using CHP intent,
ScopingBrief output schema, and MeetingOps framing. No private prompt IP.
Does NOT read from `/private/prompts/source/`.

**Expected Outcomes:**
- First line of file: `<!-- PUBLIC-SAFE RECONSTRUCTION — USER APPROVAL REQUIRED -->`
- Template instructs the LLM to produce a JSON-fenced ScopingBrief.
- Template includes `{{TAXONOMY_INDEX}}` and `{{INTAKE_SPEC}}` interpolation tokens.
- Output schema in the template exactly matches the `ScopingBrief` interface.
- Template is safe to commit to the public repo.

**Todo List:**

Write `lib/prompts/templates/scoper.prompt.md` with the following sections:

1. **Role:** You are a Scoping Agent for MetaForge. Your job is to analyze a
   workplace AI-worker concept and produce a structured scoping brief.

2. **Inputs:** Two blocks — `<taxonomy_index>` and `<intake_spec>`.

3. **Task:** Produce a JSON object (wrapped in a ```json fence) conforming exactly
   to this schema:
   ```
   {
     "one_job": string,           // one clear sentence: what this AI worker does
     "user_goal": string,         // what the end user wants to achieve
     "end_users": string,         // who uses this AI worker
     "core_workflow": string,     // the main sequence of steps this AI worker executes
     "stakes_tier": "tier0"|"tier1"|"tier2"|"tier3",
     "stakes_reason": string,
     "selected_disciplines": [
       {
         "taxonomy_id": string,   // must be an id from the taxonomy index
         "name": string,
         "reason": string,        // why this discipline is needed
         "contribution_to_bot": string,
         "priority": "core"|"supporting"|"optional"
       }
     ],
     "assumptions": [string],
     "open_questions": [string],
     "must_have_capabilities": [string],
     "should_have_capabilities": [string],
     "out_of_scope": [string],
     "recommended_dialect": "symbolic_persona"|"pipeline_instruction",
     "recommendation_reason": string
   }
   ```

4. **Stakes tier definitions** (inline in the prompt):
   - tier0: no consequential decisions, low risk
   - tier1: operational support, errors annoying but recoverable
   - tier2: decisions with real-team/process impact
   - tier3: legal, financial, safety, or medical consequences

5. **Dialect guidance** (inline):
   - `pipeline_instruction` for workflow/process/decision/coordination bots.
   - `symbolic_persona` for voice/personality/relationship-heavy bots.
   - When in doubt, default to `pipeline_instruction`.

6. **Rules:**
   - Only select disciplines present in the provided taxonomy index.
   - Do not invent discipline IDs.
   - Select 3–7 disciplines; label at least one `core`.
   - Return only the JSON object — no prose before or after the fence.

**Relevant Context:**
- CHP §3 DATA MODELS: ScopingBrief fields.
- CHP §4 MUST §3: Scoping Agent outputs.
- CHP §5 M2 Task 3: template must include taxonomy INDEX only.
- The template uses `{{TAXONOMY_INDEX}}` and `{{INTAKE_SPEC}}` as placeholders
  replaced by the caller in `lib/domain/scoping.ts`.

**Status:** [ ] pending

---

## Sub-Task 5 — Scoper Domain Logic and /api/forge/scope Route

**Intent:** Implement `scoperCall()` and `parseScopingBrief()` in
`lib/domain/scoping.ts`, and create the `/api/forge/scope` POST route that
orchestrates: load index → build prompt → call provider → parse → return brief.

**Expected Outcomes:**
- `scoperCall(intake, taxonomyIndex)` interpolates the template and calls
  `getDefaultProvider().call(...)`.
- `parseScopingBrief(rawText)` extracts the JSON fence, parses it, and validates
  the shape against `lib/schemas/scoping.schema.ts`.
- `POST /api/forge/scope` accepts `{ intake: IntakeSpecInput }`, runs the Scoper
  pipeline, and returns `{ brief: ScopingBrief }` or a normalized error.
- Parser failure returns the raw excerpt + a `repair_attempted: true` flag, never
  silently swallows the response.

**Todo List:**
1. In `lib/schemas/scoping.schema.ts`, write `ScopingBriefSchema` (Zod) matching
   the ScopingBrief interface exactly.
2. In `lib/domain/scoping.ts`, implement:
   - `buildScopePrompt(intake, taxonomyIndex)`: reads scoper template, interpolates
     `{{TAXONOMY_INDEX}}` with a compact JSON-serialized index, interpolates
     `{{INTAKE_SPEC}}` with the IntakeSpec fields.
   - `scoperCall(intake, provider)`: loads index, builds prompt, calls provider.
   - `parseScopingBrief(rawText)`: extracts first ```json...``` block, parses JSON,
     validates with `ScopingBriefSchema`, returns `ScopingBrief`.
3. Create `app/api/forge/scope/route.ts` (POST):
   - Validate request body with `IntakeSpecSchema`.
   - Call `scoperCall(intake, getDefaultProvider())`.
   - Return `{ brief }` on success.
   - Return `{ error: ProviderError | ParserError }` on failure — never raw error.
   - Add `id` (uuid) and `intake_id` to the brief before returning.

**Relevant Context:**
- `lib/providers/registry.ts` — `getDefaultProvider()`.
- `lib/utils/errors.ts` — `normalizeUnknownError()`.
- CHP §6 EDGE CASES: Scoper invalid shape → repair attempt → stricter parser retry
  → show raw excerpt + do not auto-advance.
- CHP §8 PROMPT RULES: Scoper demands structured output.

**Status:** [ ] pending

---

## Sub-Task 6 — Dialect Recommendation Logic

**Intent:** Implement `recommendDialect()` and `applyUserDialectOverride()` in
`lib/domain/dialect.ts`. This is a deterministic heuristic — no LLM call required.

**Expected Outcomes:**
- `recommendDialect(brief)` returns a `DialectChoice` with `source: 'auto_recommended'`.
- Default logic: `pipeline_instruction` unless strong persona/voice signals are present.
- MeetingOps always resolves to `pipeline_instruction`.
- `applyUserDialectOverride(choice, selected)` returns a new `DialectChoice` with
  `source: 'user_override'` and a note that the user overrode the recommendation.

**Todo List:**
1. In `lib/domain/dialect.ts`, implement `recommendDialect(brief: ScopingBrief): DialectChoice`:
   - If `brief.recommended_dialect` is set, use it (trust the Scoper).
   - Fallback heuristic: if the brief's `one_job` or `core_workflow` contains
     workflow/decision/coordination keywords → `pipeline_instruction`.
   - Otherwise → `pipeline_instruction` (safe default).
   - Always provide a human-readable `reason`.
2. Implement `applyUserDialectOverride(existing: DialectChoice, selected: DialectType): DialectChoice`.
3. Export both functions.

**Relevant Context:**
- CHP §4 MUST §4 Dialect Recommendation heuristics.
- CHP §5 M2 Task 5: MeetingOps → pipeline_instruction.
- No API route needed — dialect logic runs client-side in the Forge stepper state.

**Status:** [ ] pending

---

## Sub-Task 7 — Compiler Prompt Templates

**Intent:** Write two public-safe, functional compiler prompt templates —
one for each dialect — using CHP intent, the CompiledPromptPackage output schema,
and MeetingOps framing. No private prompt IP. Does NOT read from
`/private/prompts/source/`.

**Expected Outcomes:**
- First line of each file: `<!-- PUBLIC-SAFE RECONSTRUCTION — USER APPROVAL REQUIRED -->`
- `lib/prompts/templates/compiler-pipeline.prompt.md` — Pipeline/Instruction dialect.
- `lib/prompts/templates/compiler-persona.prompt.md` — Symbolic Persona dialect.
- Both use `{{SCOPING_BRIEF}}` and `{{TAXONOMY_ENTRIES}}` interpolation tokens.
- Both instruct the LLM to return a JSON-fenced `CompiledPromptPackage` output block.
- Both include explicit rules about harmful/deceptive bot refusal.
- Both are safe to commit to the public repo.

**Todo List:**

Write `lib/prompts/templates/compiler-pipeline.prompt.md` with:
1. **Role:** Compiler Agent for MetaForge — Pipeline/Instruction dialect.
2. **Inputs:** `<scoping_brief>` and `<taxonomy_entries>` blocks.
3. **Task:** Produce a self-contained AI worker system prompt in structured
   instruction format, plus a JSON metadata block with fields:
   ```
   {
     "title": string,
     "system_prompt": string,   // the full self-contained prompt
     "design_notes": [string],
     "assumptions_log": [string],
     "safety_notes": [string],
     "test_scenarios": [string]
   }
   ```
4. **Instruction prompt structure** (guide the LLM to produce a prompt with):
   - Identity block: name, role, version.
   - Mission block: one_job statement.
   - Capabilities: must_have from brief.
   - Discipline application: how each core discipline informs the bot's behavior.
   - Output format: structured, explicit, parseable.
   - Guardrails: non_negotiables from brief; refusal examples.
   - Calibration notes: tone, stakes tier acknowledgment.
5. **Rules:**
   - Refuse to compile if concept involves deception, surveillance, evasion,
     or harm. Offer a safe adjacent alternative instead.
   - The system_prompt must be self-contained — usable outside MetaForge.
   - Return only the JSON block.

Write `lib/prompts/templates/compiler-persona.prompt.md` with the same structure
but for Symbolic Persona dialect:
- Identity/archetype section instead of instruction blocks.
- Voice and character traits from `must_feel_like` in the intake.
- Core principles stated as commitments, not rules.
- Same JSON output schema and safety rules.

**Relevant Context:**
- CHP §3 DATA MODELS: CompiledPromptPackage fields.
- CHP §4 MUST §5 Compiler Agent outputs.
- CHP §6 EDGE CASES: harmful/deceptive bot concept → refuse + safe alternative.
- CHP §8 PROMPT RULES: self-contained, assumptions, open questions, safety notes.

**Status:** [ ] pending

---

## Sub-Task 8 — Compiler Domain Logic and /api/forge/compile Route

**Intent:** Implement `compilerCall()` and `parseCompiledPromptPackage()` in
`lib/domain/compiler.ts`, and create the `/api/forge/compile` POST route.

**Expected Outcomes:**
- `compilerCall(brief, dialectChoice, provider)` loads the correct template by
  dialect, retrieves selected full taxonomy entries, interpolates, and calls
  the provider.
- `parseCompiledPromptPackage(rawText)` extracts the JSON fence and validates
  against `CompiledPromptPackageSchema`.
- `POST /api/forge/compile` accepts `{ brief: ScopingBrief, dialectChoice: DialectChoice }`,
  runs the Compiler pipeline, and returns `{ compiled: CompiledPromptPackage }`.
- The returned `CompiledPromptPackage` includes `provider_used` metadata,
  `prompt_version` (`v0.1`), and `created_at`.

**Todo List:**
1. In `lib/schemas/compiledPrompt.schema.ts`, write `CompiledPromptPackageSchema` (Zod).
2. In `lib/domain/compiler.ts`, implement:
   - `buildCompilePrompt(brief, entries, dialectChoice)`: selects the correct
     template file by `dialectChoice.selected`, interpolates `{{SCOPING_BRIEF}}`
     with compact JSON, `{{TAXONOMY_ENTRIES}}` with selected full entries.
   - `compilerCall(brief, dialectChoice, provider)`: calls `getTaxonomyEntries()`
     for the selected discipline IDs, builds prompt, calls provider.
   - `parseCompiledPromptPackage(rawText)`: extracts first ```json...``` block,
     validates with schema, returns `CompiledPromptPackage`.
3. Create `app/api/forge/compile/route.ts` (POST):
   - Validate `brief` with `ScopingBriefSchema`, `dialectChoice` shape manually.
   - Call `compilerCall()`.
   - Attach `id` (uuid), `intake_id`, `scoping_brief_id`, `prompt_version: 'v0.1'`,
     `created_at`.
   - Return `{ compiled }` or normalized error.

**Relevant Context:**
- `lib/domain/taxonomy.ts` — `getTaxonomyEntries()` implemented in Sub-Task 2.
- CHP §8 TAXONOMY RULES: Compiler receives selected FULL entries only.
- CHP §5 M2 Task 7: CompiledPromptPackage returned.

**Status:** [ ] pending

---

## Sub-Task 9 — /api/llm General Proxy Route

**Intent:** Replace the 501 stub in `app/api/llm/route.ts` with a real provider
proxy. This route is the single LLM gateway for both Scoper and Compiler calls
(and later, Test Bench in M3). The Scoper and Compiler routes can call it
internally OR call the domain functions directly — use the direct approach to
keep the call count low in M2.

**Expected Outcomes:**
- `POST /api/llm` accepts `{ provider: ProviderName, model: string, system?: string, messages: ProviderMessage[] }`.
- Routes to `getProvider(provider).call(req)`.
- Returns `{ text, metadata }` on success.
- Returns `{ error }` (safe, no secrets) on failure.
- Never passes raw env values through the response.

**Todo List:**
1. Replace the stub in `app/api/llm/route.ts` with the full proxy.
2. Validate the request body (provider must be a known ProviderName; messages
   must be a non-empty array).
3. Call `getProvider(provider).call(req)`.
4. Return `ProviderResponse` shape or normalized `ProviderError`.

**Relevant Context:**
- `lib/providers/registry.ts` — `getProvider()`.
- `lib/providers/types.ts` — `ProviderRequest`, `ProviderResponse`.
- M3 Test Bench will also use this route for live chat.
- CHP §8 SECURITY: API routes server-only; no secrets in response.

**Status:** [ ] pending

---

## Sub-Task 10 — Intake Page with Form and Seed Button

**Intent:** Replace the M1 stub at `app/intake/page.tsx` with a real intake form
that validates `IntakeSpec` fields and has a "Load MeetingOps Copilot Demo" seed button.
Uses sessionStorage as the state bus between pages.

**Expected Outcomes:**
- Form has fields for all required IntakeSpec fields plus optional fields.
- "Load MeetingOps Copilot Demo" button pre-fills all fields with `MEETINGOPS_SEED`.
- Submit validates with `IntakeSpecSchema`; shows inline field-level errors.
- On valid submit: writes `IntakeSpec` to `sessionStorage['metaforge_intake']`,
  calls `POST /api/forge/scope`, writes `ScopingBrief` to
  `sessionStorage['metaforge_brief']`, navigates to `/forge`.
- Loading state shown during the Scoper call.
- Error state shown if Scoper call fails (safe `user_message`, no secrets).
- Provider status note: "Using: [provider name]" shown at bottom of form.
- Note: dry-run + MeetingOps seed will always succeed (returns fixture brief).

**Todo List:**
1. Convert `app/intake/page.tsx` to a Client Component (`'use client'`).
2. Implement controlled form state (React `useState`) for all IntakeSpec fields.
3. Add "Load MeetingOps Copilot Demo" button → `loadSeed()` sets all fields from
   `MEETINGOPS_SEED`.
4. On submit: `IntakeSpecSchema.safeParse()` → show field errors if invalid →
   `sessionStorage.setItem('metaforge_intake', ...)` → `fetch POST /api/forge/scope`.
5. Show loading indicator during fetch.
6. On success: `sessionStorage.setItem('metaforge_brief', ...)` → `router.push('/forge')`.
7. On error: display `error.user_message` — never raw error.
8. Fetch `GET /api/provider-status` on mount → show "Provider: [name]" note.

**Relevant Context:**
- `lib/schemas/intake.schema.ts` — `IntakeSpecSchema`, `MEETINGOPS_SEED`.
- `app/api/provider-status/route.ts` — already exists from M1.
- `components/status/ProviderStatus.tsx` — existing component for provider status display.
- CHP §4 MUST §1: Intake form fields.
- CHP §4 MUST §4: "Load MeetingOps Copilot Demo" seed button.

**Status:** [ ] pending

---

## Sub-Task 11 — Forge Stepper Page

**Intent:** Replace the M1 stub at `app/forge/page.tsx` with a three-step stepper
that walks the user through Scope Review → Dialect → Compile. All state passes
through sessionStorage — no URL params, no context provider.

**sessionStorage keys used:**
- `metaforge_intake` — IntakeSpec (written by Intake page)
- `metaforge_brief` — ScopingBrief (written by Intake page after scope call)
- `metaforge_dialect` — DialectChoice (written by Forge Step 2)
- `metaforge_compiled` — CompiledPromptPackage (written by Forge Step 3)

**Expected Outcomes:**
- On mount: reads `metaforge_brief` from sessionStorage; if absent, redirects to `/intake`.
- Step 1 (Scope Review): shows `one_job`, disciplines (name/reason/priority), stakes
  tier badge, collapsible assumptions + open questions. "Continue" → Step 2.
- Step 2 (Dialect): shows recommendation + reason. "Accept" or "Override" radio.
  Writes `DialectChoice` to `metaforge_dialect`. "Compile" → Step 3 call.
- Step 3 (Prompt Ready): renders `CompiledPromptViewer` once compile returns.
  Writes compiled to `metaforge_compiled`. "Export" and "Copy" available.
- Loading and error states at each step.
- "Start Over" clears all four sessionStorage keys and routes to `/intake`.

**Todo List:**
1. Convert `app/forge/page.tsx` to a Client Component (`'use client'`).
2. On mount: `JSON.parse(sessionStorage.getItem('metaforge_brief'))` → if null,
   `router.replace('/intake')`.
3. Implement step state: `'scope_review' | 'dialect' | 'compiling' | 'prompt_ready' | 'error'`.
4. Step 1 — Scope Review:
   - `brief.one_job` in a highlighted banner.
   - `selected_disciplines` list: name | priority badge | reason | contribution_to_bot.
   - `stakes_tier` badge with `stakes_reason`.
   - Collapsible sections: assumptions, open_questions, must_have, should_have, out_of_scope.
   - "Continue →" button → set state to `'dialect'`.
5. Step 2 — Dialect:
   - Show `recommendDialect(brief)` output.
   - "Accept Recommendation" → set `dialectChoice`, write to sessionStorage, show "Compile" button.
   - "Override" → radio `pipeline_instruction | symbolic_persona` → same flow.
   - "Compile" → `fetch POST /api/forge/compile` with `{ brief, dialectChoice }`.
6. Step 3 — Prompt Viewer:
   - Set state `'prompt_ready'`, write compiled to sessionStorage.
   - Render `<CompiledPromptViewer compiled={compiled} />`.
7. Error state: `user_message` + "Start Over" button (clears all sessionStorage keys).

**Relevant Context:**
- `lib/domain/dialect.ts` — `recommendDialect()`, `applyUserDialectOverride()`.
- `app/api/forge/compile/route.ts` — compile endpoint from Sub-Task 8.
- CHP §3 CORE STATE MACHINE: SCOPING_REVIEW → DIALECT_SELECTED → COMPILING →
  PROMPT_READY.
- CHP §4 MUST §3 Discipline display, §4 Dialect override UI, §5 Compiled prompt viewer.

**Status:** [ ] pending

---

## Sub-Task 12 — Compiled Prompt Viewer Component

**Intent:** Build a reusable `components/compiler/CompiledPromptViewer.tsx`
component that renders a `CompiledPromptPackage`. It is used in the Forge stepper
Step 3 and will also be reused in M3 (Test Bench).

**Expected Outcomes:**
- Displays: title, `prompt_version`, provider metadata badge.
- `system_prompt` in a scrollable code/pre block with "Copy" button.
- Collapsible sections: design notes, assumptions log, safety notes, test scenarios.
- "Export as Markdown" button triggers client-side download.
- Provider metadata badge always shows `provider | model | timestamp`.
- Dry-run is clearly labeled with a warning banner: "⚠️ Dry Run output — not real AI."

**Todo List:**
1. Create `components/compiler/CompiledPromptViewer.tsx` as a Client Component.
2. Props: `compiled: CompiledPromptPackage`.
3. Implement `exportToMarkdown(compiled)` locally (inline function):
   - Produces: `# {title}\n\n## System Prompt\n\n{system_prompt}\n\n## Design Notes\n...`
   - Triggers `URL.createObjectURL(new Blob(...))` download.
4. Implement `copyToClipboard(text)` for the "Copy Prompt" button.
5. Dry-run warning: if `compiled.provider_used.provider === 'dry_run'`, show
   a yellow warning banner at the top.
6. All metadata labels use the `ProviderMetadata` shape — never expose raw URLs or keys.

**Relevant Context:**
- `lib/domain/compiler.ts` — `CompiledPromptPackage` interface.
- `lib/providers/types.ts` — `ProviderMetadata`.
- CHP §4 MUST §5 Compiled prompt viewer: title, design notes, warnings.
- CHP §5 M2 Task 8: render compiled prompt in UI; M2 Task 9: export Markdown.

**Status:** [ ] pending

---

## Sub-Task 13 — BOB_LOG Entries 005–008

**Intent:** Add the M2 evidence entries to `docs/bob/BOB_LOG.md`. These entries
document Bob's role in planning and implementing M2 milestones.

**Expected Outcomes:**
- `docs/bob/BOB_LOG.md` has entries 005–008.
- Entry 005: M2 planning session (Plan mode).
- Entry 006: Domain logic and API routes (Agent mode).
- Entry 007: UI — Intake form and Forge stepper (Agent mode).
- Entry 008: M2 checkpoint — pipeline smoke test with dry-run (Agent mode).
- No secrets, private prompt IP, or personal eligibility details.
- All entries use real Bob mode names (Plan / Agent).

**Todo List:**
1. Append entries 005–008 to `docs/bob/BOB_LOG.md` using the established format.
2. Entry 008 notes: dry-run pipeline test result (pass/fail),
   provider proof status remains OPEN/PENDING for IBM/RHAI.

**Relevant Context:**
- `docs/bob/BOB_LOG.md` — existing entries 001–004.
- CHP §5 M4 Task 2: entry schema (mode, goal, input, output, decision, files, verification, screenshot, Bobcoin).
- CHP A20, A21: evidence log, not transcript dump; no staged evidence.

**Status:** [ ] pending

---

## Implementation Order

Sub-tasks must be executed in this sequence:

```
1 (deps) → 2 (taxonomy) → 3 (IntakeSpec schema)
→ 4 (Scoper template) → 5 (Scoper domain + route)
→ 6 (Dialect logic) → 7 (Compiler templates)
→ 8 (Compiler domain + route) → 9 (/api/llm proxy)
→ 10 (Intake page) → 11 (Forge stepper)
→ 12 (Prompt viewer component) → 13 (BOB_LOG)
```

Sub-Tasks 6, 7, and 9 have no interdependencies and may be done in parallel with 5 and 8 respectively, but the sequential order is safest for a solo build.

---

## Files Changed in M2

### New files:
```
app/api/forge/scope/route.ts
app/api/forge/compile/route.ts
components/compiler/CompiledPromptViewer.tsx
```

### Modified files:
```
app/api/llm/route.ts           (replaces 501 stub)
app/intake/page.tsx             (replaces M1 stub)
app/forge/page.tsx              (replaces M1 stub)
lib/domain/intake.ts            (re-exports from schema)
lib/domain/taxonomy.ts          (implements loadTaxonomyIndex, getTaxonomyEntries)
lib/domain/scoping.ts           (implements scoperCall, parseScopingBrief)
lib/domain/dialect.ts           (implements recommendDialect, applyUserDialectOverride)
lib/domain/compiler.ts          (implements compilerCall, parseCompiledPromptPackage)
lib/schemas/intake.schema.ts    (replaces empty stub)
lib/schemas/scoping.schema.ts   (replaces empty stub)
lib/schemas/compiledPrompt.schema.ts (replaces empty stub)
lib/prompts/templates/scoper.prompt.md (replaces M1 stub)
lib/prompts/templates/compiler-pipeline.prompt.md (replaces M1 stub)
lib/prompts/templates/compiler-persona.prompt.md  (replaces M1 stub)
package.json                    (adds zod, uuid)
package-lock.json
docs/bob/BOB_LOG.md             (entries 005–008)
```

### Unchanged (do not touch in M2):
```
lib/providers/*          (all provider clients — shape is complete)
lib/utils/*              (all utilities — complete)
app/test-bench/page.tsx  (M3)
app/export/page.tsx      (M3)
lib/domain/testbench.ts  (M3)
lib/domain/export.ts     (M3)
lib/schemas/transcript.schema.ts (M3)
/private/                (gitignored, never touched by Bob)
```

---

## What Can Be Built With Dry-Run / Public-Safe Templates

Everything in M2 can be built and fully tested without real credentials.

**Dry-run fixture path (MeetingOps seed only):**

| Step | Dry-run behavior | Label shown |
|------|-----------------|-------------|
| Intake → scope | Returns `FIXTURE_SCOPING_BRIEF` | "⚠️ Dry Run — No LLM. Not real AI." |
| Scope Review | Shows real MeetingOps disciplines + stakes | Fixture badge visible |
| Dialect | Deterministic logic — always `pipeline_instruction` | No label needed |
| Compile | Returns `FIXTURE_COMPILED_PROMPT_PACKAGE` | "⚠️ Dry Run — No LLM. Not real AI." |
| Prompt viewer | Shows full fixture prompt with dry-run banner | Warning banner always visible |
| Copy / Export | Works — exports fixture prompt as Markdown | File header notes "dry_run" |

**Dry-run error path (non-MeetingOps or unconfigured real provider):**

Parser failure is returned correctly — UI shows error state with raw excerpt.
This exercises the error-handling path without breaking the happy path.

**Real provider:** When credentials arrive, the same pipeline runs with zero code
changes. The fixture path is bypassed and the real LLM output is parsed normally.

**Rules that never change regardless of path:**
- Dry-run output NEVER described as real AI.
- Dry-run NEVER used as final demo proof.
- Dry-run warning banner always visible on fixture output.
- "Not real AI" must appear in the banner text.

---

## What Still Needs Private Prompt Source Approval

**Nothing in M2 is blocked on private source files.**

Templates in Sub-Tasks 4 and 7 are written entirely from:
- CHP intent and data model specifications.
- MeetingOps Copilot seed framing.
- Public-safe future-of-work language.

Each template file carries the header:
```
<!-- PUBLIC-SAFE RECONSTRUCTION — USER APPROVAL REQUIRED -->
```

This label signals to the user that the template is a functional reconstruction
from CHP spec, not an adaptation of raw private source. The user may later:
1. Review and approve the reconstructed template as-is.
2. Supply private source content and ask Bob to produce a stronger adapted version.
3. Edit the template directly.

Until explicitly upgraded, the reconstruction is the live template used by the
Scoper and Compiler. The M2 prototype is fully functional with it.

**`/private/prompts/source/` is never read or depended on by any M2 code.**

---

## Scoper Output Structure

The Scoper prompt template instructs the LLM to return this exact JSON, matching `ScopingBrief`:

```json
{
  "one_job": "One sentence: what this AI worker does",
  "user_goal": "What the end user wants to achieve",
  "end_users": "Who uses this AI worker",
  "core_workflow": "Main sequence of steps",
  "stakes_tier": "tier1",
  "stakes_reason": "Why this stakes level was assigned",
  "selected_disciplines": [
    {
      "taxonomy_id": "meeting-facilitation",
      "name": "Meeting Facilitation",
      "reason": "Why this discipline is needed",
      "contribution_to_bot": "How it specifically informs this bot",
      "priority": "core"
    }
  ],
  "assumptions": ["Assumption 1", "Assumption 2"],
  "open_questions": ["Question 1"],
  "must_have_capabilities": ["Capability 1"],
  "should_have_capabilities": ["Capability 2"],
  "out_of_scope": ["Thing not in scope"],
  "recommended_dialect": "pipeline_instruction",
  "recommendation_reason": "Why pipeline_instruction fits"
}
```

**Parsing strategy:** Extract the first ` ```json ` ... ` ``` ` block from the raw LLM response. Parse JSON. Validate with `ScopingBriefSchema`. On failure: retry with a stricter one-shot repair prompt (ask LLM to fix JSON only). If still failing: return `{ raw_excerpt, repair_attempted: true }` — never auto-advance the UI.

---

## Compiler Output Structure

The Compiler prompt templates instruct the LLM to return this exact JSON:

```json
{
  "title": "MeetingOps Copilot v0.1",
  "system_prompt": "Full self-contained system prompt text...",
  "design_notes": [
    "Note about a design decision",
    "Note about discipline application"
  ],
  "assumptions_log": [
    "Assumption carried forward from scoping"
  ],
  "safety_notes": [
    "Guardrail note",
    "Refusal condition"
  ],
  "test_scenarios": [
    "Input: [sample meeting notes]. Expected: structured output with decisions, actions, risks.",
    "Input: notes with no clear owner. Expected: flags unknown owner rather than hallucinating."
  ]
}
```

The `provider_used`, `prompt_version`, `id`, `intake_id`, `scoping_brief_id`, and `created_at` fields are added server-side in the route handler — the LLM never produces them.

**Parsing strategy:** Same as Scoper — extract first ` ```json ` block, validate with `CompiledPromptPackageSchema`. `system_prompt` must be non-empty (min 100 chars). If empty or missing, return parser error without auto-advancing.

---

## Validation / Parsing Strategy

All three Zod schemas use the same approach:

1. **Request validation (server-side):** `schema.safeParse(body)` — return 400 with field errors if invalid.
2. **LLM output parsing:** `extractJsonFence(rawText)` → `JSON.parse()` → `schema.safeParse(parsed)`.
3. **Repair attempt:** If parse fails, send a one-shot correction prompt: *"The previous response did not match the required JSON schema. Return only the corrected JSON with no other text."* Try once.
4. **Hard failure:** If repair also fails, return `{ parser_error: { stage, raw_excerpt (first 500 chars), expected_shape, repair_attempted: true } }`. The UI shows this as an error state — the user can retry or switch providers.
5. **Never auto-advance** from a parse failure. The stepper stays on the current step.

---

## M2 Definition of Done

M2 is complete when ALL of the following are true:

- [ ] `npm run build` passes with no TypeScript errors.
- [ ] Intake form loads; all required fields editable.
- [ ] "Load MeetingOps Copilot Demo" button fills all fields from `MEETINGOPS_SEED`.
- [ ] Submitting MeetingOps seed → `POST /api/forge/scope` → returns
      `FIXTURE_SCOPING_BRIEF` on dry-run with "⚠️ Dry Run — No LLM. Not real AI." label.
- [ ] Fixture brief written to `sessionStorage['metaforge_brief']`.
- [ ] Forge page reads brief from sessionStorage; redirects to `/intake` if absent.
- [ ] Step 1 shows: `one_job`, disciplines with priority badges, stakes tier, assumptions.
- [ ] Step 2 shows dialect recommendation; both Accept and Override work; choice written
      to `sessionStorage['metaforge_dialect']`.
- [ ] Step 3 calls `POST /api/forge/compile` → returns `FIXTURE_COMPILED_PROMPT_PACKAGE`
      on dry-run; compiled written to `sessionStorage['metaforge_compiled']`.
- [ ] `CompiledPromptViewer` renders with dry-run warning banner visible.
- [ ] Banner text includes "Dry Run" and "Not real AI."
- [ ] "Copy Prompt" copies `system_prompt` to clipboard.
- [ ] "Export as Markdown" downloads a `.md` file.
- [ ] "Start Over" clears all four sessionStorage keys and routes to `/intake`.
- [ ] `POST /api/llm` handles valid requests without returning 501.
- [ ] `npm run build` produces no TypeScript errors.
- [ ] No secrets in any committed file.
- [ ] No `/private/` content in any committed file.
- [ ] Scoper and Compiler templates both have `PUBLIC-SAFE RECONSTRUCTION` header.
- [ ] BOB_LOG.md has entries 005–008.
- [ ] IBM/RHAI provider proof documented as OPEN/PENDING in BOB_LOG entry 008.

**Date target:** Aug 19 (per CHP §0 CALENDAR).

---

## M2 Bob Screenshots and BOB_LOG Entries

### Screenshots to take (sanitized — no keys, no private content, no /private/ files):

| Filename | Content |
|----------|---------|
| `05-m2-plan.png` | Plan mode — this M2 planning session (chat output visible) |
| `06-m2-domain-agent.png` | Agent mode — domain logic + API routes implementation |
| `07-m2-ui-agent.png` | Agent mode — Intake form + Forge stepper |
| `08-m2-pipeline-smoke.png` | Browser: full dry-run pipeline — Intake seed → Scope Review → Dialect → Compile → Prompt viewer with "⚠️ Dry Run" banner |

### BOB_LOG Entries to add:

**Entry 005 — M2 Architecture Planning**
- Mode: Plan
- Goal: Produce M2_CORE plan from CHP v1.3 + M1 codebase context.
- Input: CHP v1.3 §5 M2 + confirmed decisions: sessionStorage state bus,
  dry-run fixture path for MeetingOps, public-safe reconstructed templates,
  no dependency on /private/prompts/source/.
- Output: `m2-core-plan.md` — 13 sub-tasks, fixture strategy, sessionStorage keys,
  DoD, dry-run behavior table.
- Human decision: Approved with patches (sessionStorage, fixture path, template labels).
- Files: `m2-core-plan.md`
- Screenshot: `05-m2-plan.png`
- Bobcoin note: [VERIFY usage]

**Entry 006 — M2 Domain Logic and API Routes**
- Mode: Agent
- Goal: Implement taxonomy loaders, Scoper, Dialect, Compiler domain functions,
  Zod schemas, prompt templates (labeled PUBLIC-SAFE RECONSTRUCTION), and API routes.
- Input: `m2-core-plan.md` Sub-Tasks 1–9.
- Output: All domain functions, schemas, templates, routes. Fixtures defined.
- Human decision: Verify that `GET /api/forge/scope` with dry-run returns fixture
  brief before proceeding to UI.
- Files: See "Files Changed in M2" (domain + routes + templates).
- Screenshot: `06-m2-domain-agent.png`
- Bobcoin note: [VERIFY usage]

**Entry 007 — M2 UI — Intake Form and Forge Stepper**
- Mode: Agent
- Goal: Build Intake form (seed button + Zod validation + sessionStorage writes)
  and Forge stepper (3 steps, sessionStorage reads, dialect override, CompiledPromptViewer).
- Input: `m2-core-plan.md` Sub-Tasks 10–12.
- Output: `app/intake/page.tsx`, `app/forge/page.tsx`,
  `components/compiler/CompiledPromptViewer.tsx`.
- Human decision: Run full dry-run happy path: seed → scope → dialect → compile →
  copy/export. Confirm "⚠️ Dry Run — Not real AI" banner always visible.
- Files: See above.
- Screenshot: `07-m2-ui-agent.png`
- Bobcoin note: [VERIFY usage]

**Entry 008 — M2 Checkpoint: Dry-Run Pipeline Smoke Test**
- Mode: Agent
- Goal: Confirm complete M2 pipeline runs end-to-end with dry-run fixture path.
- Input: `npm run dev` + MeetingOps seed in browser.
- Output: All four sessionStorage keys populated; CompiledPromptViewer shows fixture
  prompt with dry-run warning banner; Markdown export downloads correctly.
- Human decision: Record result in log. Confirm IBM/RHAI proof remains OPEN/PENDING.
  If real provider credentials arrive before M3, run `/api/smoke/watsonx` and update
  Entry 003.
- Provider status: dry_run ✓ (fixture path) | poe OPEN | watsonx/RHAI OPEN
  (project ID error — M1 Task 0b still unresolved).
- Dry-run IS NOT final demo proof. Banner makes this explicit.
- Files: `docs/bob/BOB_LOG.md`
- Screenshot: `08-m2-pipeline-smoke.png`
- Bobcoin note: [VERIFY usage]
