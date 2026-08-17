# M3_FEATURES Plan

**Goal:** Turn the current M2/M3.0 build into a judgeable prototype with a live Test Bench,
provider selector, transcript metadata, error states, local persistence, and export page.

**Status entering M3:**
- Poe provider LIVE (Claude-Opus-4.8). IBM/watsonx OPEN/PENDING.
- Intake → Forge → Compile → Export (Markdown only) works end-to-end.
- `/api/llm` proxy is wired and documented. Test Bench page is M1 stub.
- `TestBenchTranscript` type exists in `lib/domain/testbench.ts`. Schema stub exists.
- `ExportBundle` type exists in `lib/domain/export.ts`. Export page is M1 stub.
- Dry-run fixture path preserved. Dry-run always labeled.

**Do not:** touch /private/, expose API keys, commit .env.local, add auth/DB/payments/teams,
change MeetingOps demo, claim IBM success, or remove dry-run labeling.

---

## Architecture Notes

### sessionStorage keys (current + new)
| Key | Written by | Read by |
|-----|-----------|---------|
| `metaforge_intake` | intake/page.tsx | export page |
| `metaforge_brief` | intake/page.tsx | forge/page.tsx, export page |
| `metaforge_scope_meta` | intake/page.tsx | forge/page.tsx |
| `metaforge_dialect` | forge/page.tsx | export page |
| `metaforge_compiled` | forge/page.tsx | test-bench/page.tsx, export page |
| `metaforge_transcript` | test-bench/page.tsx | export page |

### Test Bench data flow
```
test-bench/page.tsx
  reads metaforge_compiled from sessionStorage → loads system_prompt
  reads /api/provider-status → populates provider selector
  user picks provider + sends message
  POST /api/llm { provider, model, system, messages }
  response: { text, metadata }
  append to local transcript state
  persist transcript to metaforge_transcript in sessionStorage
```

### /api/llm — already correct
No route changes needed. The route already accepts `{ provider, model, system, messages }`
and returns `{ text, metadata }` or `{ error }`. This is the only API needed by Test Bench.

---

## Sub-Tasks

### Task 1 — Implement `lib/schemas/transcript.schema.ts`

**Intent:**
Replace the TODO stub with a Zod schema for `TestBenchTranscript`. This is needed before
writing the Test Bench page so TypeScript has a validated type to work with.

**Expected Outcomes:**
- `TranscriptMessageSchema` and `TestBenchTranscriptSchema` exist and export Zod-inferred types.
- `TestBenchTranscript` type from the schema matches the interface already in `lib/domain/testbench.ts`.
- Schema used for sessionStorage round-trip safety.

**Todo List:**
1. Open `lib/schemas/transcript.schema.ts` and replace the TODO stub.
2. Define `TranscriptMessageSchema`: `{ role, content, timestamp }`.
3. Define `TestBenchTranscriptSchema`: matches `TestBenchTranscript` from `testbench.ts` exactly.
   Fields: `id`, `compiled_prompt_id`, `provider_metadata` (inline object matching `ProviderMetadata`),
   `messages` (array of TranscriptMessageSchema), `prompt_version`, `notes`.
4. Export `type TestBenchTranscriptData = z.infer<typeof TestBenchTranscriptSchema>`.
5. Run `npm run build` — verify clean.

**Relevant Context:**
- `lib/schemas/transcript.schema.ts` — replace stub.
- `lib/domain/testbench.ts` — `TestBenchTranscript` interface to match.
- `lib/providers/types.ts` — `ProviderMetadata` shape to inline.

**Status:** [ ] pending

---

### Task 2 — Implement `lib/domain/testbench.ts` helper functions

**Intent:**
Fill in the two TODO stubs: `createTranscript()` and `appendMessage()`. These keep the
Test Bench page logic thin and testable.

**Expected Outcomes:**
- `createTranscript(compiled)` returns a fresh `TestBenchTranscript` with:
  - new UUID id
  - `compiled_prompt_id` = compiled.id
  - `provider_metadata` = compiled.provider_used (will be overwritten on first real call)
  - `messages = []`
  - `prompt_version` = compiled.prompt_version
  - `notes = []`
- `appendAssistantMessage(transcript, text, metadata)` returns a new transcript with the
  assistant message appended (immutable update).
- `appendUserMessage(transcript, text)` returns a new transcript with the user message appended.
- `transcriptToMarkdown(transcript)` returns a human-readable string for export.
- No LLM calls in this module — pure data functions.

**Todo List:**
1. Remove the TODO comment from `lib/domain/testbench.ts`.
2. Add `import { v4 as uuidv4 } from 'uuid'`.
3. Implement `createTranscript(compiled: CompiledPromptPackageData): TestBenchTranscript`.
4. Implement `appendAssistantMessage(t, text, metadata)` and `appendUserMessage(t, text)`.
5. Implement `transcriptToMarkdown(t: TestBenchTranscript): string` — formats messages with
   role labels and metadata footer.
6. Export all functions.
7. Run `npm run build` — verify clean.

**Relevant Context:**
- `lib/domain/testbench.ts` — fill in stubs.
- `lib/schemas/compiledPrompt.schema.ts` — `CompiledPromptPackageData` for parameter type.
- `lib/providers/types.ts` — `ProviderMetadata`.

**Status:** [ ] pending

---

### Task 3 — Implement `lib/domain/export.ts`

**Intent:**
Fill in the TODO stubs: `exportToMarkdown(bundle)` and `exportToJson(bundle)`.
These are called by the Export page (Task 6). The export must never include secrets.

**Expected Outcomes:**
- `exportToMarkdown(bundle)` returns a complete Markdown string containing:
  intake summary, scoping brief summary, compiled system prompt, design notes,
  assumptions, safety notes, test scenarios, and transcript(s) if present.
  Includes a `## Provider Metadata` section (provider name + model only — no keys).
  Includes a warnings block if dry-run was used.
- `exportToJson(bundle)` returns `JSON.stringify(bundle, null, 2)` after stripping
  any field named `api_key`, `key`, `secret`, or `token` (defensive scrub).
- Both functions add a warning to `bundle.warnings` if any transcript has `provider === 'dry_run'`.
- `buildExportBundle(...)` helper assembles the `ExportBundle` from sessionStorage data.

**Todo List:**
1. Open `lib/domain/export.ts` and replace the TODO stubs.
2. Implement `buildExportBundle(intake, brief, compiled, transcripts?)`.
   - Adds dry-run warning if `compiled.provider_used.provider === 'dry_run'`.
   - Sets `exported_at` to `new Date().toISOString()`.
3. Implement `exportToMarkdown(bundle)`.
4. Implement `exportToJson(bundle)` with defensive secret-field scrub.
5. Run `npm run build` — verify clean.

**Relevant Context:**
- `lib/domain/export.ts` — replace stubs.
- `lib/domain/testbench.ts` — `TestBenchTranscript` type.
- `lib/schemas/compiledPrompt.schema.ts` — `CompiledPromptPackageData`.

**Status:** [ ] pending

---

### Task 4 — Build `components/test-bench/ProviderSelector.tsx`

**Intent:**
A small client component that fetches `/api/provider-status`, renders a provider radio/select,
disables unconfigured providers with a safe explanation, and always shows the dry-run option
with a clear "No LLM" label. Used by the Test Bench page.

**Expected Outcomes:**
- Renders three options: watsonx, poe, dry_run.
- Configured providers are selectable.
- Unconfigured providers are disabled with a tooltip/note: e.g.
  "watsonx — not configured. Add WATSONX_* vars to .env.local."
- dry_run always enabled, always labeled "Dry Run — No LLM / Not real AI".
- Default selection = `default_provider` from API response.
- Emits `onSelect(providerName, modelName)` to parent.
- Model name is resolved from the provider's available models (use `MODEL_NAME` env or
  a hardcoded safe fallback per provider — no API key exposed).

**Todo List:**
1. Create `components/test-bench/ProviderSelector.tsx`.
2. On mount: fetch `/api/provider-status` and set selected to `default_provider`.
3. Render a radio group or select for each provider entry.
4. Disabled state for unconfigured providers — show `missing_vars` names (not values) as hint.
5. dry_run always shows "(No LLM — UI testing only)" suffix.
6. Call `onSelect(name, model)` on change. Parent stores selection in state.
7. Run `npm run build` — verify clean.

**Relevant Context:**
- `app/api/provider-status/route.ts` — response shape: `{ default_provider, providers[] }`.
- `lib/providers/types.ts` — `ProviderName`.

**Status:** [ ] pending

---

### Task 5 — Build `app/test-bench/page.tsx`

**Intent:**
Replace the M1 stub with a full live-chat Test Bench. Loads `metaforge_compiled` from
sessionStorage, uses the compiled `system_prompt` as the LLM system instruction, lets
the user pick a provider, and records a labeled transcript with metadata on every message.

**Expected Outcomes:**
- If `metaforge_compiled` is missing: shows a message "No blueprint loaded. Go to Intake
  first." with a link to /intake. Does not crash.
- Header shows: blueprint title, prompt_version, dialect, compiled provider/model.
- ProviderSelector (Task 4) lets user pick provider for this Test Bench session.
- Chat input + send button. Enter key submits.
- Send is disabled while a request is in flight or when compiled is missing.
- Each assistant response shows:
  - Response text.
  - Metadata footer: `provider · model · timestamp · prompt_version · run_type`.
  - Amber "DRY RUN" badge if `provider === 'dry_run'`.
- Error states (see §6 of this plan) displayed inline, not crashing the page.
- "Reset chat" button clears messages but keeps compiled prompt loaded.
- "Start Over" button clears sessionStorage and returns to /intake.
- Transcript saved to `metaforge_transcript` in sessionStorage after each exchange.
- Transcript initialised from `metaforge_transcript` on mount if present (session continuity).

**Call shape to `/api/llm`:**
```json
POST /api/llm
{
  "provider": "poe",
  "model": "Claude-Opus-4.8",
  "system": "<compiled.system_prompt>",
  "messages": [{ "role": "user", "content": "..." }]
}
```
Only the current user message is sent — system prompt is injected fresh each call.
The full conversation history is not re-sent (stateless calls, local transcript display only).

**Todo List:**
1. Replace the M1 stub in `app/test-bench/page.tsx` with a full client component.
2. On mount: read `metaforge_compiled` from sessionStorage. If missing, show redirect prompt.
   Read `metaforge_transcript` to restore prior session.
3. Render blueprint header (title, version, dialect, provider used for compilation).
4. Render ProviderSelector (Task 4) for runtime provider selection.
5. Render chat window: list of messages (user right-aligned, assistant left-aligned).
6. Render each assistant message with metadata footer.
7. Render dry-run badge on assistant messages where `run_type === 'dry_run'`.
8. Render chat input + Send button.
9. On send: call POST /api/llm with `{ provider, model, system: compiled.system_prompt, messages: [{ role: 'user', content: input }] }`.
10. On response: append user + assistant messages to transcript state. Persist to sessionStorage.
11. On error: display inline error using error shape from `/api/llm`. Preserve transcript.
12. "Reset chat" button: clear messages, keep compiled prompt.
13. "Start Over" button: clear all sessionStorage keys, push to /intake.
14. Run `npm run build` — verify clean.

**Relevant Context:**
- `app/test-bench/page.tsx` — replace stub.
- `app/api/llm/route.ts` — request/response contract documented in header.
- `lib/domain/testbench.ts` — `createTranscript`, `appendAssistantMessage`, `appendUserMessage`.
- `components/test-bench/ProviderSelector.tsx` — Task 4.
- `lib/schemas/compiledPrompt.schema.ts` — `CompiledPromptPackageData`.

**Status:** [ ] pending

---

### Task 6 — Implement `app/export/page.tsx`

**Intent:**
Replace the M1 stub with a real Export page that reads all session data and offers
Markdown download, JSON download, and a copy button. Includes transcript if present.
Never exports API keys.

**Expected Outcomes:**
- Reads `metaforge_intake`, `metaforge_brief`, `metaforge_compiled`, `metaforge_transcript`
  from sessionStorage.
- If compiled is missing: shows "Nothing to export yet" with link to /intake.
- Shows a summary: blueprint title, version, dialect, provider used.
- "Download as Markdown" — downloads `.md` via `exportToMarkdown(bundle)`.
- "Download as JSON" — downloads `.json` via `exportToJson(bundle)`.
- "Copy Prompt Only" — copies just `compiled.system_prompt` to clipboard.
- If transcript present: Markdown export includes transcript; JSON export includes it too.
- Dry-run warning banner if `compiled.provider_used.provider === 'dry_run'` or any
  transcript message was from dry_run.
- "Start Over" button clears all sessionStorage keys.

**Todo List:**
1. Replace the M1 stub in `app/export/page.tsx` with a full client component.
2. On mount: read all four sessionStorage keys.
3. If compiled is missing: render "Nothing to export" state.
4. Render summary card.
5. Render three action buttons: Download MD, Download JSON, Copy Prompt.
6. If dry-run: render amber warning banner.
7. Wire "Download as Markdown" to `exportToMarkdown(buildExportBundle(...))`.
8. Wire "Download as JSON" to `exportToJson(buildExportBundle(...))`.
9. Wire "Copy Prompt Only" to `navigator.clipboard.writeText(compiled.system_prompt)`.
10. Run `npm run build` — verify clean.

**Relevant Context:**
- `app/export/page.tsx` — replace stub.
- `lib/domain/export.ts` — `buildExportBundle`, `exportToMarkdown`, `exportToJson`.

**Status:** [ ] pending

---

### Task 7 — Add "Open Test Bench" button to Forge Blueprint Ready step

**Intent:**
After the compiled prompt is ready in the Forge stepper, add a button that navigates
directly to the Test Bench. This closes the happy path: Intake → Forge → Test Bench → Export.

**Expected Outcomes:**
- On the "Blueprint Ready" step in `app/forge/page.tsx`, a new button appears:
  "Test this AI worker →" that pushes to `/test-bench`.
- Existing "Build another" link and CompiledPromptViewer are unchanged.

**Todo List:**
1. Open `app/forge/page.tsx`.
2. In the `prompt_ready` section, add a "Test this AI worker →" button after the
   CompiledPromptViewer that calls `router.push('/test-bench')`.
3. Run `npm run build` — verify clean.

**Relevant Context:**
- `app/forge/page.tsx` — `step === 'prompt_ready'` section, lines ~320–335.

**Status:** [ ] pending

---

### Task 8 — Add Nav links to Test Bench and Export

**Intent:**
The Nav component currently has links. Confirm Test Bench and Export are reachable
from the top nav, and add a "Demo Reset" button that triggers the MeetingOps happy path.

**Expected Outcomes:**
- Nav has links to: Intake, Forge, Test Bench, Export.
- A "Reset Demo" button in the Nav (or on the landing page) clears all sessionStorage
  keys and navigates to /intake with the seed pre-loaded (or simply navigates to /intake
  so the user can click the seed button themselves — simpler and safer).

**Todo List:**
1. Read `components/layout/Nav.tsx` to see current state.
2. Confirm Test Bench and Export links exist; add if missing.
3. Add a "Reset Demo" button that calls `startOver()` logic (clear all session keys,
   push to /intake). Keep it clearly labeled so judges can reset quickly.
4. Run `npm run build` — verify clean.

**Relevant Context:**
- `components/layout/Nav.tsx` — current nav state.

**Status:** [ ] pending

---

### Task 9 — BOB_LOG Entry 011 + update m30-provider-spike-plan.md task statuses

**Intent:**
Log M3_FEATURES implementation as a milestone entry. Update plan file statuses.

**Expected Outcomes:**
- Entry 011 added to `docs/bob/BOB_LOG.md`.
- `m3-features-plan.md` sub-task statuses updated to `[x] done`.
- `docs/submission/checklist.md` updated: Test Bench, transcript metadata, export page items checked.

**Todo List:**
1. After Tasks 1–8 pass `npm run build`, append Entry 011 to BOB_LOG.
2. Mark each sub-task `[x] done` in this plan file.
3. Update `docs/submission/checklist.md` M3 items.
4. Take screenshots: `12-m3-test-bench-poe.png` and `13-m3-export-page.png`.

**Relevant Context:**
- `docs/bob/BOB_LOG.md` — append after Entry 010.
- `docs/submission/checklist.md` — M3 checklist items.

**Status:** [ ] pending

---

## Test Bench Data Model

```ts
// From lib/domain/testbench.ts (existing, used as-is)
interface TestBenchMessage {
  role: 'user' | 'assistant' | 'system_visible_note';
  content: string;
  timestamp: string;        // ISO string — set at send time
}

interface TestBenchTranscript {
  id: string;               // uuid
  compiled_prompt_id: string;
  provider_metadata: ProviderMetadata;  // from last assistant response
  messages: TestBenchMessage[];
  prompt_version: string;   // from compiled.prompt_version
  notes: string[];          // warnings surfaced during session
}
```

**Per-message metadata stored on assistant messages via notes/metadata:**
The metadata footer in the UI reads from the `/api/llm` response metadata object:
`{ provider, model, timestamp, success, base_url_label }`.
`run_type` = `provider` field value.
`prompt_version` = from `compiled.prompt_version` (constant for the session).

---

## Provider Selector Behavior

| Provider | Configured? | UI state | Label |
|----------|-------------|----------|-------|
| watsonx | No (OPEN) | Disabled | "watsonx / IBM Granite — not configured. Add WATSONX_* to .env.local." |
| watsonx | Yes | Enabled | "watsonx / IBM Granite (preferred)" |
| poe | No | Disabled | "Poe — not configured. Add POE_API_KEY to .env.local." |
| poe | Yes | Enabled | "Poe (development / fallback)" |
| dry_run | Always | Enabled | "Dry Run — No LLM / Not real AI" |

- Default = `default_provider` from `/api/provider-status` (auto-resolved by registry).
- With current `.env.local` (POE_API_KEY set), default will be `poe`.
- Provider selection is per-session only — not persisted between page loads.

---

## Transcript Metadata UI

Every assistant message bubble shows a footer:

```
poe · Claude-Opus-4.8 · 14:32:01 · v0.1 · run_type: poe
```

Format: `<provider> · <model> · <time> · <prompt_version> · run_type: <run_type>`

For dry_run: amber badge above the message text:
```
⚠️ DRY RUN — No LLM. Not real AI. UI testing output only.
```

For errors: red inline error box below the input:
```
[error_type]: <user_message>  [Retry] [Switch provider]
```

---

## Error States

| Error | Trigger | UI response |
|-------|---------|-------------|
| `missing_config` | Provider not configured | Show setup message. Disable Send. Suggest switching provider. |
| `auth_failed` | Bad API key | "Authentication failed. Check your POE_API_KEY." No key exposed. |
| `rate_limited` | 429 from provider | "Rate limit reached. Wait a moment and try again." [Retry] button. |
| `provider_unavailable` | 5xx / network error | "Provider unavailable. Try again or switch to dry_run." [Retry] button. |
| `invalid_response` | Bad response shape | "Provider returned an unexpected response." [Retry] button. |
| `unknown` | Catch-all | "An unexpected error occurred." [Retry] button. |
| No compiled prompt | Missing sessionStorage | "No blueprint loaded. Go to Intake first." — link to /intake. |
| Dry-run in transcript | Any dry_run message | Amber banner on page + per-message badge. Never claim real AI. |

All error messages: safe user text only, no API keys, no raw response bodies.

---

## How to Test With Poe

1. `npm run dev`
2. Navigate to `/intake`.
3. Click "Load MeetingOps Copilot Demo".
4. Click "Scope this AI worker →" — waits for real Poe Scoper call.
5. Review Scope Review page — metadata bar shows `poe · Claude-Opus-4.8`.
6. Accept dialect. Click "Compile →" — real Poe Compiler call.
7. Blueprint Ready page — provider badge shows poe/Claude-Opus-4.8.
8. Click "Test this AI worker →".
9. Test Bench loads — ProviderSelector shows Poe selected.
10. Type: "Here are my meeting notes: Team agreed to ship v2 by Friday. Sarah owns QA. Budget risk flagged."
11. Press Send.
12. Assistant response appears with metadata footer: `poe · Claude-Opus-4.8 · [time] · v0.1 · run_type: poe`.
13. Navigate to /export — Download as Markdown includes transcript.

---

## How to Test With Dry-Run

1. Add `DEFAULT_PROVIDER=dry_run` to `.env.local` and restart dev server (or comment out POE_API_KEY).
2. Full fixture path fires for MeetingOps seed.
3. Test Bench loads — ProviderSelector shows dry_run selected.
4. Send any message.
5. Response shows amber "⚠️ DRY RUN" badge. Metadata footer shows `dry_run · dry-run-v1`.
6. Export page shows amber dry-run warning.
7. Verify amber badge appears on every dry_run assistant message.

---

## M3 Definition of Done

- [ ] `lib/schemas/transcript.schema.ts` — Zod schema, exported types. (Task 1)
- [ ] `lib/domain/testbench.ts` — `createTranscript`, `appendAssistantMessage`, `appendUserMessage`, `transcriptToMarkdown`. (Task 2)
- [ ] `lib/domain/export.ts` — `buildExportBundle`, `exportToMarkdown`, `exportToJson`. (Task 3)
- [ ] `components/test-bench/ProviderSelector.tsx` — configured/unconfigured/dry_run states. (Task 4)
- [ ] `app/test-bench/page.tsx` — live chat, metadata footer, dry-run badge, error states, session persistence. (Task 5)
- [ ] `app/export/page.tsx` — MD/JSON download, copy prompt, transcript if present, dry-run warning. (Task 6)
- [ ] "Test this AI worker →" button on Forge Blueprint Ready step. (Task 7)
- [ ] Nav has Test Bench + Export links. Reset Demo button exists. (Task 8)
- [ ] `npm run build` clean — zero TypeScript errors, zero ESLint warnings.
- [ ] Full path works: Intake → Forge → Test Bench → Export with real Poe call.
- [ ] Dry-run path works with amber badges and no fake-AI claims.
- [ ] Each assistant message shows provider/model/timestamp/prompt_version/run_type.
- [ ] Error states render correctly — no crash, no key exposure.
- [ ] `/private/` untracked, `.env.local` untracked.
- [ ] BOB_LOG Entry 011 added.
- [ ] `docs/submission/checklist.md` M3 items updated.

---

## Screenshots and BOB_LOG Entries Needed

| Screenshot | What to capture |
|------------|----------------|
| `11-m30-real-poe-scope.png` | Scope Review page showing real poe metadata bar (from M3.0 fix — take now if not done) |
| `12-m3-test-bench-poe.png` | Test Bench with a real Poe response + metadata footer visible |
| `13-m3-export-page.png` | Export page showing blueprint title + Download buttons |

**BOB_LOG Entry 011 fields:**
- Date, Bob Mode: Agent
- Goal: Implement M3_FEATURES — Test Bench, provider selector, transcript metadata, export page, error states.
- Input: `m3-features-plan.md` Tasks 1–8.
- Output: (filled after implementation) all files changed.
- Verification: `npm run build` clean, full Poe path smoke-tested, dry-run path verified.
- Screenshot refs: 12-m3-test-bench-poe.png, 13-m3-export-page.png.

---

## Exact Agent-Mode Prompt

> Execute M3_FEATURES per `m3-features-plan.md`.
>
> Work through Sub-Tasks 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 in order.
> For each sub-task, read the relevant files first, implement the minimal changes described,
> run `npm run build`, and confirm clean before moving to the next sub-task.
>
> Key rules:
> - Do not modify /private/.
> - Do not expose API keys in any file, response, or log.
> - Do not commit .env.local.
> - Do not add auth, cloud DB, payments, teams, or marketplace.
> - Keep MeetingOps Copilot as the demo. Do not change the fixture path.
> - Keep IBM/watsonx OPEN — do not claim success.
> - Dry-run must remain clearly labeled "No LLM / Not real AI" everywhere it appears.
> - Every assistant message in Test Bench must show provider/model/timestamp/prompt_version/run_type.
>
> After all sub-tasks pass build, append BOB_LOG Entry 011 (Task 9) and
> update docs/submission/checklist.md M3 items.
>
> Report: files changed, build result, git safety check,
> and exact steps to test the full Poe path in the browser.
