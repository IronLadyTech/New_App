/**
 * 100BM, Wk2 to Graduation: what each task screen shows around the work itself.
 *
 * Every task reads the same way: the session recording, what to do in three steps, what she
 * already wrote that helps here, then the work. Titles, dates and descriptions still come from
 * the task (CX can edit those); only the parts the task does not carry live here.
 *
 *   session  name of the recording box
 *   title    heading of the "About this task" box
 *   steps    three short lines
 *   meta     one line on the session screen: size of the work
 *   earlier  a task whose answers are shown here, read-only
 *   prefill  a task whose answers start this form (blank boxes only)
 *   form     boxes for a "Write" task, saved as one readable answer
 *   notes    speaking notes for a video; `notesFrom` starts them from an earlier form
 *   links    for a "Link" task: what counts as the right link
 */

export const BM_RESUME_SAMPLE_TASK_ID = 'bm100-onb-resume';

const PITCH_NOTES = [
  { key: 'scenario', label: 'Scenario', hint: 'Where things stand today.' },
  { key: 'threatOrOpportunity', label: 'Threat or opportunity', hint: 'What is at risk, or what could be won.' },
  { key: 'solution', label: 'Solution', hint: 'What you propose.' },
  { key: 'credibility', label: 'Credibility', hint: 'Why they should trust you with it.' },
];

const three = (prefix, label, hints) =>
  hints.map((hint, i) => ({ key: `${prefix}${i + 1}`, label: `${label} ${i + 1}`, hint }));

export const BM_TASK_GUIDES = {
  'bm100-wk2': {
    session: 'Imperfect Brand Video Session',
    title: 'Record your imperfect brand video',
    meta: '2 to 3 min · record or upload',
  },
  'bm100-wk3': {
    session: 'Resume and Brand Session',
    title: 'Update your resume and LinkedIn',
    meta: 'PDF or Word · up to 15 MB',
    steps: [
      'Watch the session above.',
      'Update your resume with the resume sample beside you, and refresh your LinkedIn to match it.',
      'Tap Choose file, upload your resume and submit.',
    ],
  },
  'bm100-wk5': {
    session: 'Theme Management Session',
    title: 'Choose your four themes',
    meta: '4 themes · 3 boxes each',
    steps: [
      'Watch the session above.',
      'Name four themes that deserve your time.',
      'For each one, write its objective and your key actions, then submit.',
    ],
  },
  'bm100-wk6': {
    session: 'Super Power Pre-session',
    title: 'Name your super powers',
    meta: '3 super powers · 3 capabilities',
    steps: [
      'Ask two or three people what you do better than anyone they know.',
      'Write your top 3 super powers.',
      'Write the top 3 capabilities you need to develop, then submit.',
    ],
    form: [
      {
        tab: 'Super powers',
        title: 'What you do better than most',
        fields: three('power', 'Super power', [
          'The one people come to you for.',
          'One that shows when things get hard.',
          'One you use without noticing.',
        ]),
      },
      {
        tab: 'Capabilities',
        title: 'What you will build next',
        fields: three('capability', 'Capability to develop', [
          'The one your next role asks for.',
          'One that would save you the most time.',
          'One you have put off.',
        ]),
      },
    ],
  },
  'bm100-wk7': {
    session: 'Session 3 Recording',
    title: 'Speak like the author',
    meta: 'Video · record or upload',
    steps: [
      'Pick a book that builds a capability you named.',
      'Write your notes below. They stay on screen while you practise.',
      'Record yourself speaking as if you wrote the book, then submit.',
    ],
    earlier: { taskId: 'bm100-wk6', title: 'The capabilities you named' },
    notes: [
      { key: 'book', label: 'The book', hint: 'Its name, and who wrote it.' },
      { key: 'idea', label: 'Its one big idea', hint: 'In a single sentence.' },
      { key: 'message', label: 'As the author, I say', hint: 'Start with “I wrote this book because…”' },
      { key: 'use', label: 'How a leader can use it', hint: 'One thing to do this week.' },
    ],
  },
  'bm100-wk8': {
    session: 'Super Power Post-session',
    title: 'Share one learning',
    meta: 'Video · record or upload',
    steps: [
      'Choose one learning from the Capability Development Framework.',
      'Write your notes below, so you speak to the point.',
      'Record your video, or upload one, then submit.',
    ],
    notes: [
      { key: 'learning', label: 'My one learning', hint: 'In a single sentence.' },
      { key: 'used', label: 'Where I used it', hint: 'A real moment at work.' },
      { key: 'changed', label: 'What changed', hint: 'For you, or for your team.' },
    ],
  },
  'bm100-wk9': {
    session: 'Pitching Pre-session',
    title: 'Write your pitch',
    meta: '4 parts',
    steps: [
      'Watch the session above.',
      'Pick one real idea you want approved.',
      'Write it in four parts below, then submit. Your pitch videos will start from this.',
    ],
  },
  'bm100-wk10': {
    session: 'Session 4 Recording',
    title: 'Pitch it on camera',
    meta: 'Video · record or upload',
    steps: [
      'Watch the session above.',
      'Check your notes. They start from the pitch you wrote.',
      'Record your pitch, or upload one from the session, then submit.',
    ],
    notes: PITCH_NOTES,
    notesFrom: 'bm100-wk9',
  },
  'bm100-wk11': {
    session: 'Pitching Post-session',
    title: 'Pitch again, sharper',
    meta: 'Video · record or upload',
    steps: [
      'Watch the session above.',
      'Tighten your notes: say each part in two sentences or fewer.',
      'Record the sharper version, then submit.',
    ],
    notes: PITCH_NOTES,
    notesFrom: 'bm100-wk9',
  },
  'bm100-politics-pre': {
    session: 'Politics Management Pre-session',
    title: 'Name what you are up against',
    meta: '3 challenges',
    steps: [
      'Think of the last month at work.',
      'Write the top 3 workplace-politics challenges you face. Roles are enough, no names needed.',
      'Submit, and bring them to the session.',
    ],
    form: [
      {
        tab: 'My challenges',
        title: 'Your top 3 challenges',
        fields: three('challenge', 'Challenge', [
          'The one that costs you the most energy.',
          'One where you were left out of a decision.',
          'One you keep avoiding.',
        ]),
      },
    ],
  },
  'bm100-politics-session': {
    session: 'Session 5 Recording',
    title: 'Practise the 5 steps',
    meta: '5 steps',
    steps: [
      'Take one challenge you listed before the session.',
      'Practise the 5 steps from the session on it.',
      'Write what you did at each step, then submit.',
    ],
    earlier: { taskId: 'bm100-politics-pre', title: 'The challenges you listed' },
    form: [1, 2, 3, 4, 5].map((n) => ({
      tab: `Step ${n}`,
      title: `Step ${n} of the session`,
      fields: [{ key: `step${n}`, label: `How I practised step ${n}`, hint: 'What you said or did, and what happened.' }],
    })),
  },
  'bm100-wk12': {
    session: 'Strategic Outlook Pre-session',
    title: 'Start your strategy',
    meta: '5 points',
    steps: [
      'Watch the session above.',
      'Choose one business problem you want to own.',
      'Write the first five points below, then submit. They carry into your full strategy.',
    ],
  },
  'bm100-wk13': {
    session: 'Session 6 Recording',
    title: 'Build the full strategy',
    meta: '6 parts',
    steps: [
      'Watch the session above.',
      'Your first five points are brought in for you. Read them again and sharpen them.',
      'Complete the other parts, one at a time, then submit.',
    ],
    prefill: 'bm100-wk12',
  },
  'bm100-strategy-review': {
    session: 'Strategy Review Recording',
    title: 'Update it after the feedback',
    meta: '6 parts',
    steps: [
      'Read the feedback you received in the review.',
      'Your strategy is brought in for you. Change only what the feedback asks for.',
      'Submit the updated version.',
    ],
    prefill: 'bm100-wk13',
  },
  'bm100-wk17': {
    session: 'Mock Interview Recording',
    title: 'Answer one interview question',
    meta: 'Video · record or upload',
    steps: [
      'Pick one question you would not want to be asked.',
      'Plan your answer in the notes below.',
      'Record it in one go, as you would in the room, then submit.',
    ],
    notes: [
      { key: 'question', label: 'The question', hint: 'Read it aloud at the start of your video.' },
      { key: 'situation', label: 'The situation', hint: 'Two sentences of background.' },
      { key: 'action', label: 'What I did', hint: 'Say “I”, not “we”.' },
      { key: 'result', label: 'The result', hint: 'With a number, if you have one.' },
    ],
  },
  'bm100-wk24': {
    session: 'Pitch Challenge Recording',
    title: 'Your pitch for Walk to Board',
    meta: 'Video · record or upload',
    steps: [
      'Check your notes. They start from the pitch you wrote.',
      'Practise out loud twice, as if the board is in front of you.',
      'Record it, then submit.',
    ],
    notes: PITCH_NOTES,
    notesFrom: 'bm100-wk9',
  },
  'bm100-walk-to-board': {
    session: 'Walk to Board Recording',
    title: 'Present to an external leader',
    meta: 'Tick when done',
    steps: [
      'Read your pitch once more before you walk in.',
      'Present it, and note the first question the leader asks.',
      'Come back here, tick the box and submit.',
    ],
    earlier: { taskId: 'bm100-wk9', title: 'Your pitch' },
  },
  'bm100-linkedin-prep': {
    session: 'LinkedIn Brand Video Prep',
    title: 'Refresh your LinkedIn profile',
    meta: 'Paste your link',
    steps: [
      'Make your headline say what you lead, not only your job title.',
      'Use one of your core stories in the About section.',
      'Copy your profile link, paste it below and submit.',
    ],
    earlier: { taskId: 'bm100-wk1-4', title: 'Your core stories' },
    links: { pattern: /linkedin\.com\/|lnkd\.in\//i, example: 'https://www.linkedin.com/in/your-name' },
  },
  'bm100-wk18': {
    session: 'LinkedIn Brand Video Recording',
    title: 'Publish your post',
    meta: 'Paste your link',
    steps: [
      'Post your brand video on LinkedIn with two or three lines about it.',
      'On the post, tap the three dots and copy the link.',
      'Paste the link below and submit.',
    ],
    links: { pattern: /linkedin\.com\/|lnkd\.in\//i, example: 'https://www.linkedin.com/posts/…' },
  },
  'bm100-wk19': {
    session: 'Super Power Challenge Prep',
    title: 'Put your super powers to work',
    meta: '4 super powers · 2 boxes each',
    steps: [
      'Look at the super powers you named earlier.',
      'Write four, with the actions you will take in your current situation.',
      'Submit your table.',
    ],
    earlier: { taskId: 'bm100-wk6', title: 'What you named in Wk6' },
  },
  'bm100-wk23': {
    session: 'Speak like a CEO Recording',
    title: 'Show what changed',
    meta: '2 answers',
    steps: [
      'Look at the ERRC table you filled in Session 2.',
      'Work out how much time it has saved you.',
      'Write that, and one new initiative you started, then submit.',
    ],
    earlier: { taskId: 'bm100-wk4', title: 'Your ERRC table' },
    form: [
      {
        tab: 'My results',
        title: 'Say it like a CEO',
        fields: [
          { key: 'timeSaved', label: 'Time saved through ERRC', hint: 'In hours a week, and what you stopped or reduced.' },
          { key: 'initiative', label: 'One new initiative I started', hint: 'What it is, and what it has done so far.' },
        ],
      },
    ],
  },
  'bm100-wk26': {
    session: 'Graduation Recording',
    title: 'Give your graduation speech',
    meta: 'Video · record or upload',
    steps: [
      'Plan your speech in the notes below.',
      'Practise it standing up, once or twice.',
      'Record it, then submit.',
    ],
    notes: [
      { key: 'before', label: 'Where I began', hint: 'Who you were when you joined.' },
      { key: 'moment', label: 'The moment it changed', hint: 'One scene, told simply.' },
      { key: 'now', label: 'What I lead now', hint: 'The result you are proud of.' },
      { key: 'next', label: 'What comes next', hint: 'Your next bold goal.' },
    ],
  },
};

export function bmTaskGuide(taskId) {
  return BM_TASK_GUIDES[taskId] || null;
}

/** Copy for the session recording screen (CoreStorySessionBridge). */
export function bmSessionCopy(task, guide) {
  const week = task?.week ? ` · ${task.week}` : '';
  return {
    sessionKicker: `100 Board Members${week}`,
    sessionRecordingTitle: guide.session,
    step1Title: 'Watch the recording (optional)',
    step1Body: 'Watch it first, or go straight to the task and come back any time.',
    step2Title: guide.title,
    step2Body: guide.steps?.[guide.steps.length - 1] || 'Complete the task, then submit.',
    connectedKicker: `Connected Task · ${task?.kind || 'Task'}${week}`,
    connectedName: guide.title,
    connectedMeta: guide.meta,
  };
}
