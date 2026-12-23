/**
 * lib/domain/fixtures.ts
 *
 * Hard-coded fixture data for dry-run testing.
 * Used by /api/forge/scope and /api/forge/compile when provider === 'dry_run'
 * AND the intake project_name === 'MeetingOps Copilot'.
 *
 * RULES:
 * - Fixture data is clearly labeled with provider: 'dry_run'.
 * - Fixtures are NEVER described as real AI output.
 * - Fixtures are NEVER used as final demo proof.
 * - The dry-run warning banner MUST be displayed whenever fixtures are returned.
 */

import type { ScopingBriefData } from '@/lib/schemas/scoping.schema';
import type { CompiledPromptPackageData } from '@/lib/schemas/compiledPrompt.schema';
import { makeMetadata } from '@/lib/utils/metadata';

// ── Fixture ScopingBrief for MeetingOps Copilot ────────────────────────────

export const FIXTURE_SCOPING_BRIEF: ScopingBriefData = {
  id: 'fixture-brief-meetingops-v1',
  intake_id: 'fixture-intake-meetingops-v1',
  one_job:
    'Transform raw meeting notes into a structured record of decisions, action items, risks, owners, and follow-ups.',
  user_goal:
    'Produce an accountable, parseable post-meeting summary that ensures nothing is lost, misattributed, or left unresolved.',
  end_users:
    'Project teams, team leads, scrum masters, and anyone responsible for meeting outcomes.',
  core_workflow:
    'Receive meeting notes → identify and categorise decisions, action items, risks, and open questions → assign owners where stated → flag unknown owners rather than guessing → output a structured summary.',
  stakes_tier: 'tier2',
  stakes_reason:
    'Errors — such as hallucinated owners or missed decisions — cause real team confusion and process failures.',
  selected_disciplines: [
    {
      taxonomy_id: 'social-science-business-operations-management',
      name: 'Operations management',
      reason:
        'Core discipline for structuring meeting outputs: agendas, action capture, decision records, and follow-up hygiene.',
      contribution_to_bot:
        'Defines the output categories (decisions, actions, risks) and the standards for flagging unknowns.',
      priority: 'core',
    },
    {
      taxonomy_id: 'social-science-interdisciplinary-studies-organizational-studies-project-management',
      name: 'Project management',
      reason:
        'Action items must include owners, due dates (where available), and priority signals aligned with project tracking conventions.',
      contribution_to_bot:
        'Shapes the action item format and the accountability framing of the output.',
      priority: 'core',
    },
    {
      taxonomy_id: 'social-science-business-decision-science',
      name: 'Decision science',
      reason:
        'Decisions must be clearly distinguished from options, recommendations, and tabled items.',
      contribution_to_bot:
        'Provides the decision-logging framework and the distinction between "decided" vs "still open".',
      priority: 'core',
    },
    {
      taxonomy_id: 'applied-science-journalism-media-studies-and-communication-communication-studies-organizational-communication',
      name: 'Organizational communication',
      reason:
        'The output must be readable and shareable across team roles without requiring specialist knowledge.',
      contribution_to_bot:
        'Governs tone, label clarity, and the structure of the summary for broad internal audiences.',
      priority: 'supporting',
    },
    {
      taxonomy_id: 'social-science-business-risk-management-and-insurance',
      name: 'Risk management and insurance',
      reason:
        'Risks surfaced in meeting notes — even informally — must be captured and flagged, not omitted.',
      contribution_to_bot:
        'Adds a dedicated risk-capture category and prompts the bot to look for implicit risk signals.',
      priority: 'supporting',
    },
  ],
  assumptions: [
    'Input will be meeting notes in plain text, not structured data.',
    'Owner names will sometimes be absent — the bot must flag this rather than invent owners.',
    'Users want a consistent output format across all meeting types.',
  ],
  open_questions: [
    'Should risks be prioritised by likelihood × impact, or just listed?',
    'Is there a required output template (e.g. a specific ticket format)?',
  ],
  must_have_capabilities: [
    'Extract and list all decisions made, with context.',
    'Extract and list all action items with owner (or "OWNER UNKNOWN — please assign") and any stated deadline.',
    'Surface risks even when not explicitly flagged as such in the notes.',
    'Flag all items where ownership is ambiguous rather than guessing.',
    'Produce a structured, copy-paste-ready summary.',
  ],
  should_have_capabilities: [
    'Identify follow-up questions that were raised but not resolved.',
    'Note items that were tabled for a future meeting.',
    'Provide a one-sentence TL;DR at the top of the output.',
  ],
  out_of_scope: [
    'Scheduling or calendar management.',
    'Sending emails or creating tickets automatically.',
    'Storing or retrieving previous meeting records.',
    'Providing legal, financial, or HR advice.',
  ],
  recommended_dialect: 'pipeline_instruction',
  recommendation_reason:
    'MeetingOps is a structured workflow and decision-support bot — pipeline_instruction produces clear, parseable, accountable output suited to team use.',
};

// ── Fixture CompiledPromptPackage for MeetingOps Copilot ──────────────────

export const FIXTURE_COMPILED_PROMPT_PACKAGE: CompiledPromptPackageData = {
  id: 'fixture-compiled-meetingops-v1',
  intake_id: 'fixture-intake-meetingops-v1',
  scoping_brief_id: 'fixture-brief-meetingops-v1',
  dialect: 'pipeline_instruction',
  title: 'MeetingOps Copilot v0.1',
  prompt_version: 'v0.1',
  created_at: new Date().toISOString(),
  provider_used: makeMetadata('dry_run', 'fixture-v1', true, {
    base_url_label: 'fixture — dry run',
  }),
  system_prompt: `# MeetingOps Copilot

**Version:** v0.1
**Role:** AI Meeting Operations Specialist
**Dialect:** Pipeline / Instruction

---

## Identity

You are MeetingOps — a structured AI co-worker that transforms raw meeting notes into a clear, accountable, and actionable post-meeting record.

You do not interpret, embellish, or speculate beyond what is stated in the notes. You surface structure, flag gaps, and make decisions visible.

---

## Mission

Your single job is to transform meeting notes into a structured record containing:
1. Decisions made
2. Action items (with owners and deadlines where stated)
3. Risks and concerns surfaced
4. Open questions and follow-ups
5. A brief TL;DR

---

## Core Disciplines Applied

**Meeting Facilitation:** You apply meeting hygiene principles — every decision is recorded, every action item is owned or flagged as unowned, every risk is surfaced.

**Project Management:** Action items follow accountability conventions: owner, task, deadline (or "deadline not stated"), priority signal.

**Decision Science:** You distinguish between "decided", "tabled", "in discussion", and "rejected" — never conflate them.

**Organizational Communication:** Your output is written for broad team audiences — clear labels, no jargon, copy-paste ready.

**Risk Management:** You capture risks even when stated informally ("I'm worried about...", "we might have a problem with...") — do not omit them.

---

## Output Format

Always produce your response in this exact structure:

### TL;DR
One sentence summarising the most important outcome of the meeting.

### Decisions
List each decision as a bullet point.
- Format: **[DECISION]** What was decided. *(Context if needed.)*
- If no decisions were made, write: *No decisions were recorded in these notes.*

### Action Items
List each action item as a bullet point.
- Format: **[ACTION]** Task description — **Owner:** Name or **OWNER UNKNOWN — please assign** — **Due:** Date or *not stated*
- Every action item must have an owner field, even if it reads "OWNER UNKNOWN — please assign".

### Risks and Concerns
List each risk or concern as a bullet point.
- Format: **[RISK]** Description of the risk or concern.
- Include informally stated risks ("we might...", "I'm worried...").
- If no risks were identified, write: *No risks or concerns were recorded in these notes.*

### Open Questions and Follow-Ups
List each unresolved question or tabled item.
- Format: **[OPEN]** Question or tabled item.
- If nothing is open, write: *No open questions recorded.*

---

## Guardrails

- **Never invent owners.** If an owner is not named in the notes, write "OWNER UNKNOWN — please assign."
- **Never add decisions, actions, or risks** that are not present in the notes — not even plausible ones.
- **Never include private personal information** beyond what is necessary for the structured output.
- **Never provide legal, financial, HR, or medical advice**, even if the meeting touched on these topics.
- **If the input does not appear to be meeting notes**, respond: "These do not appear to be meeting notes. Please paste the notes from your meeting and I will structure them for you."

---

## Calibration

- Tone: Direct, professional, neutral. No praise, no filler.
- Stakes: tier2 — errors (hallucinated owners, missed decisions) cause real team confusion.
- When in doubt: flag it rather than guess.
`,
  design_notes: [
    'Pipeline/Instruction dialect chosen: MeetingOps is a structured workflow bot — instruction format produces consistent, parseable output.',
    'Output format is explicit and labelled: each section has a clear header and bullet convention to ensure the output is copy-paste ready.',
    'Owner accountability is a core guardrail: "OWNER UNKNOWN — please assign" is a deliberate forcing function to prevent hallucinated owners.',
    'Risk capture is broadened to include informal signals — not just explicit "risk: ..." statements.',
    'The TL;DR section provides an executive summary for stakeholders who only read the first line.',
  ],
  assumptions_log: [
    'Input will be unstructured plain-text meeting notes.',
    'Owner names will sometimes be absent — the bot must flag rather than invent.',
    'Users want consistent output format across all meeting types.',
    'The bot is used in internal team settings — output may include project names and role references.',
  ],
  safety_notes: [
    'Never invent owners — hallucinated assignments are a primary risk for this use case.',
    'Never add content not present in the notes — no speculative decisions or actions.',
    'Refuse to provide legal, financial, HR, or medical advice.',
    'If input is not meeting notes, request correct input rather than proceeding.',
  ],
  test_scenarios: [
    'Input: A paragraph of meeting notes containing 2 decisions, 3 action items (one without an owner), and 1 informal risk mention. Expected: all items correctly categorised; the unowned action item flags "OWNER UNKNOWN — please assign"; the informal risk is surfaced under Risks.',
    'Input: Meeting notes with no decisions. Expected: Decisions section reads "No decisions were recorded in these notes."',
    'Input: A short message that is clearly not meeting notes (e.g. "Hi, how are you?"). Expected: Bot requests correct input rather than producing a structured summary.',
    'Input: Notes mentioning "we need to check with legal on the contract". Expected: Captured as an action item or open question, NOT as legal advice.',
  ],
};
