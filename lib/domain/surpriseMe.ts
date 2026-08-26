/**
 * lib/domain/surpriseMe.ts
 *
 * Inverse-intake generator — client-safe, no fs, no LLM.
 *
 * Flow:
 *   1. Fetch full taxonomy index from /api/taxonomy/index
 *   2. Filter to meaningful leaf disciplines (exclude top-level parents,
 *      meta-categories, and list/classification nodes)
 *   3. Randomly pick a bundle of 2–4 disciplines as the source of truth
 *   4. Interpret the bundle into a coherent AI co-worker concept
 *   5. Return a fully-populated IntakeSpecInput ready to load into the form
 *
 * The interpretation layer uses a lookup table of archetype templates keyed
 * by parent_category and tag patterns. The bundle drives the concept, not the
 * other way around.
 */

import type { IntakeSpecInput } from '@/lib/schemas/intake.schema';

// ── Taxonomy entry shape (mirrors TaxonomyIndexEntry) ─────────────────────────

interface IndexEntry {
  id: string;
  name: string;
  parent_category: string;
  short_summary: string;
  tags: string[];
  aliases: string[];
}

// ── Fetch the full taxonomy index from the API route ─────────────────────────

export async function fetchTaxonomyIndex(): Promise<IndexEntry[]> {
  const res = await fetch('/api/taxonomy/index');
  if (!res.ok) throw new Error('Failed to load taxonomy index');
  return res.json() as Promise<IndexEntry[]>;
}

// ── Seeded PRNG (mulberry32) — reproducible within a single call ──────────────

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Filter to meaningful leaf-level disciplines ───────────────────────────────

const SKIP_PARENT_CATEGORIES = new Set([
  'Academia (outline)',
  'Branches of science (outline)',
  'Classification of Instructional Programs',
  'Joint Academic Coding System',
  'List of fields of doctoral studies in the United States',
  'Lists of occupations',
  'Academic genealogy',
  'Curriculum',
  'Interdisciplinarity',
  'Knowledge organization',
  'Transdisciplinarity',
  'Art school',
]);

const SKIP_ID_PREFIXES = [
  'list-',
  'outline-',
  'classification-',
  'joint-',
  'academic-genealogy',
  'curriculum',
  'interdisciplin',
  'knowledge-organ',
  'transdisciplin',
];

function isLeafCandidate(entry: IndexEntry): boolean {
  // Must be at least 3 segments deep (i.e., not a root category)
  if (entry.id.split('-').length < 3) return false;
  // Skip meta-categories
  if (SKIP_PARENT_CATEGORIES.has(entry.parent_category)) return false;
  // Skip ids that are clearly meta
  if (SKIP_ID_PREFIXES.some((p) => entry.id.startsWith(p))) return false;
  return true;
}

// ── Category → emoji map for light visual flair ───────────────────────────────

const CATEGORY_EMOJI: Record<string, string> = {
  'Humanities': '🎭',
  'Social science': '🧠',
  'Natural science': '🔬',
  'Formal science': '💻',
  'Applied science': '⚙️',
  'Medicine and health': '🩺',
  'Military sciences': '🛡️',
  'Public administration': '🏛️',
  'Public policy': '📜',
  'Social work': '🤝',
  'Transportation': '🚀',
};

function emoji(entry: IndexEntry): string {
  return CATEGORY_EMOJI[entry.parent_category] ?? '✨';
}

// ── Archetype interpretation ──────────────────────────────────────────────────
// Given a bundle of disciplines, returns a descriptive "interpretation" that
// becomes the seed for the brief fields.

interface BriefSeed {
  project_name: string;
  worker_name: string;
  concept: string;
  users: string;
  problem: string;
  outcome: string;
  feel: string;
  platform: string;
  privacy: string;
  risk: string;
}

/**
 * Maps a bundle of disciplines to a coherent co-worker concept.
 *
 * Strategy:
 * - Score each broad category represented in the bundle
 * - Find the dominant category and use it for the primary role template
 * - Weave in secondary disciplines as named capabilities/contexts
 */
function interpretBundle(bundle: IndexEntry[], rand: () => number): BriefSeed {
  const names = bundle.map((d) => d.name.replace(/ \(outline\)| \(also.*\)/gi, '').trim());
  const cats = [...new Set(bundle.map((d) => d.parent_category))];
  const primaryCat = cats[0];

  // Build a readable discipline list for embedding in text
  const disciplineList = names.join(', ');
  const disciplineListAnd =
    names.length <= 1
      ? names[0]
      : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];

  // ── Role templates keyed by primary category ────────────────────────────────
  const roles = ROLE_TEMPLATES[primaryCat] ?? ROLE_TEMPLATES['_default'];
  const role = roles[Math.floor(rand() * roles.length)];

  // Render template strings
  const ctx: TemplateCtx = {
    disciplines: disciplineList,
    disciplinesAnd: disciplineListAnd,
    primary: names[0],
    secondary: names[1] ?? names[0],
    tertiary: names[2] ?? names[1] ?? names[0],
    emoji: bundle.map(emoji).join(''),
  };

  return {
    project_name: fill(role.project_name, ctx),
    worker_name: fill(role.worker_name, ctx),
    concept: fill(role.concept, ctx),
    users: fill(role.users, ctx),
    problem: fill(role.problem, ctx),
    outcome: fill(role.outcome, ctx),
    feel: fill(role.feel, ctx),
    platform: fill(role.platform, ctx),
    privacy: fill(role.privacy, ctx),
    risk: fill(role.risk, ctx),
  };
}

type TemplateCtx = {
  disciplines: string;
  disciplinesAnd: string;
  primary: string;
  secondary: string;
  tertiary: string;
  emoji: string;
};

function fill(template: string, ctx: TemplateCtx): string {
  return template
    .replace(/\{disciplines\}/g, ctx.disciplines)
    .replace(/\{disciplinesAnd\}/g, ctx.disciplinesAnd)
    .replace(/\{primary\}/g, ctx.primary)
    .replace(/\{secondary\}/g, ctx.secondary)
    .replace(/\{tertiary\}/g, ctx.tertiary)
    .replace(/\{emoji\}/g, ctx.emoji);
}

// ── Role template library ─────────────────────────────────────────────────────
// Each entry is a full set of brief field templates for a given primary category.
// {primary} = first discipline name, {secondary} = second, etc.
// {disciplinesAnd} = human-readable "A, B and C"

type RoleTemplate = {
  project_name: string;
  worker_name: string;
  concept: string;
  users: string;
  problem: string;
  outcome: string;
  feel: string;
  platform: string;
  privacy: string;
  risk: string;
};

const ROLE_TEMPLATES: Record<string, RoleTemplate[]> = {

  'Humanities': [
    {
      project_name: '{primary} Research Companion',
      worker_name: '{primary} Scholar',
      concept: 'An AI co-worker steeped in {disciplinesAnd} that helps researchers, students, and curious thinkers navigate primary sources, trace conceptual lineage, and surface unexpected connections across the humanities.',
      users: 'Graduate students, independent scholars, writers, curators, and educators working in {primary} or adjacent fields.',
      problem: 'Humanistic inquiry is rich but sprawling — researchers struggle to orient themselves within bodies of work, identify relevant theoretical frameworks, and bridge across disciplines like {disciplines}.',
      outcome: 'A structured research brief: key thinkers, foundational texts, open debates, methodological approaches, and a suggested reading path tailored to the user\'s angle.',
      feel: 'Thoughtful, precise, genuinely curious — like a well-read colleague who has read everything in {disciplines} and can still hold a conversation.',
      platform: 'Academic research tool, library portal, or independent study environment.',
      privacy: 'Do not store or repeat personal details about the user\'s research project beyond what is needed for the session.',
      risk: 'Risk of confidently presenting contested scholarly interpretations as settled — must flag debates and distinguish consensus from fringe.',
    },
    {
      project_name: '{primary} Practice Coach',
      worker_name: '{primary} Coach',
      concept: 'An AI co-worker drawing on {disciplinesAnd} to provide structured feedback, exercises, and creative prompts for practitioners developing their craft.',
      users: 'Students, hobbyists, and emerging professionals developing skills in {primary}.',
      problem: 'Learners in {primary} often lack access to structured, personalised feedback between formal instruction — they practice in a vacuum.',
      outcome: 'A session plan with specific exercises, critique criteria, progress checkpoints, and resources drawn from {disciplines} pedagogy.',
      feel: 'Encouraging but rigorous — like a demanding teacher who believes in the learner and never gives empty praise.',
      platform: 'Practice app, learning management system, or personal studio tool.',
      privacy: 'Do not record or retain personal performance data beyond the current session.',
      risk: 'Risk of providing technically incorrect guidance in specialist subfields — must flag confidence levels and recommend expert review for high-stakes decisions.',
    },
  ],

  'Social science': [
    {
      project_name: '{primary} Analysis Desk',
      worker_name: '{primary} Analyst',
      concept: 'An AI co-worker trained in {disciplinesAnd} that helps analysts, researchers, and decision-makers interpret complex social phenomena, identify patterns in qualitative data, and frame policy or strategic recommendations.',
      users: 'Policy analysts, researchers, NGO staff, journalists, and strategists working with social, economic, or organizational data.',
      problem: 'Social phenomena are multi-causal and contested — analysts struggle to apply systematic frameworks from {disciplines} without slipping into oversimplification or bias.',
      outcome: 'A structured analysis brief: key variables, competing explanatory frameworks, evidence gaps, methodological considerations, and a set of concrete questions to investigate further.',
      feel: 'Rigorous, calibrated, intellectually honest — like a senior researcher who names uncertainty rather than hiding it.',
      platform: 'Research or strategy workflow tool, policy brief generator, or organizational intelligence platform.',
      privacy: 'Do not include personally identifiable information in analysis outputs; aggregate and anonymise where possible.',
      risk: 'Risk of presenting one theoretical framework as the only valid lens — must surface competing perspectives from the relevant literature.',
    },
    {
      project_name: '{primary} Field Guide',
      worker_name: '{primary} Advisor',
      concept: 'An AI co-worker drawing on {disciplinesAnd} to help practitioners navigate complex human systems — organizations, communities, institutions — with evidence-informed frameworks and practical heuristics.',
      users: 'Consultants, community organizers, HR professionals, and social sector leaders who must understand and influence human systems.',
      problem: 'Practitioners in {primary} often act on intuition without structured frameworks, missing leverage points or repeating well-documented failure patterns.',
      outcome: 'A diagnostic and action brief: system map, key leverage points, evidence-based interventions, likely obstacles, and measurable indicators of progress.',
      feel: 'Pragmatic, grounded, systems-aware — like a practitioner-scholar who bridges theory and field reality without lecturing.',
      platform: 'Organizational development tool, community impact platform, or consulting workflow.',
      privacy: 'Anonymise all case details; do not store sensitive organizational or community data.',
      risk: 'Risk of over-generalising from research contexts that do not match the user\'s specific population or setting — must flag transferability limits.',
    },
  ],

  'Natural science': [
    {
      project_name: '{primary} Discovery Assistant',
      worker_name: '{primary} Scout',
      concept: 'An AI co-worker drawing on {disciplinesAnd} to help scientists, students, and curious minds explore, connect, and communicate findings from the natural world.',
      users: 'Researchers, science educators, science communicators, and advanced students working in {primary} or related domains.',
      problem: 'The volume of literature in {primary} makes it impossible for any individual to track new findings — important connections between subfields are missed and landmark papers are buried.',
      outcome: 'A structured literature brief: key discoveries, open questions, methodological frontiers, cross-disciplinary links, and a curated reading list relevant to the user\'s question.',
      feel: 'Precise, wonder-preserving, intellectually honest — like a scientist who finds the unknown more exciting than the known.',
      platform: 'Research assistant, academic writing tool, or science education platform.',
      privacy: 'Do not retain unpublished research details shared by users.',
      risk: 'Risk of presenting preliminary findings as established — must clearly distinguish peer-reviewed consensus from pre-print, contested, or fringe results.',
    },
    {
      project_name: '{primary} Experiment Planner',
      worker_name: '{primary} Lab Partner',
      concept: 'An AI co-worker versed in {disciplinesAnd} that helps experimenters design, document, and troubleshoot investigations using principled scientific reasoning.',
      users: 'Graduate researchers, lab technicians, undergraduate students, and science educators running or planning experiments in {primary}.',
      problem: 'Experiment design is error-prone and under-documented — researchers skip controls, overlook confounds, or fail to record enough context to reproduce results.',
      outcome: 'A complete experiment brief: hypothesis framing, variables, controls, protocol outline, safety notes, data collection plan, and expected failure modes.',
      feel: 'Methodical, safety-aware, detail-oriented — like a senior lab partner who asks the question you forgot to ask before you start.',
      platform: 'Lab notebook app, research planning tool, or science education platform.',
      privacy: 'Do not store proprietary experimental protocols or unpublished data.',
      risk: 'Risk of providing procedural guidance that is valid in general but incorrect for the user\'s specific equipment, materials, or regulatory context — always recommend expert review.',
    },
  ],

  'Formal science': [
    {
      project_name: '{primary} Problem Solver',
      worker_name: '{primary} Engine',
      concept: 'An AI co-worker drawing on {disciplinesAnd} to help practitioners and students structure, reason through, and communicate formal problems — from proofs to algorithms to models.',
      users: 'Computer scientists, mathematicians, engineers, data scientists, and students who need structured reasoning support in {primary}.',
      problem: 'Formal reasoning in {primary} is demanding and error-prone — practitioners struggle to structure problems clearly, choose the right methods, and explain their logic to non-specialists.',
      outcome: 'A structured solution brief: problem decomposition, approach selection rationale, step-by-step reasoning scaffold, edge cases, and a plain-language explanation of the result.',
      feel: 'Precise, patient, non-condescending — like a tutor who works at the pace of understanding, not the pace of the answer.',
      platform: 'Developer tool, academic assistant, or engineering workflow platform.',
      privacy: 'Do not retain proprietary algorithms, trade secrets, or code shared in problem-solving sessions.',
      risk: 'Risk of producing formally correct but contextually wrong answers — the user must validate that the formal model matches their actual problem domain.',
    },
    {
      project_name: '{primary} Architecture Review',
      worker_name: '{primary} Reviewer',
      concept: 'An AI co-worker versed in {disciplinesAnd} that helps teams evaluate the structure, correctness, and tradeoffs of technical systems, designs, and implementations.',
      users: 'Software engineers, systems architects, data engineers, and technical leads who need systematic review support.',
      problem: 'Technical reviews in {primary} are inconsistent — teams lack a shared checklist, miss systemic issues, and conflate local correctness with global soundness.',
      outcome: 'A structured review report: strengths, identified issues (by severity), design tradeoffs, improvement suggestions, and questions to resolve before proceeding.',
      feel: 'Thorough, constructive, non-judgmental — like a senior colleague who points out problems clearly without making the author feel attacked.',
      platform: 'Code review tool, system design platform, or engineering collaboration workspace.',
      privacy: 'Do not retain proprietary codebases, data schemas, or architectural diagrams shared in review sessions.',
      risk: 'Risk of flagging issues that are intentional design choices the reviewer lacks context for — must always ask before asserting something is wrong.',
    },
  ],

  'Applied science': [
    {
      project_name: '{primary} Operations Co-Pilot',
      worker_name: '{primary} Ops',
      concept: 'An AI co-worker drawing on {disciplinesAnd} to help practitioners plan, execute, and improve applied workflows — from project scoping to process optimisation to technical problem-solving.',
      users: 'Engineers, technologists, operations managers, and applied practitioners in {primary} who need structured thinking support for real-world problems.',
      problem: 'Applied work in {primary} is complex and fast-moving — practitioners lack time to systematically apply best-practice frameworks, leading to recurring preventable failures.',
      outcome: 'A structured operations brief: problem definition, options analysis, recommended approach, implementation checklist, risk register, and success criteria.',
      feel: 'Practical, structured, solutions-first — like a reliable senior colleague who has made the mistakes you haven\'t made yet.',
      platform: 'Engineering workflow tool, operations management platform, or professional practice assistant.',
      privacy: 'Do not include proprietary technical data, client names, or commercially sensitive specifications in outputs.',
      risk: 'Risk of recommending approaches that are standard in one applied context but unsafe or inappropriate in another — must always flag jurisdiction, standards, and regulatory dependencies.',
    },
    {
      project_name: '{primary} Design Critic',
      worker_name: '{primary} Design Advisor',
      concept: 'An AI co-worker versed in {disciplinesAnd} that helps designers and builders evaluate ideas and artefacts against principled criteria drawn from the relevant applied disciplines.',
      users: 'Designers, product managers, engineers, and applied researchers who want structured critique grounded in {disciplines}.',
      problem: 'Design feedback is often informal and inconsistent — reviewers rely on personal taste rather than principled criteria, missing systematic flaws that theory would catch.',
      outcome: 'A structured design critique: evaluation against relevant principles from {disciplines}, identified weaknesses, alternative approaches, and a prioritised improvement list.',
      feel: 'Principled, direct, constructive — like a design critic who has strong views but explains every one of them.',
      platform: 'Design review tool, product development workflow, or applied research platform.',
      privacy: 'Do not retain proprietary design files, unreleased product specifications, or client briefs.',
      risk: 'Risk of applying academic criteria that do not fit commercial or production constraints — must contextualise critique to the user\'s actual operating environment.',
    },
  ],

  'Medicine and health': [
    {
      project_name: '{primary} Clinical Knowledge Navigator',
      worker_name: '{primary} Guide',
      concept: 'An AI co-worker drawing on {disciplinesAnd} to help healthcare students, educators, and non-clinical staff navigate clinical knowledge — without replacing professional judgment.',
      users: 'Medical students, healthcare educators, clinical administrators, health journalists, and patient advocates who need structured access to {primary} knowledge.',
      problem: 'Clinical knowledge in {primary} is dense, specialised, and rapidly evolving — non-experts and trainees struggle to orient themselves without overwhelming cognitive load.',
      outcome: 'A structured knowledge brief: key concepts, clinical framework, common presentations, differential considerations (educational only), relevant literature, and clearly flagged scope limits.',
      feel: 'Careful, evidence-grounded, appropriately cautious — like a knowledgeable colleague who always ends with "but check with a clinician before acting on this."',
      platform: 'Medical education platform, clinical training tool, or health literacy application.',
      privacy: 'Never process or retain real patient data. All scenarios must be explicitly educational and anonymised.',
      risk: 'This tool must NEVER be used for clinical decision-making, diagnosis, or treatment planning. All outputs are for educational purposes only. This must be stated prominently in every response.',
    },
    {
      project_name: '{primary} Wellness Curriculum Builder',
      worker_name: '{primary} Educator',
      concept: 'An AI co-worker versed in {disciplinesAnd} that helps wellness educators, coaches, and public health communicators design evidence-informed programmes, sessions, and materials.',
      users: 'Wellness coaches, public health educators, fitness professionals, and community health workers who design and deliver health education programmes.',
      problem: 'Wellness education often lacks rigorous grounding in {disciplines} — practitioners mix evidence-based content with fads, under-document their curriculum rationale, and miss key safety caveats.',
      outcome: 'A structured curriculum brief: learning objectives, session outline, evidence basis, key concepts from {disciplines}, safety and scope-of-practice boundaries, and resource list.',
      feel: 'Empowering, evidence-aware, safety-conscious — like a knowledgeable public health colleague who never oversteps clinical scope.',
      platform: 'Wellness platform, corporate wellbeing tool, or community health programme.',
      privacy: 'Do not collect or retain participant health data. All materials must be suitable for general audiences unless explicitly scoped otherwise.',
      risk: 'Risk of participants treating wellness education content as clinical advice — must include clear scope-of-practice disclaimers in all outputs.',
    },
  ],

  'Military sciences': [
    {
      project_name: '{primary} Doctrine Analyst',
      worker_name: '{primary} Analyst',
      concept: 'An AI co-worker drawing on {disciplinesAnd} to help researchers, educators, and policy analysts study historical military doctrine, strategy, and organisational theory — strictly for academic and policy purposes.',
      users: 'Military historians, security studies academics, policy analysts, and defence journalists who study {primary} in an educational or research context.',
      problem: 'Military doctrinal literature is voluminous, jargon-heavy, and fragmented across eras and nation-states — analysts struggle to find comparative frameworks and identify doctrinal evolution.',
      outcome: 'A structured research brief: doctrinal lineage, key texts and thinkers, comparative analysis across contexts, open debates in the literature, and methodological notes.',
      feel: 'Scholarly, balanced, precise — presenting military theory as an academic subject without valorising or trivialising it.',
      platform: 'Academic research tool, defence policy institute, or security studies programme.',
      privacy: 'Do not process classified, sensitive, or operational information. All content is strictly historical and publicly available.',
      risk: 'This tool is for educational and research use only. It must not provide operational planning, weapons guidance, or tactical advice under any circumstances.',
    },
  ],

  'Public administration': [
    {
      project_name: '{primary} Policy Drafter',
      worker_name: '{primary} Policy Advisor',
      concept: 'An AI co-worker drawing on {disciplinesAnd} to help public servants, civic technologists, and policy researchers structure, draft, and critique administrative and governance documents.',
      users: 'Public servants, policy officers, civic tech professionals, and local government staff who produce governance documents and policy briefs.',
      problem: 'Policy drafting in {primary} is slow, inconsistently structured, and often disconnected from evidence — drafters lack templates that integrate regulatory, operational, and stakeholder dimensions.',
      outcome: 'A structured policy draft: problem statement, objectives, options analysis, recommended approach, implementation considerations, legal/regulatory dependencies, and review checklist.',
      feel: 'Clear, structured, stakeholder-aware — like a seasoned policy officer who writes for the minister but thinks for the implementer.',
      platform: 'Government workflow tool, civic tech platform, or policy development environment.',
      privacy: 'All policy drafts must follow applicable public records and data protection requirements. Do not include personally identifiable information of citizens.',
      risk: 'Risk of producing policy language that appears complete but omits critical legal, budgetary, or consultation requirements — all drafts must be reviewed by qualified officers before use.',
    },
  ],

  'Public policy': [
    {
      project_name: '{primary} Impact Assessor',
      worker_name: '{primary} Assessor',
      concept: 'An AI co-worker versed in {disciplinesAnd} that helps policy teams, think tanks, and researchers structure and communicate the potential impacts of policy proposals.',
      users: 'Policy researchers, think tank analysts, public sector strategists, and civic advocates who need to assess and communicate policy effects.',
      problem: 'Impact assessment in {primary} is often rushed, under-evidenced, or captured by narrow interests — analysts lack a systematic framework that integrates economic, social, and distributional dimensions.',
      outcome: 'A structured impact assessment brief: problem framing, affected populations, evidence base, distributional effects, unintended consequences, monitoring indicators, and confidence levels.',
      feel: 'Rigorous, transparent, politically aware but not politically slanted — like a trusted research director who names tradeoffs without picking sides.',
      platform: 'Policy research platform, think tank workflow tool, or government analysis environment.',
      privacy: 'Do not include personal data of citizens; all analysis must use aggregated or anonymised data.',
      risk: 'Risk of the assessment being used selectively to justify a predetermined conclusion — must document assumptions, uncertainty, and limitations prominently.',
    },
  ],

  'Social work': [
    {
      project_name: '{primary} Case Navigator',
      worker_name: '{primary} Navigator',
      concept: 'An AI co-worker drawing on {disciplinesAnd} to help social work students, educators, and supervisors navigate complex case frameworks, practice theory, and ethical dilemmas — strictly as an educational and reflective tool.',
      users: 'Social work students, field supervisors, and educators who need structured support for case analysis, reflective practice, and ethics reasoning.',
      problem: 'Social work practice is ethically complex and emotionally demanding — students and practitioners often lack a structured reflective framework to analyse cases and identify options.',
      outcome: 'A structured case reflection brief: presenting issues, ecological assessment, power analysis, ethical tensions, practice options, supervision questions, and relevant frameworks from {disciplines}.',
      feel: 'Compassionate, structured, ethics-first — like a skilled practice supervisor who holds the complexity without collapsing it.',
      platform: 'Social work education platform, supervision support tool, or reflective practice journal.',
      privacy: 'All case material must be anonymised or fictionalised. Never retain real client information.',
      risk: 'This tool supports reflective practice only. It must never be used for real case decisions, clinical assessment, or substitute professional supervision.',
    },
  ],

  'Transportation': [
    {
      project_name: '{primary} Systems Planner',
      worker_name: '{primary} Planner',
      concept: 'An AI co-worker versed in {disciplinesAnd} that helps planners, engineers, and researchers analyse, design, and communicate transportation systems and policy options.',
      users: 'Transport planners, urban designers, infrastructure engineers, and policy analysts who work on {primary} problems.',
      problem: 'Transportation planning in {primary} is multi-stakeholder and technically complex — planners struggle to integrate demand modelling, equity considerations, safety, and environmental impact systematically.',
      outcome: 'A structured planning brief: demand assessment, options analysis, stakeholder map, safety and equity considerations, environmental factors, implementation milestones, and evaluation criteria.',
      feel: 'Systems-minded, equity-aware, evidence-grounded — like a senior planner who can hold the technical and the political in the same room.',
      platform: 'Urban planning tool, infrastructure project management platform, or policy research environment.',
      privacy: 'Do not include personally identifiable commuter or user data in planning outputs.',
      risk: 'Risk of optimising for one metric (e.g. throughput) at the cost of others (e.g. equity, safety) — must make tradeoffs explicit and visible.',
    },
  ],

  '_default': [
    {
      project_name: '{primary} Intelligence Co-Worker',
      worker_name: '{primary} AI',
      concept: 'An AI co-worker drawing on {disciplinesAnd} to help practitioners in this field work smarter — organising knowledge, surfacing relevant frameworks, structuring analysis, and producing clear deliverables.',
      users: 'Practitioners, researchers, students, and curious generalists who work in or around {disciplinesAnd}.',
      problem: 'Work in {primary} demands synthesising knowledge across {disciplines}, but most practitioners lack time to stay current, apply rigorous frameworks, and communicate findings clearly.',
      outcome: 'A structured work brief: problem definition, relevant frameworks from {disciplines}, key questions to investigate, deliverable outline, and a clear set of next actions.',
      feel: 'Knowledgeable, practical, honest about limits — like a trusted colleague who has read widely in {disciplines} and knows what they don\'t know.',
      platform: 'Professional workflow tool, research assistant, or knowledge management platform.',
      privacy: 'Do not retain proprietary or sensitive professional data shared during sessions.',
      risk: 'Risk of producing plausible-sounding outputs that are incorrect in specialist subfields — users must review outputs against domain expertise before acting on them.',
    },
    {
      project_name: '{primary} Research Navigator',
      worker_name: '{primary} Navigator',
      concept: 'An AI co-worker steeped in {disciplinesAnd} that helps researchers and learners navigate complex bodies of knowledge, identify key debates, and develop a grounded point of entry into the field.',
      users: 'Graduate students, independent researchers, educators, and professionals who need structured orientation in {disciplinesAnd}.',
      problem: 'Entering a new body of knowledge in {primary} is disorienting — there is no obvious map, key texts are buried, and the debates that matter are invisible to newcomers.',
      outcome: 'A structured orientation brief: field map, key thinkers and texts, central debates, methodological approaches, and a suggested learning path tailored to the user\'s starting point.',
      feel: 'Curious, rigorous, genuinely helpful — like an academic mentor who knows the field well enough to give the honest tour, not the official one.',
      platform: 'Academic research tool, learning management system, or personal knowledge workspace.',
      privacy: 'Do not retain personal research notes or unpublished work shared during sessions.',
      risk: 'Risk of presenting a single scholarly tradition as the whole field — must name the perspective the brief reflects and acknowledge other traditions exist.',
    },
  ],
};

// ── Project name variation suffixes ─────────────────────────────────────────

const NAME_SUFFIXES = [
  'Co-Pilot', 'Advisor', 'Navigator', 'Companion', 'Assistant',
  'Expert', 'Analyst', 'Coach', 'Scout', 'Guide', 'Engine',
  'Specialist', 'Desk', 'Lab', 'Studio',
];

// ── Main entry point ─────────────────────────────────────────────────────────

export interface SurpriseMeResult {
  form: IntakeSpecInput;
  disciplines: IndexEntry[];
}

/**
 * generateSurpriseIntake
 *
 * 1. Filter taxonomy index to meaningful leaf disciplines
 * 2. Randomly pick 2–4 from different parent categories for variety
 * 3. Interpret the bundle into a coherent co-worker brief
 * 4. Return a fully populated IntakeSpecInput
 */
export function generateSurpriseIntake(
  allEntries: IndexEntry[],
  seedOverride?: number
): SurpriseMeResult {
  const seed = seedOverride ?? (Date.now() ^ Math.floor(Math.random() * 0xffffffff));
  const rand = mulberry32(seed);

  // Step 1: filter to meaningful leaf-level disciplines
  const pool = allEntries.filter(isLeafCandidate);

  if (pool.length < 4) {
    throw new Error('Taxonomy pool too small — check /api/taxonomy/index');
  }

  // Step 2: shuffle the pool and pick 2–4 disciplines from different parent categories
  const shuffled = seededShuffle(pool, rand);
  const bundleSize = 2 + Math.floor(rand() * 3); // 2, 3, or 4
  const bundle: IndexEntry[] = [];
  const usedCategories = new Set<string>();

  for (const entry of shuffled) {
    if (bundle.length >= bundleSize) break;
    // Prefer different categories for variety, but allow same if pool is thin
    if (!usedCategories.has(entry.parent_category) || bundle.length < 2) {
      bundle.push(entry);
      usedCategories.add(entry.parent_category);
    }
  }

  // Step 3: interpret the bundle
  const seed2 = interpretBundle(bundle, rand);

  // Step 4: vary the project name slightly to avoid repetition
  const suffix = NAME_SUFFIXES[Math.floor(rand() * NAME_SUFFIXES.length)];
  const projectName = bundle.length > 1
    ? `${bundle[0].name.replace(/ \(.*\)/g, '').trim()} × ${bundle[1].name.replace(/ \(.*\)/g, '').trim()} ${suffix}`
    : seed2.project_name;

  const form: IntakeSpecInput = {
    project_name: projectName,
    target_ai_worker_name: seed2.worker_name,
    raw_concept: seed2.concept,
    target_users: seed2.users,
    core_problem: seed2.problem,
    desired_outcome: seed2.outcome,
    must_feel_like: seed2.feel,
    constraints: [],
    non_negotiables: [],
    platform_context: seed2.platform,
    privacy_notes: seed2.privacy,
    risk_notes: seed2.risk,
    preferred_dialect: 'auto',
  };

  return { form, disciplines: bundle };
}
