/**
 * 100BM and MBW worksheets, mirrored from the web LMS (new_lms src/data/formTemplates/registry.js).
 * Same keys as the web, so an answer written in either place opens filled in the other:
 * - field forms are stored as { key: value }
 * - grids are stored as { rows: [{ <row label key>: 'Theme 1', ...columns }] }
 */

const POSITIONS = ['Flyer', 'Follower', 'Flanker', 'Fringe'];

/** A web "grid": one table, every block required. */
const grid = ({ submitLabel, label, hint, rowLabels, rowLabelKey, columns }) => ({
  submitLabel,
  fields: [
    {
      key: 'rows',
      type: 'table',
      label,
      hint,
      section: label,
      rowLabels,
      rowLabelKey,
      columns,
      required: true,
    },
  ],
});

const STRATEGY_PROBLEM_SECTIONS = [
  {
    key: 'expectedOutcome',
    label: 'Expected business outcome / problem statement',
    hint: 'Clear, specific business outcome or problem statement in business perspective.',
  },
  {
    key: 'marketSegments',
    label: 'Market segments and opportunities',
    hint: 'Key opportunities: region/products, ease of penetration, revenue, competition, etc.',
  },
  {
    key: 'painPoints',
    label: 'Business / customer pain points, needs, and challenges',
    hint: 'Key pain points you plan to solve with your idea.',
  },
  {
    key: 'targetValue',
    label: 'Target customer experience / business value add',
    hint: 'Outcomes the business or customers will get from your approach.',
  },
  {
    key: 'programsProducts',
    label: 'Programs / products / services, pricing and scale',
    hint: 'Products or services, pricing, revenue opportunity, and scale for each.',
  },
];

const STRATEGY_FULL_SECTIONS = [
  ...STRATEGY_PROBLEM_SECTIONS,
  {
    key: 'differentiation',
    label: 'Differentiation based on enemy',
    hint: 'How you differentiate vs. the enemy — key elements.',
  },
  {
    key: 'competitorAnalysis',
    label: 'Competitor analysis — identification and monitoring',
    hint: 'Enemy, weaknesses, monitoring plan, and differentiation basis.',
  },
  {
    key: 'leadGeneration',
    label: 'Lead generation and nurturing / requirements / inputs',
    hint: 'Mechanism to gather leads, requirements, or inputs.',
  },
  {
    key: 'customerAcquisition',
    label: 'Customer acquisition / approvals / alignment',
    hint: 'Converting leads or securing approvals based on inputs and idea.',
  },
  {
    key: 'delivery',
    label: 'Delivery of programs / projects / products',
    hint: 'Step-by-step implementation plan.',
  },
  {
    key: 'programDevelopment',
    label: 'Program and content development (new and existing)',
    hint: 'Anything new to develop in alignment with the business outcome (optional if N/A).',
    required: false,
  },
  {
    key: 'issueManagement',
    label: 'Issue and escalation management',
    hint: 'Managing concerns, exceptions, communication, and risk mitigation.',
  },
  {
    key: 'qualityManagement',
    label: 'Quality management',
    hint: 'Quality systems to ensure high-quality delivery.',
  },
  {
    key: 'performanceManagement',
    label: 'Performance management — KPIs, training, capability',
    hint: 'Team performance plans, KPIs, and key trainings.',
  },
  {
    key: 'financialManagement',
    label: 'Financial management',
    hint: 'Investment needed and plan for returns including timeline.',
  },
  {
    key: 'integration',
    label: 'Integration',
    hint: 'Support from other teams/vendors and systems for smooth integration.',
  },
  {
    key: 'communityManagement',
    label: 'Community / team / cohort / taskforce management',
    hint: 'Process for managing groups in different capacities.',
  },
  {
    key: 'organizationalModel',
    label: 'Organizational model',
    hint: 'Ideal structure, leadership roles, key talent, and org chart approach.',
  },
  {
    key: 'brandPr',
    label: 'Brand and PR',
    hint: 'Impact on brand/PR, sub-brands, and leveraging outcomes for brand (optional if N/A).',
    required: false,
  },
  {
    key: 'investments',
    label: 'Key investments, sources and phases',
    hint: 'People, technology, program development, customer acquisition, and funding sources.',
  },
  {
    key: 'stakeholderManagement',
    label: 'Stakeholder management',
    hint: 'Customers, vendors, internal team, partners — communication and alignment.',
  },
];

const strategyFields = (sections, section) =>
  sections.map((s) => ({
    key: s.key,
    label: s.label,
    hint: s.hint,
    type: 'textarea',
    required: s.required !== false,
    section,
  }));

const field = (key, label, section, extra = {}) => ({
  key,
  label,
  type: 'textarea',
  required: true,
  section,
  ...extra,
});

export const WEB_FORM_DEFINITIONS = {
  /** Delta / Milestone table (100BM practice, MBW Delta 2). */
  delta: grid({
    submitLabel: 'Submit milestone table',
    label: 'Delta / Milestone Table',
    hint: 'Fill every block: your BHAG, focus areas and kaizen for each timeline.',
    rowLabels: ['3 Months', '6 Months', '9 Months', '1 Year'],
    rowLabelKey: 'timeline',
    columns: [
      { key: 'bhag', label: 'BHAG' },
      { key: 'focusAreas', label: 'Focus Areas' },
      { key: 'kaizen', label: 'Kaizen' },
    ],
  }),

  'super-power': grid({
    submitLabel: 'Submit super power table',
    label: 'Super Power Table',
    rowLabels: ['Superpower 1', 'Superpower 2', 'Superpower 3', 'Superpower 4'],
    rowLabelKey: 'row',
    columns: [
      { key: 'superpower', label: 'Superpowers' },
      { key: 'actions', label: 'Key actions to use in current scenario' },
    ],
  }),

  theme: grid({
    submitLabel: 'Submit theme table',
    label: 'Theme Table',
    rowLabels: ['Theme 1', 'Theme 2', 'Theme 3', 'Theme 4'],
    rowLabelKey: 'row',
    columns: [
      { key: 'theme', label: 'Theme' },
      { key: 'objective', label: 'Objective / focus' },
      { key: 'actions', label: 'Key actions' },
    ],
  }),

  'bell-curve': {
    submitLabel: 'Submit worksheet',
    fields: [
      field('name', 'Name', 'Your details', { type: 'text' }),
      field('batch', 'Batch / cohort', 'Your details', { type: 'text' }),
      field('date', 'Date', 'Your details', { type: 'text' }),
      field('position', 'My position in the Bell Curve', 'Bell curve', {
        type: 'radio',
        options: POSITIONS,
      }),
      field('why', 'Why do I believe I am in this position?', 'Bell curve', {
        hint: 'Brief explanation in 2–3 lines.',
      }),
      field('action', '1 action I will take to move forward or strengthen my position', 'Bell curve', {
        hint: 'One clear action in the next 7–14 days.',
      }),
      field('outcome', 'Expected outcome', 'Bell curve', {
        hint: 'What change or improvement do you expect after taking this action?',
      }),
    ],
  },

  'bell-curve-game-plan': {
    submitLabel: 'Submit game plan',
    fields: [
      field('position', 'My position in the Bell Curve', 'Bell curve', {
        type: 'radio',
        options: POSITIONS,
      }),
      field('why', 'Why I am in this position', 'Bell curve'),
      field('action', 'Action to move forward', 'Bell curve'),
      field('gamePlan', 'C-Suite game plan', 'Game plan', {
        hint: 'Your game plan based on your current situation.',
      }),
    ],
  },

  'brand-video-script': {
    submitLabel: 'Submit video script',
    fields: [
      field('introName', 'Introduction — name', 'Part 1 — Introduction', {
        type: 'text',
        hint: "Hi, I'm …",
      }),
      field('specialistRole', 'I am … (specialist / role)', 'Part 1 — Introduction', { type: 'text' }),
      field('coreValueAdd', 'I support orgs / people in … (core value add)', 'Part 1 — Introduction'),
      field('functionFocus', 'While most … (your function) people focus on …', 'Part 1 — Introduction'),
      field('specialization', 'I specialize in … (key differentiation)', 'Part 1 — Introduction'),
      field('awardsCredentials', 'Awards, certificates, top companies (optional)', 'Part 1 — Introduction', {
        required: false,
      }),
      field('story1', 'Story 1 — year, heading, numbers, villain + credibility', 'Part 2 — Key stories'),
      field('story2', 'Story 2 — year, heading, villain + credibility', 'Part 2 — Key stories'),
      field('story3', 'Story 3 (optional)', 'Part 2 — Key stories', { required: false }),
      field('experience', 'Companies / situations and methodology mastered', 'Part 3 — Future vision'),
      field('futureMission', 'I look forward to … (future / mission / contribution)', 'Part 3 — Future vision'),
    ],
  },

  'csuite-stories': {
    submitLabel: 'Submit stories',
    fields: [1, 2, 3].flatMap((n) => [
      field(`story${n}Title`, `Story ${n} — title / heading`, `Story ${n}`, { type: 'text' }),
      field(`story${n}Body`, `Story ${n} — accomplishment narrative`, `Story ${n}`),
    ]),
  },

  pitch: {
    submitLabel: 'Submit pitch document',
    fields: [
      field('scenario', 'Scenario', 'Pitch framework'),
      field('threatOrOpportunity', 'Threat / opportunity', 'Pitch framework'),
      field('solution', 'Solution', 'Pitch framework'),
      field('credibility', 'Credibility', 'Pitch framework'),
    ],
  },

  'strategy-problem': {
    submitLabel: 'Submit strategy problem statement',
    fields: strategyFields(STRATEGY_PROBLEM_SECTIONS, 'Strategy — problem statement (first 5 points)'),
  },

  strategy: {
    submitLabel: 'Submit strategy document',
    fields: strategyFields(STRATEGY_FULL_SECTIONS, 'Strategy document'),
  },
};
