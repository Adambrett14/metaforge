# Submission Checklist

**Status:** M4 FINAL — last updated 2026-08-16. Provider decision finalised.
All `[VERIFY]` items require human action against the official challenge platform before Aug 30.

**Provider decision (final):**
- IBM Bob = primary development tool and core IBM technology ✅
- Poe (Claude-Opus-4.8) = final working live LLM runtime for the recorded demo ✅
- watsonx/Granite Small = integration implemented and real calls attempted; Granite Small
  was unstable for the full Scoper/Compiler structured-output workload; documented as
  attempted/limited — not used for the recorded demo ✅
- Dry-run = UI testing only, never demo proof ✅

---

## Pre-Submission Checklist

### Eligibility
- [x] IBM SkillsBuild requirement complete (A4 — confirmed)
- [x] Solo build confirmed (A1)
- [x] Age 18+ confirmed (A2)
- [ ] Legal residency clause verified against Official Rules **[VERIFY with platform]**
- [x] Enrolled student status — personal eligibility details NOT published in repo (A3, A31)

### IBM Bob Evidence
- [x] IBM Bob activated 2026-08-08 (A24)
- [x] BOB_LOG.md has 13–14 milestone entries using real Bob mode labels (Plan / Agent)
- [x] BOB_LOG uses no fabricated entries, no secrets, no private prompt IP
- [ ] 5–8 sanitized screenshots captured and in `docs/bob/screenshots/` **[HUMAN ACTION]**
- [ ] Bobcoin usage verified in IBM Bob account **[VERIFY in account]**

### Technical
- [x] Public GitHub repo — confirm public before submitting **[HUMAN ACTION: set to public]**
- [x] README.md complete — no `<!-- TODO -->` markers, all sections present
- [x] README renders correctly on GitHub
- [x] No secrets in repo (`.env.local` not committed, `/private/` not committed)
- [x] No personal eligibility details in repo
- [x] No detector-evasion / AI-humanizer examples in public repo
- [x] No raw private prompt source in public repo (adapted templates only)
- [x] Scoper template adapted (M2.5 source integration pass) ✓
- [x] Compiler templates adapted — PIPEFORGE pipeline + Lumina symbolic persona (M3.5) ✓
- [x] Full taxonomy loaded — 2,553 entries, `npm run build:taxonomy` clean ✓
- [x] Intake form with LaunchOps seed button (MeetingOps seed retained for dry-run fixtures) ✓
- [x] Forge stepper: Scope → Prompt Type → Compile ✓
- [x] Prompt Type override works (setState async race fixed M3.5) ✓
- [x] CompiledPromptViewer with dry-run warning banner ✓
- [x] Compile Diagnostics panel: provider / model / dialect / taxonomy counts / template hash ✓
- [x] Export as Markdown + JSON ✓
- [x] Happy path (MeetingOps seed → Test Bench live chat) works ✓
- [x] Real Poe provider call (gemma-4-31b) produces output ✅ CONFIRMED — final demo runtime
- [x] watsonx / IBM Granite — Integration implemented; real calls attempted; Granite Small
      unstable for full flow. Documented as attempted/limited in README and BOB_LOG Entry 016.
      Poe is the final demo runtime. IBM Bob is the primary IBM technology claim. ✅
- [x] Provider/model/timestamp/prompt_version/run_type metadata visible on every Test Bench assistant message ✓
- [x] Dry-run labeled "No LLM / Not real AI" — amber badge on every dry_run message ✓
- [x] Export page: MD/JSON download + copy prompt + transcript if present ✓
- [x] Nav: Reset Demo button clears all session keys ✓
- [ ] App runs from fresh clone using README instructions **[HUMAN ACTION: test from clean directory]**
- [x] `npm run build` clean — zero TypeScript errors, 14 routes ✓
- [x] `npm run build:taxonomy` — 2,553/2,553 entries, 0 errors ✓
- [x] `git ls-files --error-unmatch private/` — not tracked ✓
- [x] `git ls-files --error-unmatch .env.local` — not tracked ✓

### Video
- [ ] Demo video recorded using `docs/submission/demo-script.md` **[HUMAN ACTION]**
- [ ] Video ≤ 3 minutes **[VERIFY platform limit]**
- [ ] Real Poe (gemma-4-31b) LLM call visible in video — Poe is the final demo runtime
- [ ] Provider/model metadata footer visible in video (`poe · gemma-4-31b · … · real_llm`)
- [ ] Compile Diagnostics panel visible briefly in video
- [ ] No account setup, no credentials, no private content on camera
- [ ] No fake outputs — dry-run must not be used as final demo proof
- [ ] Demo uses LaunchOps War Room seed — do not claim demo is powered by watsonx/Granite
- [ ] Video publicly accessible — URL obtained **[HUMAN ACTION]**

### Submission Page
- [ ] Submission page on challenge platform opened and filled **[HUMAN ACTION]**
- [ ] Project name: `MetaForge: AI Co-Worker Blueprint Studio`
- [ ] Challenge track: `Wildcard — Build Intelligent Systems for the Future of Work`
- [ ] IBM technologies listed: `IBM Bob (primary development tool)` — do NOT list watsonx as primary demo runtime
- [ ] GitHub repo URL confirmed public and pasted
- [ ] Video URL confirmed public and pasted
- [ ] Team type: Solo
- [ ] Submitted before Aug 30 (target) — Aug 31 is buffer only
- [ ] No July Wildcard conflict confirmed **[VERIFY]**

### Final [VERIFY] Items Before Submitting
- [ ] Exact submission deadline and timezone **[VERIFY on platform]**
- [ ] Maximum video length **[VERIFY on platform]**
- [ ] Submission page required fields **[VERIFY on platform]**
- [ ] Whether watsonx runtime is optional or required **[VERIFY Official Rules]** — watsonx integration is implemented and attempted; if rules require it, document limitation honestly
- [ ] Whether Poe as the live runtime is acceptable given watsonx instability **[VERIFY Official Rules]**
- [ ] Public deployment requirement — default assumption: local demo + public repo is sufficient **[VERIFY]**
- [ ] Challenge platform URL: https://aibuilderschallenge-bob.bemyapp.com/ **[VERIFY still active]**

---

## Final Verification Commands

Run these immediately before pushing to public and before recording:

```bash
# Taxonomy
npm run build:taxonomy
# Expect: Source entries: 2553, Index entries: 2553, Errors (skipped): 0

# Build
npm run build
# Expect: ✓ Compiled successfully, 14 routes, zero TypeScript errors

# Git safety
git ls-files --error-unmatch private/ 2>&1 || echo "GOOD — not tracked"
git ls-files --error-unmatch .env.local 2>&1 || echo "GOOD — not tracked"

# Content safety
grep -r "VERITAS\|detector.evasion\|humanizer" --include="*.md" --include="*.ts" --include="*.tsx" . 2>/dev/null | grep -v "private/"
# Expect: no output
```
