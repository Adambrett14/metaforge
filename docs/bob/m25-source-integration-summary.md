# M2.5 Source Integration — Public Summary

**Date:** 2026-08-08
**Milestone:** M2.5 Source Integration Checkpoint
**Status:** Planning complete. Template adaptation pending approval.

---

## What This Checkpoint Is

M2.5 is an optional improvement pass between M2_CORE and M3_FEATURES.
Its purpose is to:
- Organise private prompt-source documents locally.
- Review available source material for public-safe design patterns.
- Improve runtime templates where source-derived patterns add value.
- Keep raw source IP private and out of the public repo.

---

## Source File Status

| Private Source File | Status |
|--------------------|--------|
| Station 1 Scoper source | **Supplied locally.** Real content present. |
| Symbolic Persona Compiler source | Placeholder — awaiting user input. |
| Symbolic Persona Legend / KB | Placeholder — awaiting user input. |
| Pipeline / Instruction Compiler source | Placeholder — awaiting user input. |

All private source files reside under `/private/prompts/source/` which is
gitignored and will never be committed to the public repo.

---

## What Bob Reviewed

Bob reviewed the Station 1 Scoper source locally for public-safe design patterns.

The review was done under these constraints:
- No raw source text, private persona names, proprietary syntax, or internal
  framework identifiers are reproduced in any public file.
- Only distilled, non-verbatim design patterns may be applied.
- The full detailed analysis is stored in the private plans folder
  (`/private/plans/`) which is also gitignored.

---

## Patterns Identified for Scoper Template Improvement

The Station 1 source revealed three design patterns not yet reflected in the
current public reconstruction of `lib/prompts/templates/scoper.prompt.md`:

1. **Discipline-to-capability mapping** — Each selected discipline should state
   its specific operational contribution to the AI worker's behaviour, not just
   its topical category.

2. **Interdisciplinary synthesis instruction** — The Scoper should actively
   identify cross-discipline synergies and surface them, rather than treating
   disciplines as independent selections.

3. **Complementary relationship surfacing** — Non-obvious pairings between
   disciplines that create stronger combined capabilities should be noted in
   `open_questions` or `assumptions`.

These patterns will be applied to `lib/prompts/templates/scoper.prompt.md`
when the user approves M2.5 implementation. Raw source phrasing, persona
identity, and proprietary syntax will not appear in the public template.

---

## What Will Not Change in M2.5

- `lib/prompts/templates/compiler-pipeline.prompt.md` — awaiting source.
- `lib/prompts/templates/compiler-persona.prompt.md` — awaiting source.
- All M2 domain logic, schemas, API routes, and fixtures — working; not touched.
- The MeetingOps Copilot demo and dry-run fixture path — working; not touched.

---

## What Remains Private

All of the following remain in `/private/` (gitignored) and are never committed:

- Raw private source prompt files.
- The full M2.5 detailed analysis and pattern-extraction notes.
- Any private persona names, proprietary syntax, or internal framework identifiers.

---

## Compiler Source Files — Still Blocked

Template improvements for the two compiler dialects are blocked until the user
pastes real content into:

- `private/prompts/source/lumina-symbolic-compiler.md`
- `private/prompts/source/lumina-legend-kb.md`
- `private/prompts/source/pipeforge-pipeline-compiler.md`

This does not block M3. It is an improvement task for M2.5 or later.

---

## Next Steps

1. User approves M2.5 plan (stored privately).
2. Bob updates private file headers and `private/README-private.md`.
3. Bob adds the three extracted patterns to `lib/prompts/templates/scoper.prompt.md`.
4. `npm run build` confirms clean compile.
5. `git status` confirms no `/private/` files are tracked.
6. BOB_LOG Entry 009 added.
7. Optional: user pastes compiler source files to unblock compiler adaptation.
