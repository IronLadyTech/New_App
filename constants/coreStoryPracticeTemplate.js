/** Stitch-aligned core story practice (bm100-wk1-4) — keys match web LMS. */

export const CORE_STORY_HINT_TITLES = {
  1: 'Leadership Turnaround',
  2: 'Scale & Transformation',
  3: 'Boardroom Impact',
};

export const CORE_STORY_GUIDANCE =
  'Write three stories from your career. Each one follows the same seven steps, from the problem you faced to the proof that it worked.';

/** The seven steps, shown in three blocks so the form reads as a story, not a list of boxes. */
export const CORE_STORY_GROUPS = [
  { id: 'setup', title: 'The setup', help: 'Name the story and when it happened.' },
  { id: 'story', title: 'The story', help: 'What was wrong, how you came in, and what you did.' },
  { id: 'proof', title: 'The proof', help: 'What changed, and how others know it.' },
];

export const CORE_STORY_ARC_FIELDS = [
  { suffix: 'Title', group: 'setup', label: 'Heading', singleLine: true, placeholder: 'A short title' },
  { suffix: 'Timeline', group: 'setup', label: 'Timeline', singleLine: true, placeholder: 'e.g. 2017–2020' },
  {
    suffix: 'Villain',
    group: 'story',
    label: 'Villain',
    singleLine: false,
    placeholder: 'The problem you were up against',
  },
  {
    suffix: 'Heroine',
    group: 'story',
    label: 'Entry of the heroine',
    singleLine: false,
    placeholder: 'When and how you stepped in',
  },
  {
    suffix: 'Methodology',
    group: 'story',
    label: 'What I brought in',
    singleLine: false,
    tall: true,
    placeholder: 'What you did differently',
  },
  {
    suffix: 'Outcome',
    group: 'proof',
    label: 'Outcome',
    singleLine: false,
    placeholder: 'The result, with numbers where you can',
  },
  {
    suffix: 'Credibility',
    group: 'proof',
    label: 'Credibility',
    singleLine: false,
    placeholder: 'An award, recognition, feedback or numbers',
  },
];

const REQUIRED = ['Title', 'Timeline', 'Villain', 'Heroine', 'Methodology', 'Outcome', 'Credibility'];

export function coreStoryFieldKey(n, suffix) {
  return `story${n}${suffix}`;
}

export function isCoreStoryRowComplete(n, fields = {}) {
  return REQUIRED.every((s) => String(fields[coreStoryFieldKey(n, s)] || '').trim());
}

export function coreStoryDisplayTitle(n, fields = {}) {
  const h = String(fields[coreStoryFieldKey(n, 'Title')] || '').trim();
  return h || CORE_STORY_HINT_TITLES[n] || '';
}

/** "For example: a leadership turnaround" — a suggestion, never shown as if it were her title. */
export function coreStoryHint(n) {
  const t = CORE_STORY_HINT_TITLES[n];
  return t ? `For example: ${t.charAt(0).toLowerCase()}${t.slice(1)}` : '';
}

export const CORE_STORY_TEMPLATE_ID = 'core-brand-story';