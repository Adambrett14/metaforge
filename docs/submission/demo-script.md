# Demo Script — MeetingOps Copilot

**Target length:** ≤ 3 minutes (180 seconds)
**Status:** M4 FINAL
**Provider:** Poe — Claude-Opus-4.8 (confirmed live runtime for the recorded demo)
**IBM technology:** IBM Bob was the primary development tool used throughout the build.
**watsonx/Granite:** Integration implemented and attempted. Granite Small was unstable for the
full Scoper/Compiler flow. Poe is the final demo runtime. Do not use watsonx in the recorded demo.

---

## Pre-Recording Checklist

- [ ] Dev server running: `npm run dev` at `http://localhost:3000`
- [ ] `.env.local` has `POE_API_KEY` and `POE_BASE_URL`
- [ ] Browser dev tools closed
- [ ] No terminal with env vars visible in frame
- [ ] Reset Demo clicked — session is clean
- [ ] Browser zoomed to a readable level (125% recommended for recording)
- [ ] `docs/bob/BOB_LOG.md` open in a second tab (for IBM Bob evidence shot)
- [ ] Screen recorder running, audio checked

---

## Full Script

### [0:00 – 0:20] Problem + Product

**[SCREEN]** Landing page (`/`) — MetaForge title and tagline visible.

**[NARRATION]**
> "Teams build AI assistants from one vague paragraph of instructions.
> The bot drifts, hallucinates authority, and nobody can explain what it
> was supposed to do. MetaForge fixes that. It's a studio for designing
> AI co-workers — structured, auditable, exportable."

**[ACTION]** Stay on landing page. Click **Intake** in the nav.

---

### [0:20 – 1:05] MeetingOps Seed + Scoper

**[SCREEN]** Intake page (`/intake`) — empty form.

**[NARRATION]**
> "Our demo is MeetingOps Copilot — an AI worker that turns messy
> meeting notes into structured decisions, actions, risks, and owners.
> One click to load the demo seed."

**[ACTION]** Click **Load MeetingOps Copilot Demo** — form fills.

**[NARRATION]**
> "All fields populate: concept, users, constraints, risk notes.
> Submit — and the Scoper agent calls a real LLM with the discipline
> taxonomy index. Two thousand five hundred and fifty-three disciplines."

**[ACTION]** Click **Submit**. Wait for Scope Review to load (real Poe call — ~5–10 seconds).

---

### [1:05 – 1:35] Scope Review + Disciplines

**[SCREEN]** Scope Review — discipline cards, stakes tier, provider badge.

**[NARRATION]**
> "The Scoper returned a structured brief. It selected Meeting
> Facilitation, Decision Science, Organizational Communication,
> and Operations — each with a reason and a contribution to the bot.
> Tier 2 stakes: team-level operational risk. These disciplines shape
> what the Compiler will build."

**[ACTION]** Scroll to show discipline cards briefly. Point at stakes badge.

**[NARRATION]**
> "Continue to dialect — the Scoper recommends Pipeline/Instruction
> for a workflow tool. That's the PIPEFORGE dialect. Accept."

**[ACTION]** Click **Continue to Dialect →**. Click **Compile →**.

---

### [1:35 – 2:10] Compile + Blueprint Ready + Diagnostics

**[SCREEN]** Compiling spinner → Blueprint Ready.

**[NARRATION]**
> "The Compiler calls the real LLM — Poe, Claude-Opus-4.8 — with only
> the selected discipline entries. Not the full taxonomy. It builds a
> PIPEFORGE pipeline system prompt: box header, seven named stages,
> a crown stage, config dials, hard constraints, self-audit, invocation."

**[ACTION]** Scroll through the compiled system prompt briefly to show structure.

**[NARRATION]**
> "Let me open the diagnostics panel — this confirms everything."

**[ACTION]** Click **Compile Diagnostics** collapsible to expand it.

**[NARRATION]**
> "Provider: Poe. Model: Claude-Opus-4.8. Run type: real LLM.
> Requested dialect: pipeline. Effective dialect: pipeline.
> Taxonomy source: two thousand five hundred fifty-three entries.
> Template: compiler-pipeline — hash confirmed."

**[ACTION]** Let diagnostics panel sit visible for 3 seconds, then click **Test this AI worker →**.

---

### [2:10 – 2:45] Test Bench — Live Call

**[SCREEN]** Test Bench — compiled prompt loaded, Poe selected, empty chat.

**[NARRATION]**
> "Test Bench loads the compiled system prompt as the AI worker's
> operating instruction. Real call. Let me send some meeting notes."

**[ACTION]** Type into the message box:
```
Meeting notes: Team agreed to ship feature X by Friday. Alice owns the API integration. Risk: third-party vendor API may not be stable. Follow-up: Bob to confirm vendor SLA by Wednesday.
```
Click **Send**.

**[NARRATION]** (while response loads)
> "The AI worker processes through its pipeline — intent, stakes,
> structured output."

**[SCREEN]** Response arrives with metadata footer visible.

**[NARRATION]**
> "There — decisions, actions, risks, owners. And the metadata footer:
> poe, Claude-Opus-4.8, timestamp, v0.1, real underscore llm.
> Verifiable. Auditable. Exportable."

**[ACTION]** Point at metadata footer briefly. Click **Export →**.

---

### [2:45 – 3:00] Export + IBM Bob Close

**[SCREEN]** Export page — blueprint and download buttons.

**[NARRATION]**
> "One click — full blueprint as Markdown or JSON. Self-contained.
> No secrets. Usable outside MetaForge."

**[ACTION]** Click **Download as Markdown** briefly to show the button. Switch to BOB_LOG tab.

**[NARRATION]**
> "Every step was built with IBM Bob — Plan mode for architecture,
> Agent mode for implementation and debugging. The BOB_LOG has
> fourteen milestone entries. MetaForge: design better AI co-workers."

**[SCREEN]** BOB_LOG.md open, entries visible. Fade or cut.

---

## Post-Recording Notes

- Render at 1080p minimum.
- Total target: ≤ 180 seconds. Trim the Scope Review scroll if over.
- Upload to YouTube or platform-required host — set to Public or Unlisted (whichever platform accepts).
- Confirm video link is publicly accessible before submitting.
- **Use Poe (Claude-Opus-4.8) for the recording.** Do not switch to watsonx/Granite for the demo —
  Granite Small was tested and was unstable for the full pipeline. The metadata footer should read
  `poe · Claude-Opus-4.8 · [timestamp] · v0.1 · real_llm`.
- Do not claim the demo is powered by watsonx or IBM Granite.
- IBM Bob narration (final segment) is the IBM technology story — this is accurate and strong.
- Do not show: API keys, .env.local contents, private prompt source, personal account details.
