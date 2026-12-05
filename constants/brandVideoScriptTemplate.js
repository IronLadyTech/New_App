/**
 * Session 1 — Board Member Image Creation (Core Brand Video Script).
 * Three-part flow: Introduction → Key stories (IL structure) → Future vision.
 * Field keys are shared with the web LMS `brand-video-script` template.
 */

export const BRAND_VIDEO_TASK_HEADLINE = 'Core Brand Video Script';
export const BRAND_VIDEO_TASK_SUBTITLE =
  'Craft your personal brand story and showcase what makes you unique.';

export const BRAND_VIDEO_SCRIPT_WIZARD = [
  {
    step: 1,
    title: 'Introduction',
    hint: 'Tell us who you are and what makes you unique.',
    sections: ['Part 1 — Introduction'],
    partTitle: 'Part 1 – Introduction & Professional Positioning',
    duration: '~5 min',
    stepProTip: 'Be authentic and highlight what makes you unique.',
  },
  {
    step: 2,
    title: 'Key Stories',
    hint: 'Share 2–3 defining stories that showcase your impact.',
    sectionPrefix: 'Story ',
    partTitle: 'Part 2 – Key Stories',
    duration: '~15 min',
    stepProTip: 'Include numbers in outcomes and credibility where you can.',
  },
  {
    step: 3,
    title: 'Future Vision',
    hint: 'Share your experience and where you see yourself heading.',
    sections: ['Part 3 — Future vision'],
    partTitle: 'Part 3 – Future Vision',
    duration: '~5 min',
    stepProTip: 'Connect your past experience to where you are headed.',
  },
  {
    step: 4,
    title: 'Review & Submit',
    hint: 'Read your full script, then submit when you are ready.',
    review: true,
  },
];

const STORY_PARTS = [
  {
    suffix: 'YearHeading',
    label: 'Year and Story Heading',
    hint: 'e.g. 2018 — Turned around a failing product launch',
    type: 'text',
  },
  { suffix: 'Villain', label: 'The Challenge (Villain)', hint: 'The problem or challenge you were up against' },
  { suffix: 'Heroine', label: 'Your Entry (Heroine)', hint: 'When and how you stepped in' },
  {
    suffix: 'Methodology',
    label: 'Methodology / What I Brought In',
    hint: 'What you did differently and what you brought to it',
  },
  { suffix: 'Outcome', label: 'Outcome / Climax', hint: 'The result, with numbers where you can' },
  {
    suffix: 'Credibility',
    label: 'Credibility',
    hint: 'Proof: award, recognition, feedback or numbers',
  },
];

function storyFields(n, required) {
  const section = `Story ${n}`;
  const rows = STORY_PARTS.map(({ suffix, label, hint, type }) => ({
    key: `story${n}${suffix}`,
    label,
    hint,
    type: type || 'textarea',
    required,
    section,
  }));
  if (n < 3 && required) {
    rows.push({
      key: `story${n}`,
      label: 'Full story (earlier answer)',
      type: 'textarea',
      legacy: true,
      section,
    });
  }
  return rows;
}

export function brandVideoScriptFields() {
  return [
    {
      key: 'introName',
      label: "Hi, I'm… (Your name)",
      type: 'text',
      required: true,
      section: 'Part 1 — Introduction',
      hint: "e.g. Hi, I'm Priya Sharma",
      maxLength: 100,
    },
    {
      key: 'specialistRole',
      label: 'I am a… (Specialist / Role / Expertise)',
      type: 'text',
      required: true,
      section: 'Part 1 — Introduction',
      hint: 'e.g. Senior Data Engineer',
      maxLength: 100,
    },
    {
      key: 'coreValueAdd',
      label: 'I support organisations / people in…',
      type: 'textarea',
      required: true,
      section: 'Part 1 — Introduction',
      hint: 'e.g. Build data-driven solutions for businesses',
      maxLength: 280,
    },
    {
      key: 'functionFocus',
      label: 'While most professionals in my field focus on…',
      type: 'textarea',
      required: true,
      section: 'Part 1 — Introduction',
      hint: 'e.g. Day-to-day delivery and reporting',
      maxLength: 280,
    },
    {
      key: 'specialization',
      label: 'I specialise in… (key differentiation)',
      type: 'textarea',
      required: true,
      section: 'Part 1 — Introduction',
      hint: 'e.g. Operational efficiency, innovation, stakeholder alignment',
      maxLength: 280,
    },
    {
      key: 'awardsCredentials',
      label: 'Awards, certifications, recognitions and top companies (optional)',
      type: 'textarea',
      required: false,
      section: 'Part 1 — Introduction',
      hint: 'e.g. AWS Certified, worked at Nike, etc.',
      maxLength: 280,
    },
    ...storyFields(1, true),
    ...storyFields(2, true),
    ...storyFields(3, false),
    {
      key: 'experience',
      label: 'My Experience & Methodology Mastered',
      type: 'textarea',
      required: true,
      section: 'Part 3 — Future vision',
      hint: 'Companies, situations and methodology you have mastered',
    },
    {
      key: 'futureMission',
      label: 'My Future Mission / Contribution',
      type: 'textarea',
      required: true,
      section: 'Part 3 — Future vision',
      hint: 'What you look forward to contributing',
    },
  ];
}

export const BRAND_VIDEO_SCRIPT_DEFINITION = {
  submitLabel: 'Review & submit video script',
  wizardSteps: BRAND_VIDEO_SCRIPT_WIZARD,
  scriptPreview: true,
  taskHeadline: BRAND_VIDEO_TASK_HEADLINE,
  taskSubtitle: BRAND_VIDEO_TASK_SUBTITLE,
  practiceBadge: true,
  proTip:
    'Keep your stories focused, include numbers where possible, and highlight the impact you created.',
  fields: brandVideoScriptFields(),
};

const trim = (v) => String(v ?? '').trim();

/** As-you-type narration for the “Your Script Preview” panel (app + web). */
export function buildBrandVideoScriptPreview(fields = {}) {
  const lines = [];
  let introHighlight = '';

  const name = trim(fields.introName);
  const role = trim(fields.specialistRole);
  const value = trim(fields.coreValueAdd);
  const focus = trim(fields.functionFocus);
  const spec = trim(fields.specialization);
  const awards = trim(fields.awardsCredentials);

  if (name) {
    introHighlight = name;
    lines.push({ kind: 'intro', text: `Hi, I'm ${name}.`, highlight: name });
  }
  const roleLine = [role && `I am a ${role}.`, value && `I support organisations to ${value}.`]
    .filter(Boolean)
    .join(' ');
  if (roleLine) lines.push({ kind: 'body', text: roleLine });
  if (focus || spec) {
    lines.push({
      kind: 'body',
      text: `While most professionals in my field focus on ${focus || '…'}, I specialise in ${spec || '…'}.`,
    });
  }
  if (awards) lines.push({ kind: 'body', text: awards });

  for (let n = 1; n <= 3; n += 1) {
    const heading = trim(fields[`story${n}YearHeading`]);
    const villain = trim(fields[`story${n}Villain`]);
    const heroine = trim(fields[`story${n}Heroine`]);
    const methodology = trim(fields[`story${n}Methodology`]);
    const outcome = trim(fields[`story${n}Outcome`]);
    const credibility = trim(fields[`story${n}Credibility`]);
    const bits = [heading, villain, heroine, methodology, outcome, credibility].filter(Boolean);
    if (!bits.length) continue;
    const sentences = [];
    if (heading) sentences.push(heading.endsWith('.') ? heading : `${heading}.`);
    if (villain) sentences.push(villain.endsWith('.') ? villain : `The challenge: ${villain}.`);
    if (heroine) sentences.push(heroine.endsWith('.') ? heroine : `${heroine}.`);
    if (methodology) sentences.push(methodology.endsWith('.') ? methodology : `${methodology}.`);
    if (outcome) sentences.push(outcome.endsWith('.') ? outcome : `The result: ${outcome}.`);
    if (credibility) sentences.push(credibility.endsWith('.') ? credibility : `${credibility}.`);
    lines.push({ kind: 'story', title: `Story ${n}`, text: sentences.join(' ') });
  }

  const experience = trim(fields.experience);
  const future = trim(fields.futureMission);
  if (experience) lines.push({ kind: 'section', title: 'My experience', text: experience });
  if (future) lines.push({ kind: 'section', title: 'Looking ahead', text: future });

  const fullScript = lines.map((l) => l.text).join('\n\n');
  return { lines, fullScript, introHighlight, hasContent: lines.length > 0 };
}

/** Which section cards belong to the current wizard step. */
export function groupsForWizardStep(groups, stepDef) {
  if (!stepDef) return groups;
  if (stepDef.review) return [];
  if (stepDef.sections?.length) {
    return groups.filter((g) => stepDef.sections.includes(g.section));
  }
  if (stepDef.sectionPrefix) {
    return groups.filter((g) => String(g.section || '').startsWith(stepDef.sectionPrefix));
  }
  return groups;
}