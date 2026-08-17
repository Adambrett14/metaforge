# M3.0 Provider Spike Plan

**Goal:** Make real LLM calls possible through the existing provider abstraction without
depending on IBM Cloud being solved first. Unblock Scoper, Compiler, and Test Bench for
real provider use. Keep dry-run clearly labeled and structurally separate.

**Scope:** Provider implementation only. No full M3 UI. No new schema fields.
No changes to MeetingOps demo fixture path. No /private/ changes.

**Status:** IBM/RHAI/watsonx proof is OPEN/PENDING. Do not claim success until
credentials are confirmed working and logged in BOB_LOG.md.

---

## Current State Audit

### What already exists and works

| Component | Status |
|-----------|--------|
| `ProviderClient` interface (`lib/providers/types.ts`) | ✅ Clean — all three providers conform |
| `registry.ts` — `getProvider()`, `getDefaultProvider()`, `listConfiguredProviders()` | ✅ Complete |
| `dry-run.ts` — always-available, labeled fixture provider | ✅ Complete |
| `env.ts` — `validateWatsonxEnv()`, `validatePoeEnv()` | ✅ Complete |
| `errors.ts` — `makeSafeProviderError()`, `normalizeUnknownError()` | ✅ Complete |
| `metadata.ts` — `makeMetadata()` | ✅ Complete |
| `app/api/llm/route.ts` — POST proxy used by Test Bench | ✅ Shape is correct — routes to any provider |
| `app/api/smoke/poe/route.ts` | ✅ Config check + call + safe error response |
| `app/api/smoke/watsonx/route.ts` | ✅ Config check + call + safe error response |
| `app/api/forge/scope/route.ts` — dry-run fixture path | ✅ Works |
| `app/api/forge/scope/route.ts` — real provider path | ✅ Calls `scoperCall(intake, provider)` — ready |
| `app/api/forge/compile/route.ts` — dry-run fixture path | ✅ Works |
| `app/api/forge/compile/route.ts` — real provider path | ✅ Calls `compilerCall(brief, dialect, provider, ids)` — ready |
| `scoperCall()` in `lib/domain/scoping.ts` | ✅ Sends prompt, parses, repairs — ready for real calls |
| `compilerCall()` in `lib/domain/compiler.ts` | ✅ Sends prompt, parses, repairs — ready for real calls |

### What is a stub (the actual blocker)

| Component | Problem |
|-----------|---------|
| `lib/providers/poe.ts` `.call()` | Always throws `provider_unavailable` — never actually calls Poe |
| `lib/providers/watsonx.ts` `.call()` | Always throws `provider_unavailable` — IBM shape unverified |
| `app/test-bench/page.tsx` | M1 stub — no chat UI, no provider call |
| Provider selector in forge/test-bench UI | Does not exist yet — provider is hardcoded via `DEFAULT_PROVIDER` env var |

### Architecture decision confirmed

**`/api/llm` is the correct shared proxy for Test Bench.** Scoper and Compiler already call
providers directly server-side through their domain functions. Test Bench is the only
interactive chat loop, and it goes through `/api/llm`. This is the right split:

- Scoper → `app/api/forge/scope` → `scoperCall()` → `provider.call()`
- Compiler → `app/api/forge/compile` → `compilerCall()` → `provider.call()`
- Test Bench → `app/api/llm` → `provider.call()`

No architecture change needed. The plumbing is correct. Only the `.call()` implementations
in `poe.ts` and `watsonx.ts` need to be real.

### Model resolution gap

`scoperCall()` and `compilerCall()` resolve model as:
```
process.env.POE_MODEL_SCOPER ?? process.env.WATSONX_MODEL_ID ?? 'default'
```
This works but is provider-unaware. Task 2 adds a proper per-provider model resolver
so Scoper uses the right env var for whichever provider is active.

---

## Sub-Tasks

### Task 1 — Implement Poe `.call()` (OpenAI-compatible endpoint)

**Intent:**
Replace the `throw provider_unavailable` stub in `lib/providers/poe.ts` with a real
HTTP call to Poe's OpenAI-compatible API. Poe's API is documented as OpenAI-compatible
(`https://api.poe.com/bot/<model>` with `Bearer` auth) — verify before trusting any
shape assumption.

**Expected Outcomes:**
- `GET /api/smoke/poe` with `POE_API_KEY` set returns `{ ok: true, excerpt: "..." }`.
- `POST /api/forge/scope` with `DEFAULT_PROVIDER=poe` calls Poe and returns a real ScopingBrief.
- Missing config still returns the existing safe error message — no change to that path.
- No API key appears in any response or log.

**Todo List:**
1. Read the Poe OpenAI-compatible API docs and confirm: base URL, auth header, model
   name format, request body shape (`messages`, `model`), and response shape.
2. Implement `poeProvider.call()` in `lib/providers/poe.ts`:
   - Build `fetch` request to `${baseUrl}/chat/completions` (or confirmed URL).
   - Set `Authorization: Bearer ${apiKey}`.
   - Body: `{ model, messages }` — include `system` as a system-role message if present.
   - Parse `response.choices[0].message.content` (or confirmed path).
   - Return `{ text, metadata }` using `makeMetadata('poe', model, true)`.
   - On non-2xx: map HTTP status to `ProviderErrorType` and throw `makeSafeProviderError`.
   - Never log or return the API key in any error path.
3. Remove the `// TODO M2` comment and the unreachable return after the throw.
4. Fix the pre-existing ESLint warning: `baseUrl` is assigned but unused — now it is used.
5. Verify `npm run build` passes.

**Relevant Context:**
- `lib/providers/poe.ts` — replace `.call()` body only, keep `getPoeConfig()` and `isConfigured()` unchanged.
- `lib/utils/errors.ts` — `makeSafeProviderError()` for error construction.
- `lib/utils/metadata.ts` — `makeMetadata()` for success/failure metadata.
- Poe docs: `https://creator.poe.com/docs/external-applications/openai-compatible-api` [VERIFY]

**Status:** [ ] pending

---

### Task 2 — Add per-provider model resolver utility

**Intent:**
`scoperCall()` and `compilerCall()` currently pick a model with a provider-unaware
fallback chain. When `DEFAULT_PROVIDER=poe`, the Scoper should use `POE_MODEL_SCOPER`,
not `WATSONX_MODEL_ID`. This utility centralizes that logic without touching schemas.

**Expected Outcomes:**
- `resolveModel('scoper', 'poe')` returns `process.env.POE_MODEL_SCOPER ?? 'default'`.
- `resolveModel('compiler', 'poe')` returns `process.env.POE_MODEL_COMPILER ?? 'default'`.
- `resolveModel('testbench', 'poe')` returns `process.env.POE_MODEL_TESTBENCH ?? 'default'`.
- Same pattern for `watsonx` using `WATSONX_MODEL_ID` for all three roles.
- `dry_run` returns `'dry-run-v1'` for all roles.
- Scoper and Compiler call `resolveModel()` instead of the current inline fallback chain.

**Todo List:**
1. Add `resolveModel(role: 'scoper' | 'compiler' | 'testbench', provider: ProviderName): string`
   to `lib/utils/env.ts` (or a new `lib/utils/models.ts` — whichever keeps `env.ts` clean).
2. Update `scoperCall()` in `lib/domain/scoping.ts` to use `resolveModel('scoper', provider.name)`.
3. Update `compilerCall()` in `lib/domain/compiler.ts` to use `resolveModel('compiler', provider.name)`.
4. Verify `npm run build` passes.

**Relevant Context:**
- `lib/domain/scoping.ts` line ~132: inline model fallback chain.
- `lib/domain/compiler.ts` line ~121: inline model fallback chain.
- `lib/utils/env.ts` — already has env helpers; add `resolveModel` here if it stays small.

**Status:** [ ] pending

---

### Task 3 — Implement watsonx `.call()` (native IBM API shape)

**Intent:**
Replace the `throw provider_unavailable` stub in `lib/providers/watsonx.ts` with a real
IBM watsonx.ai text generation call. The watsonx API is **NOT** OpenAI-compatible by
default — it uses a different endpoint shape. The implementation must match what IBM
actually requires.

**Expected Outcomes:**
- `GET /api/smoke/watsonx` with all `WATSONX_*` vars set attempts a real call.
- On success: returns `{ ok: true, excerpt: "..." }` — first 120 chars.
- On failure: returns `{ ok: false, error_type, user_message }` — no secrets in response.
- Missing config still returns the existing safe `missing_vars` response.
- BOB_LOG Entry 003 is updated with pass/fail result.

**Todo List:**
1. Verify the watsonx.ai text generation endpoint, auth flow, and request/response shape
   from IBM docs before writing any code. Key questions:
   - Does it use IAM token exchange (`WATSONX_AUTH_URL`) or API key directly?
   - What is the exact POST endpoint? (`/ml/v1/text/generation`? verify.)
   - What is the request body shape? (`model_id`, `project_id`, `input`, `parameters`?)
   - What is the response path for generated text?
   - Does it support chat-style `messages` or only single-string `input`?
2. Implement `watsonxProvider.call()` in `lib/providers/watsonx.ts`:
   - If IAM token exchange is required: fetch token from `WATSONX_AUTH_URL` first, then call generation endpoint.
   - If `messages` is not natively supported: concatenate system + user messages into a
     single `input` string (with clear role labels) until chat endpoint is confirmed.
   - Parse the response to extract generated text.
   - Return `{ text, metadata }` using `makeMetadata('watsonx', model, true)`.
   - Map HTTP errors to `ProviderErrorType` — `401` → `auth_failed`, `429` → `rate_limited`,
     `5xx` → `provider_unavailable`.
   - Redact any content that could contain credential material from error paths.
   - Remove `// TODO M2` comment and unreachable return.
3. If IBM Cloud setup is still blocked: leave the stub throw in place but update the
   developer comment to explain exactly what shape the implementation expects once
   credentials arrive. Mark status OPEN in the code comment and in BOB_LOG.
4. Verify `npm run build` passes.

**Relevant Context:**
- `lib/providers/watsonx.ts` — replace `.call()` body only.
- `lib/utils/errors.ts` — use `makeSafeProviderError()`.
- `lib/utils/metadata.ts` — use `makeMetadata()`.
- IBM docs [VERIFY]: `https://www.ibm.com/docs/en/watsonx/saas?topic=cloud-watsonxai-runtime-plans`
- Do NOT assume OpenAI-compatible shape. Verify before writing.

**Status:** [ ] pending — may remain OPEN if credentials are still blocked.

---

### Task 4 — Add `/api/provider-status` diagnostic endpoint

**Intent:**
The Test Bench (M3) and Forge UI (M3) need a safe way to know which providers are
configured before making calls. A dedicated status endpoint avoids putting config checks
in client components.

**Expected Outcomes:**
- `GET /api/provider-status` returns a safe JSON list — no keys, no secrets.
- Response shape:
  ```json
  {
    "providers": [
      { "name": "watsonx", "configured": false, "label": "watsonx / IBM Granite (preferred)", "missing_vars": ["WATSONX_API_KEY", "WATSONX_PROJECT_ID"] },
      { "name": "poe",     "configured": true,  "label": "Poe (development / fallback)", "missing_vars": [] },
      { "name": "dry_run", "configured": true,  "label": "Dry Run — UI testing only (no real AI)", "missing_vars": [] }
    ],
    "default_provider": "poe"
  }
  ```
- `missing_vars` lists env var NAMES only — never values.

**Todo List:**
1. Check whether `app/api/provider-status/route.ts` already exists.
   - If it is a stub: replace with the full implementation.
   - If it is missing: create it.
2. Import `listConfiguredProviders()` from `lib/providers/registry.ts` and
   `validateWatsonxEnv()`, `validatePoeEnv()` from `lib/utils/env.ts`.
3. Build response: map each provider to `{ name, configured, label, missing_vars }`.
4. Add `default_provider` from `process.env.DEFAULT_PROVIDER ?? 'dry_run'`.
5. Verify `npm run build` passes.

**Relevant Context:**
- `app/api/provider-status/route.ts` — check current content first.
- `lib/providers/registry.ts` — `listConfiguredProviders()`.
- `lib/utils/env.ts` — `validateWatsonxEnv()`, `validatePoeEnv()`.

**Status:** [ ] pending

---

### Task 5 — Define Test Bench system prompt injection shape

**Intent:**
Document and enforce the exact call shape that Test Bench will use for `/api/llm`.
The compiled `system_prompt` must arrive as the `system` field — not injected as a
user message. This task writes no new UI (that is M3) but confirms the `/api/llm`
route handles it correctly and adds a clear comment to guide M3 implementation.

**Expected Outcomes:**
- `/api/llm` correctly passes `req.system` to `provider.call({ system, messages })`.
- `ProviderRequest.system` is passed into Poe's call as a `system`-role message.
- `ProviderRequest.system` is passed into watsonx's call prepended to input (until
  chat endpoint is confirmed).
- `dry-run.ts` acknowledges the system prompt in its labeled response text.
- The call shape is documented in a comment on `/api/llm/route.ts`.

**Expected Test Bench call shape (for M3 implementation reference):**
```json
POST /api/llm
{
  "provider": "poe",
  "model": "GPT-4o-mini",
  "system": "<compiled system_prompt text here>",
  "messages": [
    { "role": "user", "content": "Here are my meeting notes: ..." }
  ]
}
```

**Expected response shape:**
```json
{
  "text": "...",
  "metadata": {
    "provider": "poe",
    "model": "GPT-4o-mini",
    "timestamp": "2026-08-08T...",
    "success": true,
    "base_url_label": "api.poe.com"
  }
}
```

**Required transcript metadata fields (stored by Test Bench client):**
- `provider` — from `metadata.provider`
- `model` — from `metadata.model`
- `timestamp` — from `metadata.timestamp`
- `prompt_version` — passed in by client from `compiled.prompt_version`
- `run_type` — `"poe" | "watsonx" | "dry_run" | "other"`
- `success` — from `metadata.success`
- `error_code` — from `metadata.error_code` if present

**Todo List:**
1. Read `app/api/llm/route.ts` and confirm `system` is forwarded correctly to `provider.call()`.
   (It already is — this is a verification + comment task.)
2. Update `dry-run.ts` to mention the system prompt in its labeled response if `req.system`
   is present, e.g.: `"System prompt loaded (N chars). DRY RUN — No LLM called."`.
3. Add a doc-comment to `/api/llm/route.ts` documenting the expected request/response shape
   and the metadata fields Test Bench must store per CHP transcript requirements.
4. Verify `npm run build` passes.

**Relevant Context:**
- `app/api/llm/route.ts` — lines 52–58: `provider.call({ system, messages })` already correct.
- `lib/providers/dry-run.ts` — update response text only.
- CHP §3 `TestBenchTranscript` data model — provider, model, timestamp, prompt_version, run_type.

**Status:** [ ] pending

---

### Task 6 — Update BOB_LOG.md with M3.0 entries

**Intent:**
Log the provider spike work as a real BOB_LOG milestone entry. If watsonx remains
OPEN at end of M3.0, document that honestly — do not claim success.

**Expected Outcomes:**
- Entry 010 added: M3.0 Provider Spike — Poe implementation + Task 2–5.
- Entry 003 (watsonx hello-world) updated with actual result once smoke endpoint is run.
- No fake success claims.
- No secrets in log.

**Todo List:**
1. After Tasks 1–5 pass `npm run build`, append Entry 010 to `docs/bob/BOB_LOG.md`.
2. Update Entry 003 with smoke test result (pass or documented failure reason).
3. Take screenshot `10-m30-provider-spike.png` showing Agent mode implementation.

**Relevant Context:**
- `docs/bob/BOB_LOG.md` — append after Entry 009.
- Entry format: Date, Bob Mode, Goal, Input, Output, Human Decision, Files Affected,
  Verification, Screenshot Ref, Bobcoin Note.

**Status:** [ ] pending

---

## Architecture Summary

```
[Browser]
    |
    |-- POST /api/forge/scope  -->  scoperCall(intake, provider)  -->  provider.call()
    |-- POST /api/forge/compile --> compilerCall(brief, dialect, provider, ids) --> provider.call()
    |-- POST /api/llm           -->  provider.call({ system, messages })   [Test Bench]
    |-- GET  /api/provider-status --> safe config list (no secrets)
    |-- GET  /api/smoke/poe     -->  poeProvider.call()   [diagnostics]
    |-- GET  /api/smoke/watsonx -->  watsonxProvider.call() [diagnostics]
    |
    |  provider.call() dispatches to one of:
    |      poe.ts       (Task 1 — implement HTTP call)
    |      watsonx.ts   (Task 3 — implement IBM call or keep OPEN)
    |      dry-run.ts   (always available, always labeled)
```

No architecture changes. All plumbing is in place. Only `.call()` bodies and diagnostics need work.

---

## How to Test

### With dry-run (always available)
- Set `DEFAULT_PROVIDER=dry_run` in `.env.local`.
- Run MeetingOps happy path — Intake → Forge → Compile → Export.
- Dry-run badge must be visible. Fixture data returned. No LLM called.

### With Poe (after Task 1)
- Set in `.env.local`:
  ```
  DEFAULT_PROVIDER=poe
  POE_API_KEY=<your key>
  POE_BASE_URL=https://api.poe.com/bot   # [VERIFY]
  POE_MODEL_SCOPER=GPT-4o-mini           # [VERIFY model name]
  POE_MODEL_COMPILER=GPT-4o-mini         # [VERIFY]
  POE_MODEL_TESTBENCH=GPT-4o-mini        # [VERIFY]
  ```
- Hit `GET /api/smoke/poe` — expect `{ ok: true, excerpt: "..." }`.
- Run Intake → Forge with a real concept — expect a real ScopingBrief (not fixture).
- Log result in BOB_LOG Entry 004.

### With watsonx (after Task 3, if credentials available)
- Set all `WATSONX_*` vars in `.env.local`.
- Hit `GET /api/smoke/watsonx` — expect `{ ok: true, excerpt: "..." }`.
- Log result (pass or documented failure) in BOB_LOG Entry 003.

### Keeping IBM/RHAI failure documented without blocking the build
- If watsonx credentials never arrive or calls fail: Task 3 leaves the stub throw in place
  with a clear comment. BOB_LOG Entry 003 is updated with failure reason and kept OPEN.
- Poe continues as the working real provider.
- The project remains 🟡 BUILDABLE-IF until one real provider produces output.
- README and BOB_LOG are updated honestly — no claim of IBM success.

---

## M3.0 Definition of Done

- [ ] `poeProvider.call()` makes a real HTTP call — `GET /api/smoke/poe` returns `ok: true` with credentials set.
- [ ] Per-provider model resolver is used by `scoperCall()` and `compilerCall()`.
- [ ] `watsonxProvider.call()` either: (a) makes a real call and smoke succeeds, OR (b) stub remains with updated OPEN comment and BOB_LOG documents why.
- [ ] `GET /api/provider-status` returns safe config list with no secrets.
- [ ] Test Bench system prompt injection shape is confirmed and documented in `/api/llm`.
- [ ] `dry-run.ts` acknowledges system prompt in labeled response.
- [ ] `npm run build` passes with zero TypeScript errors.
- [ ] `/private/` untracked. `.env.local` untracked.
- [ ] BOB_LOG Entry 010 added. Entry 003 updated with actual watsonx smoke result.
- [ ] No API keys in any committed file, response body, or screenshot.
- [ ] Project remains 🟡 BUILDABLE-IF unless a real provider smoke test passes (flips on watsonx success OR confirmed Poe working + rules-safe).

---

## Exact Agent-Mode Prompt (send after approving this plan)

> Execute M3.0 Provider Spike per `m30-provider-spike-plan.md`.
>
> Work through Sub-Tasks 1 → 2 → 3 → 4 → 5 in order.
> For each sub-task, read the relevant files first, make the minimal changes described,
> run `npm run build`, and confirm it passes before moving to the next sub-task.
>
> For Task 3 (watsonx): verify the IBM watsonx.ai text generation API shape from the
> docs link in the plan before writing any code. If the IBM Cloud setup is still blocked
> or the correct API shape cannot be confirmed, update the stub comment to document
> exactly what the implementation will need, mark Task 3 OPEN, and continue to Task 4.
>
> Do not modify /private/. Do not commit .env.local. Do not fake provider success.
> Do not start M3 UI. Do not change the MeetingOps demo fixture path.
>
> After all sub-tasks pass build, append BOB_LOG Entry 010 (Task 6).
> Report: files changed, build result, git safety check, and which providers are now real vs still stub.
