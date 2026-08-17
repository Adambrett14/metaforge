# M4_POLISH+SUBMIT — Execution Plan

**Milestone:** M4_POLISH+SUBMIT
**Target:** Aug 30 (Aug 31 = buffer only)
**Status:** [ ] IN PROGRESS

## Top-Level Overview

M4 is documentation, evidence, and submission — zero new features.
All app code is frozen after M3.5. The goal is to make the public repo
judge-ready: a complete README, a polished BOB_LOG, a working checklist,
a timed demo script, a screenshot inventory, and a final hygiene pass
confirming nothing private was committed.

### M4 Scope Boundary
**IN:** README, BOB_LOG, checklist, demo-script, screenshot inventory,
repo hygiene check, submission-page walkthrough.
**NOT IN:** Any app code changes, architecture changes, /private/ edits,
watsonx implementation (remains OPEN/PENDING).

---

## Sub-Task 1 — Final README.md

**Intent:**
Fill the three `<!-- TODO M4 -->` gaps in the existing README and confirm
the rest is accurate and complete per CHP §8 DOCUMENTATION RULES.

**Expected Outcomes:**
- README has no `<!-- TODO -->` markers.
- All three gaps filled: AI Approach + Architecture, Demo Path, Judging
  Criteria Alignment.
- `[VERIFY]` tags on provider URLs/model IDs replaced with honest
  current state (Poe ✅ / watsonx OPEN).
- Provider variance warning verbatim from CHP is present.
- No secrets, no personal eligibility details, no private prompt IP.

**Todo List:**
1. Open `README.md`.
2. Fill `## AI Approach + Architecture` section:
   - Describe the two-stage flow: Intake → Scoper (taxonomy index, real LLM call) →
     Dialect recommendation → Compiler (selected full entries, PIPEFORGE or Lumina
     template) → CompiledPromptPackage → Test Bench → Export.
   - Note: 2,553-entry discipline taxonomy; two-stage loading (index for Scoper,
     full entries for Compiler only).
   - Note: provider abstraction (Poe ✅ live, watsonx OPEN, dry-run always labeled).
   - Remove or replace the `<!-- TODO M4: Complete this section. -->` marker.
3. Fill `## Demo Path` section with step-by-step instructions:
   - Prerequisites (npm install, .env.local from .env.template, npm run build:taxonomy).
   - Start dev server.
   - Full happy path: Load MeetingOps demo → Scope → Dialect → Compile →
     Compile Diagnostics panel → Test Bench → Export.
   - Remove or replace the `<!-- TODO M4: Complete with step-by-step... -->` marker.
4. Fill `## Judging Criteria Alignment` section with specific evidence:
   - Technical Execution: real LLM calls via Poe, PIPEFORGE + Lumina compiler
     templates, 2,553-entry taxonomy, Test Bench live chat, Export bundle.
   - Innovation: meta-tool that builds AI co-workers (not one fixed assistant),
     two-dialect compiler system, auditable pipeline-method prompts.
   - Feasibility: local-first, no auth/cloud DB, solo build, clean clone → run.
   - Challenge Fit: Wildcard future-of-work — designing reliable AI co-workers.
   - Real-World Impact: MeetingOps Copilot as concrete demo (notes → structured
     decisions/actions/risks/owners).
   - Remove or replace the `<!-- TODO M4: Expand with specific evidence... -->` marker.
5. Replace the three `[VERIFY]` provider placeholder lines with honest values:
   - Poe: `https://api.poe.com/v1` — confirmed working.
   - watsonx: OPEN — not yet provisioned; fallback is Poe.
   - Model: Claude-Opus-4.8 via Poe for development/demo.
6. Confirm the verbatim CHP provider variance warning is present:
   "Provider behavior varies by model. MetaForge generates portable AI-worker
   blueprints and lets users test them against selected runtime models; it does
   not guarantee identical behavior across providers."
7. Confirm the Public/Private Prompt IP section is accurate.
8. Confirm no personal eligibility details anywhere in the file.

**Relevant Context:**
- `README.md` lines 34, 110, 141 — the three TODO gaps.
- `README.md` lines 94, 98, 102 — [VERIFY] provider lines.
- CHP §8 DOCUMENTATION RULES — README section requirements.
- CHP §8 DOCUMENTATION RULES — Judging Criteria Alignment requirements.
- CHP §8 DOCUMENTATION RULES — verbatim provider warning.

**Status:** [ ] pending

---

## Sub-Task 2 — Final BOB_LOG.md

**Intent:**
Add two final entries (M4 documentation pass + final verification) to
reach 8–15 total entries. Confirm no fake retroactive entries, no secrets,
no private prompt IP. Confirm real Bob mode labels only.

**Expected Outcomes:**
- BOB_LOG has entries 001–014 (13 entries total — within 8–15 target).
- Entry 013 covers this M4 documentation session.
- Entry 014 covers final repo hygiene + submission readiness.
- Every entry uses Ask / Plan / Agent (real Bob UI labels).
- No secrets, no personal eligibility details, no raw private prompt IP.
- Bobcoin usage notes present on each entry (even if still [VERIFY]).
- Screenshot refs point to sanitized files that exist or will exist.

**Todo List:**
1. Add Entry 013 — M4 Documentation Pass:
   - Mode: Agent
   - Goal: Complete README.md (3 TODO sections), demo-script.md, checklist.md,
     BOB_LOG entries.
   - Input: Approved m4-polish-plan.md.
   - Files affected: README.md, docs/submission/demo-script.md,
     docs/submission/checklist.md, docs/bob/BOB_LOG.md.
   - Screenshot ref: `16-m4-readme-complete.png`.
2. Add Entry 014 — Final Repo Hygiene + Submission Readiness:
   - Mode: Agent
   - Goal: Final git safety checks, npm run build clean, taxonomy rebuilt,
     screenshot inventory complete, submission checklist all green.
   - Files affected: docs/bob/BOB_LOG.md, docs/submission/checklist.md.
   - Screenshot ref: `17-m4-final-build.png`.
3. Confirm entry count is 8–15 total (current: 12 entries + 2 = 14).
4. Confirm no entry contains API keys, private prompt source, or personal
   eligibility details.
5. Confirm no Bobcoin note claims a specific number unless verified.

**Relevant Context:**
- `docs/bob/BOB_LOG.md` — currently 12 entries (001–012, with some gaps filled by 009).
- CHP §5 M4 Task 2 — BOB_LOG requirements (8–15 entries, real mode names,
  no fabrication, no secrets).
- CHP A20, A21, A26 — log is milestone evidence, screenshots sanitized,
  mode labels from actual UI.

**Status:** [ ] pending

---

## Sub-Task 3 — Final demo-script.md

**Intent:**
Write the complete timed narration script for the ≤3-minute demo video.
Script must be usable by the user as a shot-by-shot guide — no ad-libbing
needed during recording.

**Expected Outcomes:**
- `docs/submission/demo-script.md` has a full narration script with timings.
- Each segment has: timestamp, screen state, spoken narration, what to click/show.
- Total: ≤ 3 minutes (180 seconds).
- Real Poe call used in Test Bench segment (not dry-run).
- Provider/model metadata visible on screen during Test Bench segment.
- Compile Diagnostics panel shown briefly (confirms taxonomy + dialect).
- No live account setup, no API keys shown, no fake outputs.
- MeetingOps Copilot is the demo throughout.
- IBM Bob mentioned as primary development tool.

**Todo List:**
1. Open `docs/submission/demo-script.md` and replace the M1 stub.
2. Write 6 timed segments following CHP §5 M4 Task 4 outline:
   - 0:00–0:20 Problem + product intro (spoken + landing page / intake).
   - 0:20–1:00 MeetingOps seed load + Scoper runs → Scope Review panel.
   - 1:00–1:30 Disciplines shown + Dialect recommendation accepted.
   - 1:30–2:05 Compile → Blueprint Ready → open Compile Diagnostics briefly.
   - 2:05–2:40 Export prompt + Test Bench live Poe call → response with metadata.
   - 2:40–3:00 IBM Bob/tech mention + close.
3. For each segment include:
   - `[SCREEN]` — what is visible.
   - `[NARRATION]` — exact or near-exact words.
   - `[ACTION]` — what to click or type.
4. Add a pre-recording checklist at the top:
   - Dev server running.
   - MeetingOps demo seed loaded (Reset Demo first).
   - Poe provider configured.
   - No sensitive env vars visible in terminal.
   - Browser dev tools closed.
   - BOB_LOG.md open in a second tab (for IBM Bob evidence segment).
5. Add a post-recording note: render at 1080p, ≤3 min, public link required.

**Relevant Context:**
- `docs/submission/demo-script.md` — currently 23 lines, stub.
- CHP §5 M4 Task 4 — exact 6-segment timing outline.
- CHP §8 CODING CONSTRAINTS — no fake outputs, provider metadata visible,
  dry-run must not be used as final demo proof.
- CHP §3 FEATURES MUST §7 Test Bench — provider/model/timestamp/prompt-version
  labels on every Test Bench run.

**Status:** [ ] pending

---

## Sub-Task 4 — Final docs/submission/checklist.md

**Intent:**
Update the checklist to reflect actual M3.5 completion, resolve all
items that are now verifiable, and flag the remaining true [VERIFY]
items that need human action before Aug 30.

**Expected Outcomes:**
- `docs/submission/checklist.md` updated to `Status: M4 FINAL`.
- Items completed through M3.5 checked off.
- `[VERIFY]` items are only those requiring platform lookup or human action.
- watsonx status is still honestly OPEN/PENDING.
- No checked items that haven't actually been done.

**Todo List:**
1. Open `docs/submission/checklist.md`.
2. Update Status line to `M4 FINAL`.
3. Check off items now complete:
   - IBM SkillsBuild requirement — COMPLETE (A4).
   - IBM Bob activated — COMPLETE (A24, 2026-08-08).
   - App makes real LLM calls (Poe ✅).
   - Compiler templates adapted (Entry 012).
   - Full taxonomy loaded (2,553 entries, Entry 013).
   - README complete (Sub-Task 1).
   - BOB_LOG 8–15 entries (Sub-Task 2).
   - Demo script written (Sub-Task 3).
   - .gitignore protects .env.local and /private/.
   - No private prompt IP in public repo.
   - No personal eligibility details in repo.
   - No VERITAS/detector-evasion content.
4. Mark items still requiring human action as `[ ] [HUMAN ACTION]`:
   - watsonx/Granite provisioning — OPEN.
   - Video recorded and public link obtained.
   - Submission page filled in on platform.
   - Final rules re-verification (deadline timezone, video length, eligibility).
   - GitHub repo set to public.
5. Keep all true [VERIFY] flags that depend on platform — do not fake them.
6. Add a timestamp of last update.

**Relevant Context:**
- `docs/submission/checklist.md` — currently 60 lines, `M2 IN PROGRESS`.
- Line 25: "Compiler templates adaptation pending" — resolved in Entry 012.
- Line 32: "watsonx OPEN/PENDING" — still true.
- Line 38: "Entry 011 pending screenshots" — still needs human screenshots.
- CHP §5 M4 Task 5 — checklist requirements.
- CHP A22 — all platform/deadline/rules claims are [VERIFY] until checked.

**Status:** [ ] pending

---

## Sub-Task 5 — Screenshot Inventory

**Intent:**
Produce a complete list of screenshots needed for BOB_LOG evidence,
map which ones already exist vs. need to be taken, and document how to
take each one safely (no keys, no private content visible).

**Expected Outcomes:**
- `docs/bob/screenshots/SCREENSHOT_INVENTORY.md` created.
- Every BOB_LOG screenshot ref mapped to: filename, status (taken/needed),
  what to show, what to avoid.
- User has a clear shot list to complete before video recording.

**Todo List:**
1. Create `docs/bob/screenshots/SCREENSHOT_INVENTORY.md`.
2. List all screenshot refs from BOB_LOG entries 001–014:
   - 01-plan-architecture.png — Plan mode session (needed).
   - 02-agent-skeleton.png — M1 skeleton implementation (needed).
   - 03-provider-debug.png — Poe smoke debug (needed).
   - 04-m1-watsonx-smoke.png — watsonx smoke (OPEN — skip or note pending).
   - 05-m2-plan.png — M2 plan session (needed).
   - 06-m2-domain-agent.png — M2 domain implementation (needed).
   - 07-m2-ui-agent.png — M2 UI implementation (needed).
   - 08-m2-pipeline-smoke.png — Dry-run pipeline in browser (needed).
   - 09-m25-source-integration.png — M2.5 scoper template (needed).
   - 10-m30-provider-spike.png — Poe real call in browser (needed).
   - 11-not-referenced — (skip).
   - 12-m3-test-bench-poe.png — Test Bench with Poe response + metadata (needed).
   - 13-m3-export-page.png — Export page (needed).
   - 14-m35-pipeline-template.png — PIPEFORGE blueprint ready (needed).
   - 15-m35-persona-template.png — Lumina blueprint ready (needed).
   - 16-m4-readme-complete.png — README in Bob Agent session (needed).
   - 17-m4-final-build.png — Final npm run build clean (needed).
3. For each "needed" screenshot add:
   - Exact URL or UI state.
   - What to show (Bob mode visible, or browser page, or terminal output).
   - What to blur/avoid (no API keys, no env vars, no private prompt content).
4. Note minimum viable set: 5–8 sanitized screenshots per CHP §5 M4 Task 3.
   Priority shots: Plan mode session, Agent mode implementation, Poe smoke
   result, Test Bench with real response + metadata footer, Export page,
   Compile Diagnostics panel open.

**Relevant Context:**
- `docs/bob/screenshots/` — currently only `.gitkeep`.
- CHP §5 M4 Task 3 — 5–8 sanitized screenshots.
- CHP A21 — screenshots prove meaningful planning/coding/debugging/documentation.
- CHP §8 PUBLIC REPO RULES — no keys, no private prompt source, no personal info.

**Status:** [ ] pending

---

## Sub-Task 6 — Final Git Safety + Repo Hygiene

**Intent:**
Run the complete public-repo hygiene checklist before pushing to public.
Verify nothing private is tracked, nothing is missing from .gitignore,
and the repo is clean enough for a judge to clone and run.

**Expected Outcomes:**
- `/private/` not tracked.
- `.env.local` not tracked.
- `taxonomy.index.json` present and committed (it's a build artifact the
  judge needs; it can be committed since it contains no private IP).
- `npm run build:taxonomy` + `npm run build` both clean from a cold state.
- No VERITAS, detector-evasion, or AI-humanizer content in any public file.
- `README.md` renders correctly on GitHub (no broken links, no raw HTML artifacts).

**Todo List:**
1. Run: `git ls-files --error-unmatch private/` → must error (not tracked).
2. Run: `git ls-files --error-unmatch .env.local` → must error (not tracked).
3. Run: `grep -r "VERITAS\|detector.evasion\|humanizer\|ANIMA.FORGE" --include="*.md" --include="*.ts" --include="*.tsx" .` (excluding /private/) → must produce no matches in public files.
4. Run: `grep -r "api_key\|API_KEY\|sk-" --include="*.ts" --include="*.tsx" --include="*.md" . | grep -v ".env.template" | grep -v "BOB_LOG"` → must be empty or only template placeholder lines.
5. Confirm `data/taxonomy/taxonomy.index.json` exists and is staged for commit (judges need it; it contains no IP).
6. Confirm `data/taxonomy/disciplines.source.json` is staged (it is the public taxonomy; confirm with user whether full 2,553-entry file is intentionally public or should be replaced with a sample).
7. Run: `npm run build` → clean.
8. Run: `npm run build:taxonomy` → 2,553 entries, 0 errors.
9. Scan README.md for any broken markdown links or unclosed HTML comments.
10. Confirm `.env.template` has no real values — only placeholder text.

**Relevant Context:**
- CHP §8 PUBLIC REPO RULES — exact list of what must not be committed.
- CHP §3 GITIGNORE REQUIREMENT — `.env.local`, `/private/`.
- `data/taxonomy/disciplines.source.json` — 2,553 entries; whether this
  is user IP that should be replaced with a sample for the public repo
  is an open question (OQ14). Raise with user before publishing.
- `.env.template` — should have no real values.

**Status:** [ ] pending

---

## Sub-Task 7 — Final Submission-Page Checklist

**Intent:**
Document exactly what the user needs to fill in on the competition
submission page, so no field is missed under deadline pressure.

**Expected Outcomes:**
- `docs/submission/checklist.md` has a "Submission Page" section that
  lists every expected field with guidance on what to enter.
- User knows exactly what to prepare before opening the submission form.

**Todo List:**
1. Add or update the "Submission Page" section in `docs/submission/checklist.md`:
   - Project name: MetaForge: AI Co-Worker Blueprint Studio
   - One-sentence description (prepare 280-char version).
   - GitHub repo URL (confirm public before submitting).
   - Video link (YouTube / Vimeo / platform — confirm public before submitting).
   - Team type: Solo.
   - Challenge track: Wildcard — Build Intelligent Systems for the Future of Work.
   - IBM technologies used: IBM Bob (primary development tool).
   - Any other required platform fields [VERIFY on submission page].
2. Prepare the 280-character product description:
   "MetaForge turns rough AI-worker ideas into structured, auditable,
   exportable system prompts. Intake → Scoper → Dialect → Compiler →
   Test Bench. Built with IBM Bob. Powered by a 2,553-entry discipline
   taxonomy. MeetingOps Copilot is the flagship demo."
   (Adjust to actual character limit [VERIFY].)
3. Confirm the submission page URL and deadline timezone [VERIFY].
4. Note: do not include personal eligibility details in the repo or
   public submission description.

**Relevant Context:**
- CHP §9 OQ1 — final rules re-verification sweep before submission.
- CHP §5 M4 Task 10 — complete challenge submission page by Aug 30.
- CHP A31 — no personal eligibility details in repo.
- Challenge platform: https://aibuilderschallenge-bob.bemyapp.com/ [VERIFY].

**Status:** [ ] pending

---

## Allowed Claims (What to Say)

These are accurate and evidenced:

- MetaForge is a local-first Next.js + TypeScript web app.
- It turns rough AI-worker ideas into structured, auditable, exportable system prompts.
- It uses a 2,553-entry discipline taxonomy with two-stage loading (index for Scoper,
  full entries for Compiler only — never the full 74KB per call).
- It makes real LLM calls via Poe (Claude-Opus-4.8, confirmed working).
- The Scoper, Compiler, Test Bench, and Export all use a real provider call path.
- Two compiler dialects: PIPEFORGE pipeline-method and Lumina symbolic persona.
- Dry-run mode exists and is clearly labeled "No LLM / Not real AI" everywhere.
- IBM Bob was the primary development tool across all milestones (M1–M4).
- BOB_LOG.md documents the Bob usage with 13–14 milestone entries.
- MeetingOps Copilot is the flagship future-of-work demo.
- Export produces Markdown and JSON bundles with no secrets.
- All provider metadata (provider/model/timestamp/prompt_version/run_type) is
  visible on every Test Bench response.

## Disallowed Claims (What NOT to Say)

These are false, unproven, or contest-risky:

- Do NOT claim watsonx/Granite works — provisioning is OPEN/PENDING.
- Do NOT claim IBM Cloud credentials exist or were tested successfully.
- Do NOT claim the taxonomy is private or proprietary — it is the public source file.
- Do NOT claim prompt outputs are identical across providers or models.
- Do NOT claim Poe is an IBM product or IBM-endorsed runtime.
- Do NOT include VERITAS, detector-evasion, or AI-humanizer content anywhere public.
- Do NOT include personal school name, student ID, or legal residency details in the repo.
- Do NOT claim the dry-run output is real AI.
- Do NOT invent Bob usage that didn't happen.
- Do NOT claim screenshots show watsonx if they show Poe.
- Do NOT claim a specific number of Bobcoins unless verified in the account.

---

## Final Local Verification Commands

Run these in order before pushing to public and before recording video:

```bash
# 1. Taxonomy
npm run build:taxonomy
# Expect: Source entries: 2553, Index entries: 2553, Errors: 0

# 2. Build
npm run build
# Expect: ✓ Compiled successfully, 14 routes, zero TypeScript errors

# 3. Git safety
git ls-files --error-unmatch private/ 2>&1 || echo "GOOD — /private/ not tracked"
git ls-files --error-unmatch .env.local 2>&1 || echo "GOOD — .env.local not tracked"

# 4. Content safety
grep -r "VERITAS\|detector.evasion\|humanizer" --include="*.md" --include="*.ts" --include="*.tsx" . 2>/dev/null | grep -v "private/"
# Expect: no output

grep -rn "api_key\s*=\s*['\"][^'\"]\|sk-[A-Za-z0-9]" --include="*.ts" --include="*.tsx" --include="*.md" .
# Expect: no output (only placeholder lines in .env.template)

# 5. Dev server smoke
npm run dev
# Then: open http://localhost:3000 and run the full MeetingOps happy path
```

---

## Final Browser Test Path

```
Reset Demo (Nav button)
→ Load MeetingOps Copilot Demo (seed button)
→ Submit (triggers real Scoper call via Poe)
→ Scope Review: confirm discipline cards, stakes tier
→ Continue to Dialect → accept pipeline_instruction recommendation
→ Compile → (triggers real Compiler call via Poe)
→ Blueprint Ready:
    → confirm system prompt has PIPEFORGE structure
    → open Compile Diagnostics: confirm provider=poe, requested=pipeline, effective=pipeline,
      taxonomy source=2553, selected disciplines listed
    → Copy prompt
→ Test this AI worker →
→ Test Bench:
    → confirm provider selector shows Poe selected
    → type: "Meeting notes: Team agreed to ship feature X by Friday. Owner: Alice. Risk: dependency on third-party API."
    → Send (triggers real Poe call)
    → confirm response has decisions/actions/risks structure
    → confirm metadata footer: poe · Claude-Opus-4.8 · [timestamp] · v0.1 · real_llm
→ Export →
    → confirm blueprint visible
    → Download as Markdown
    → Download as JSON
    → confirm no secrets in either file
```

---

## M4 Definition of Done

All of the following must be true before marking M4 complete:

- [ ] README.md has no `<!-- TODO -->` markers, no [VERIFY] provider placeholders,
      and includes all CHP §8 required sections with real evidence.
- [ ] BOB_LOG.md has 13–14 entries using real Bob mode labels, no secrets,
      no fabrication.
- [ ] demo-script.md has a complete timed script ≤3 minutes.
- [ ] checklist.md is updated to M4 FINAL with all completeable items checked.
- [ ] SCREENSHOT_INVENTORY.md exists with the full shot list.
- [ ] `npm run build:taxonomy` → 2,553 entries, 0 errors.
- [ ] `npm run build` → clean, zero TypeScript errors.
- [ ] `git ls-files --error-unmatch private/` → fails (not tracked).
- [ ] `git ls-files --error-unmatch .env.local` → fails (not tracked).
- [ ] No VERITAS/detector-evasion/humanizer content in any public file.
- [ ] No personal eligibility details in any public file.
- [ ] No real API keys in any committed file.
- [ ] Full browser test path passes end-to-end with real Poe calls.
- [ ] `taxonomy.index.json` is committed (judges need it to run the app).
- [ ] `.env.template` has no real values.
- [ ] Taxonomy publication decision made (full 2,553 entries public, or sample only).
- [ ] GitHub repo set to public.
- [ ] Demo video recorded, ≤3 minutes, provider metadata visible, no fake outputs.
- [ ] Video is publicly accessible via link.
- [ ] Submission page on platform filled in and submitted by Aug 30.

---

## Agent-Mode Execution Prompt

Use this exact prompt when switching to Agent mode to execute Sub-Tasks 1–5:

```
Execute M4_POLISH+SUBMIT documentation tasks per m4-polish-plan.md.

Work through Sub-Tasks 1–5 in order. After each sub-task, confirm
npm run build is clean and no private content has been introduced.

Rules that override everything:
- Do not touch /private/.
- Do not expose .env.local or API keys.
- Do not add watsonx success claims (status: OPEN/PENDING).
- Do not add personal eligibility details.
- Do not add VERITAS, detector-evasion, or AI-humanizer content.
- Do not invent BOB_LOG entries that did not happen.
- Do not change any app code (app/, lib/, components/, data/, scripts/).
- Use real Bob mode labels: Ask / Plan / Agent.

Sub-Task 1: Fill README.md — complete the 3 TODO sections (AI Approach,
Demo Path, Judging Criteria), replace [VERIFY] provider lines with honest
current state (Poe live, watsonx OPEN), confirm verbatim provider warning.

Sub-Task 2: Add BOB_LOG entries 013 (M4 docs pass) and 014 (final hygiene),
reaching 13–14 total entries. No fabrication. No secrets.

Sub-Task 3: Write complete timed demo-script.md (≤3 min, 6 segments,
narration + screen state + actions). Real Poe call in Test Bench segment.
Provider metadata visible. No fake outputs.

Sub-Task 4: Update checklist.md to M4 FINAL — check off completed items,
mark human-action items clearly, keep true [VERIFY] flags for platform items.

Sub-Task 5: Create docs/bob/screenshots/SCREENSHOT_INVENTORY.md with
the full shot list for all 17 BOB_LOG screenshot refs.

After each sub-task: confirm no secrets introduced, npm run build clean.
After all sub-tasks: run the final verification commands from the plan.
Report: files changed, final entry count, build result, git safety result.
```
