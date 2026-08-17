# MetaForge: AI Co-Worker Blueprint Studio

> **AI Builders Challenge with IBM Bob — Wildcard: Build Intelligent Systems for the Future of Work**

[![M4 Complete](https://img.shields.io/badge/milestone-M4%20complete-green)](docs/bob/BOB_LOG.md)
[![IBM Bob](https://img.shields.io/badge/built%20with-IBM%20Bob-blue)](docs/bob/BOB_LOG.md)

---

## Problem

Teams need better AI co-workers — but most AI assistants are vague chatbots built from
a single paragraph of instructions. There is no structured, auditable process for scoping
what an AI co-worker should do, which knowledge domains it needs, what guardrails it
requires, or how to test it before deployment. The result: brittle bots that drift,
hallucinate authority, and cannot be reasoned about or improved systematically.

## Solution

MetaForge is a local-first web application that turns a rough AI-worker idea into a
**scoped, auditable, exportable system prompt**, then lets you test the generated AI
co-worker live against a real LLM.

**Two-station workflow:**
1. **Scoper** — Takes your raw concept, calls a real LLM with the discipline taxonomy index, and returns a structured brief: one job, end users, selected disciplines with rationales, stakes tier, assumptions, and open questions.
2. **Compiler** — Takes the scoped brief and the full entries for selected disciplines, then compiles a self-contained system prompt in either the **PIPEFORGE pipeline-method dialect** (for workflow/decision/coordination bots) or the **Lumina symbolic persona dialect** (for voice/coaching/relationship bots).

The generated prompt is exported as Markdown or JSON and immediately testable in the
built-in **Test Bench** against a real provider with per-message metadata visible.

**Flagship demo:** LaunchOps War Room Copilot — Turns messy launch notes into a critical path, 48-hour sprint plan, surfaced blockers, and explicit risks

## AI Approach + Architecture

MetaForge is a Next.js + TypeScript single full-stack app (App Router). The core pipeline:

```
Intake Form
  → POST /api/forge/scope  (Scoper Agent)
      ↳ taxonomy.index.json (2,553 entries, lightweight — id/name/summary/tags)
      ↳ scoper.prompt.md template + real LLM call
      ↳ ScopingBrief (structured JSON): one_job, disciplines, stakes, assumptions
  → Dialect recommendation (heuristic: pipeline for workflow, persona for voice)
  → POST /api/forge/compile  (Compiler Agent)
      ↳ selected full discipline entries only (never full taxonomy per call)
      ↳ compiler-pipeline.prompt.md (PIPEFORGE method) OR
        compiler-persona.prompt.md (Lumina symbolic archetype)
      ↳ real LLM call → CompiledPromptPackage (JSON)
  → Export (Markdown / JSON bundle, no secrets)
  → Test Bench (compiled system_prompt as system instruction, live chat, per-message metadata)
```

**Key architectural decisions:**

- **Two-stage taxonomy loading** — 2,553-entry discipline taxonomy. Only the lightweight index (id, name, short_summary, tags) is sent to the Scoper. Selected full entries are retrieved only at compile time. The full 74KB taxonomy is never injected into any single LLM call.
- **Provider abstraction** — `lib/providers/` defines a single `ProviderClient` interface. Poe (`poe`), watsonx (`watsonx`), and dry-run (`dry_run`) all implement the same `call()` contract. Secrets are server-only.
- **Two compiler dialects** — PIPEFORGE produces pipeline-method prompts with box headers, M1–M7 stages, CROWN stage, config dials, ALWAYS/NEVER constraints, and an invocation. Lumina produces symbolic archetype prompts with context tag constellations, competence maps, interdisciplinary fusion, metacognitive strategies, and activation.
- **Compile Diagnostics panel** — Blueprint Ready step shows provider, model, run_type, requested/effective dialect, taxonomy counts, selected discipline IDs and names, template name, and template hash.
- **Test Bench metadata** — every assistant message shows: provider · model · timestamp · prompt_version · run_type. Dry-run is always labeled "No LLM / Not real AI" with an amber badge.
- **Clean architecture** — UI components never call providers directly. API routes own all provider and taxonomy logic. No secrets ever reach client code.

**Current provider status:**

| Provider | Status | Notes |
|----------|--------|-------|
| Poe (gpt-4.1-nano) | ✅ **Live — final demo runtime** | Real LLM calls confirmed working for full Scoper/Compiler/Test Bench pipeline |
| watsonx / IBM Granite Small | ⚠️ **Attempted — unstable for this workload** | IAM + chat API fully implemented (`lib/providers/watsonx.ts`). Attempted against Granite Small: produced ScopingBriefs after multiple retries but selected duplicate/poor disciplines and the Compiler failed. Documented as attempted/limited. Not used for the recorded demo. |
| Dry-run | ✅ Always available | Fixture data only — clearly labeled "No LLM / Not real AI", never final demo proof |

## Selected Challenge Theme

**Wildcard Challenge — Build Intelligent Systems for the Future of Work.**

MetaForge is not one AI co-worker — it is a tool for *designing* reliable AI co-workers.
It supports future-of-work outcomes (plan, coordinate, decide, execute) by producing
better-scoped, risk-aware, auditable AI collaborators. The MeetingOps Copilot demo
shows a concrete future-of-work use case: turning unstructured meeting notes into
accountable, structured records that a team can act on.

## How IBM Bob Was Used

IBM Bob is the **primary development tool** and the core IBM technology used throughout this project.

| Milestone | Bob Mode | What Bob Did |
|-----------|----------|--------------|
| M1 — Skeleton | Plan → Agent | Ingested CHP v1.3, produced execution plan, scaffolded Next.js app, provider interface, taxonomy pipeline, smoke routes, .gitignore, .env.template |
| M2 — Core | Plan → Agent | Zod schemas, Scoper/Dialect/Compiler domain logic, API routes, Intake form, Forge stepper, CompiledPromptViewer, Markdown export |
| M2.5 — Source Integration | Agent | Reviewed Station 1 scoper source (private), adapted public scoper template with operational contribution framing and discipline relationship awareness |
| M3.0 — Provider Spike | Agent | Implemented real Poe `.call()`, `resolveModel()` utility, documented watsonx IBM API shape, provider-status diagnostic endpoint |
| M3 — Features | Agent | Full Test Bench with per-message metadata, Export page, ProviderSelector, Reset Demo nav button, /api/llm model resolution fix |
| M3.5 — Templates | Agent | PIPEFORGE pipeline template (M1–M7 stages, CROWN, config dials, self-audit, invocation), Lumina symbolic persona template (14 sections, competence maps, metacog strategies), Compile Diagnostics panel, dialect override bug fix, full 2,553-entry taxonomy |
| M4 — Polish | Agent | README, BOB_LOG, demo script, checklist, screenshot inventory |
| watsonx Integration | Agent | Implemented full IAM token exchange + watsonx chat API (`/ml/v1/text/chat`), relevance-based taxonomy shortlist (2,553→120 entries), structured error diagnostics. Granite Small attempted — unstable for full flow; Poe confirmed as final demo runtime. |

See [`docs/bob/BOB_LOG.md`](docs/bob/BOB_LOG.md) for full milestone evidence (13–14 entries).
Screenshots in [`docs/bob/screenshots/`](docs/bob/screenshots/).

## Setup

**Requirements:** Node.js (active LTS), npm.

```bash
# 1. Clone the repo
git clone <repo-url>
cd metaforge

# 2. Install dependencies
npm install

# 3. Copy the environment template and add your credentials
cp .env.template .env.local
# Edit .env.local — add POE_API_KEY at minimum for real LLM calls.
# Never commit .env.local — it is gitignored.

# 4. Build the taxonomy index (required on first run)
npm run build:taxonomy
# Expect: Source entries: 2553, Index entries: 2553, Errors: 0

# 5. Start the dev server
npm run dev
# Open http://localhost:3000
```

**To run without API credentials:** leave `.env.local` as-is. The app runs in dry-run mode with fixture data for the MeetingOps demo path. All UI features work; outputs are clearly labeled "No LLM / Not real AI."

## Environment Variables

Copy `.env.template` to `.env.local` and fill in your values. Never commit `.env.local`.

| Variable | Required for real calls | Description |
|----------|------------------------|-------------|
| `DEFAULT_PROVIDER` | No | Active provider: `poe` \| `watsonx` \| `dry_run`. Auto-selects first configured provider if unset. |
| `POE_API_KEY` | Yes (Poe) | Poe API key |
| `POE_BASE_URL` | Yes (Poe) | Poe API base URL — `https://api.poe.com/v1` |
| `MODEL_NAME` | No | General model fallback (e.g. `Claude-Opus-4.8`) |
| `POE_MODEL_SCOPER` | No | Override model for Scoper calls |
| `POE_MODEL_COMPILER` | No | Override model for Compiler calls |
| `POE_MODEL_TESTBENCH` | No | Override model for Test Bench |
| `WATSONX_API_KEY` | Yes (watsonx) | IBM watsonx API key — OPEN/PENDING |
| `WATSONX_PROJECT_ID` | Yes (watsonx) | watsonx project ID |
| `WATSONX_URL` | Yes (watsonx) | watsonx endpoint URL |
| `WATSONX_AUTH_URL` | Yes (watsonx) | watsonx IAM auth URL |
| `WATSONX_MODEL_ID` | Yes (watsonx) | Granite model ID |
| `NEXT_PUBLIC_APP_NAME` | No | App display name (default: `MetaForge`) |
| `NEXT_PUBLIC_DEMO_MODE` | No | Enable demo mode (default: `true`) |

## Demo Path

**Prerequisites:** dev server running, `.env.local` has `POE_API_KEY`, taxonomy built.

**Full LaunchOps War Room Copilot demo:**

1. Click **Reset Demo** in the top navigation to clear any previous session.
2. Go to **Intake** (`/intake`).
3. Click **Load LaunchOps War Room Demo** — fills all fields with the LaunchOps seed.
4. Click **Submit** — the Scoper agent calls Poe with the 2,553-entry taxonomy index and returns a structured brief.
5. **Scope Review** — inspect the selected disciplines (Project Management, Operations & Productivity, Decision Science, Risk Management, etc.), stakes tier, assumptions, and open questions.
6. Click **Continue to Prompt Type →** — Pipeline is recommended for this coordination bot.
7. Click **Compile →** — the Compiler agent calls Poe with the full entries for selected disciplines and produces a PIPEFORGE-style pipeline system prompt.
8. **Blueprint Ready** — inspect the compiled system prompt. Open **Compile Diagnostics** to confirm: provider, model, prompt type, taxonomy counts, selected discipline names, template hash.
9. Click **Test this AI worker →** to go to the Test Bench.
10. **Test Bench** — click a sample input card (e.g. "We're launching an AI study planner in 3 weeks…") or type your own launch notes, then click **Send**.
11. Inspect the response — it should follow the pipeline's structured output (critical path, 48-hour sprint, blockers, risks). The metadata footer shows: `poe · gpt-4.1-nano · [timestamp] · v0.1 · real_llm`.
12. Click **Export →** to download the blueprint as Markdown or JSON.

**To test Persona prompt type:** In step 6, click **Override recommendation ▼**, select **Persona**, and click **Compile with Override →**.

## Known Limitations

> **Provider behavior warning:** "Provider behavior varies by model. MetaForge generates portable AI-worker blueprints and lets users test them against selected runtime models; it does not guarantee identical behavior across providers."

- v1 is local-first with no cloud database, auth, or public deployment requirement.
- Real LLM calls require configured provider credentials in `.env.local`.
- **Poe (gpt-4.1-nano) is the confirmed final demo runtime.** Full Scoper/Compiler/Test Bench pipeline works reliably.
- **watsonx/Granite:** The watsonx integration is fully implemented — IAM token exchange, `/ml/v1/text/chat` endpoint, taxonomy shortlist prefilter. Attempted against IBM Granite Small: the model was unstable for the full structured-output prompt generation workload (required multiple retries for ScopingBrief, produced duplicate/poor discipline selections, Compiler failed). Documented as attempted/limited. IBM Bob remains the primary IBM technology used.
- The Scoper uses a relevance-scored shortlist of 120 taxonomy entries (from 2,553) to stay within model context limits.
- Taxonomy selection is heuristic; the Scoper may need prompt guidance for highly unusual or interdisciplinary concepts.
- Dry-run provider uses fixture data only — it is for UI testing and must never be used as final demo proof.
- No Poe-specific rate-limit handling beyond error display; back off manually if rate-limited.

## Public / Private Prompt IP

The public repository contains **adapted runtime templates** only:
- `lib/prompts/templates/scoper.prompt.md` — adapted from user source material
- `lib/prompts/templates/compiler-pipeline.prompt.md` — adapted PIPEFORGE architecture
- `lib/prompts/templates/compiler-persona.prompt.md` — adapted Lumina architecture

Raw source prompt files are private IP stored locally under `/private/` (gitignored, never committed). See `.gitignore`.

## Judging Criteria Alignment

| Criterion | MetaForge Evidence |
|-----------|-------------------|
| **Technical Execution** | Real LLM calls via Poe (confirmed, final demo runtime); two compiler dialects (PIPEFORGE pipeline-method + Lumina symbolic persona); 2,553-entry discipline taxonomy with two-stage loading and relevance-based shortlist; live Test Bench with per-message provider/model/timestamp/run_type metadata; MD + JSON export; full Next.js + TypeScript app with clean provider abstraction; watsonx chat API implemented and attempted |
| **Innovation** | Meta-tool that builds AI co-workers rather than being one — productizes the prompt-engineering workflow itself; two structurally distinct dialects producing radically different outputs from the same scoping brief; auditable pipeline-method prompts with self-audit stages, config dials, and honesty notes |
| **Feasibility** | Local-first, no auth/cloud DB/deployment required; `npm install && npm run build:taxonomy && npm run dev` from fresh clone; scoped v1 boundary honored (no fine-tuning, no embeddings, no marketplace) |
| **Challenge Fit** | Wildcard future-of-work — directly addresses the gap between "vague chatbot" and "reliable, scoped AI co-worker"; MeetingOps Copilot is a concrete future-of-work demo (meeting notes → decisions/actions/risks/owners) |
| **Real-World Impact** | Teams using MetaForge-generated prompts get AI co-workers with explicit guardrails, stated assumptions, self-audit stages, and defined output formats — making AI collaboration more reliable and less opaque |

---

*Built with IBM Bob (primary development tool) — AI Builders Challenge 2026.*
