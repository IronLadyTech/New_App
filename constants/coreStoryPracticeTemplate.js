/** Stitch-aligned core story practice (bm100-wk1-4) — keys match web LMS. */

export const CORE_STORY_HINT_TITLES = {
  1: 'Leadership Turnaround',
  2: 'Scale & Transformation',
  3: 'Boardroom Impact',
};

export const CORE_STORY_GUIDANCE =
  'Build your 3 core stories one at a time. Each story follows a 7-part boardroom arc from challenge to measurable credibility.';

export const CORE_STORY_ARC_FIELDS = [
  { suffix: 'Title', label: 'Heading', singleLine: true, placeholder: 'Short title' },
  { suffix: 'Timeline', label: 'Timeline', singleLine: true, placeholder: 'e.g. 2017–2020' },
  {
    suffix: 'Villain',
    label: 'Villain',
    singleLine: true,
    placeholder: 'The problem or challenge you were up against',
  },
  {
    suffix: 'Heroine',
    label: 'Entry of Heroine',
    singleLine: true,
    placeholder: 'When and how you stepped in',
  },
  {
    suffix: 'Methodology',
    label: 'Methodology / What I brought in',
    singleLine: false,
    placeholder: 'What you did differently and what you brought to it',
  },
  {
    suffix: 'Outcome',
    label: 'Outcome / Climax',
    singleLine: true,
    placeholder: 'The result, with numbers where you can',
    dividerBefore: true,
  },
  {
    suffix: 'Credibility',
    label: 'Credibility',
    singleLine: true,
    placeholder: 'Proof: an award, recognition, feedback or numbers',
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

export const CORE_STORY_TEMPLATE_ID = 'core-brand-story';