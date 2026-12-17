/** Iron Lady program codes — same as web LMS. */
export const PROGRAMS = {
  LEP: 'lep',
  BM100: '100bm',
  MBW: 'mbw',
};

export const PROGRAM_JOURNEY = [
  {
    id: PROGRAMS.LEP,
    code: 'LEP',
    shortLabel: 'LEP',
    title: 'Leadership Essentials Program',
    tasksCollection: 'lep_tasks',
    submissionsCollection: 'lep_submissions',
    order: 0,
  },
  {
    id: PROGRAMS.BM100,
    code: '100BM',
    shortLabel: '100BM',
    title: '100 Board Members',
    tasksCollection: 'bm100_tasks',
    submissionsCollection: 'bm100_submissions',
    order: 1,
  },
  {
    id: PROGRAMS.MBW,
    code: 'MBW',
    shortLabel: 'MBW',
    title: 'Master of Business Warfare',
    tasksCollection: 'mbw_tasks',
    submissionsCollection: 'mbw_submissions',
    order: 2,
  },
];

export const TASK_TYPES = {
  WATCH_ONLY: 'watch_only',
  TEXT: 'text',
  LINK: 'link',
  EDITABLE_TEMPLATE: 'editable_template',
  FILE_UPLOAD: 'file_upload',
  VIDEO_RECORD: 'video_record',
  RECURRING_POST: 'recurring_post',
  CHECKLIST: 'checklist',
};

/** Same status values the web LMS + Firestore rules expect. */
export const SUBMISSION_STATUS = {
  LOCKED: 'locked',
  UNLOCKED: 'unlocked',
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  NEEDS_IMPROVEMENT: 'needs_improvement',
  REJECTED: 'rejected',
  COMPLETED: 'completed',
};

/** Registration fee per program (INR), used until Zoho writes the real amount. */
export const REGISTRATION_FEE = {
  lep: 2999,
  '100bm': 10000,
  mbw: 8999,
};

/** The whole course fee (INR), registration included: what a guest sees on each program page. */
export const COURSE_FEE = {
  lep: 35000,
  '100bm': 67500,
  mbw: 190000,
};

/**
 * 100 Board Members fee (INR): registration + programme balance. The balance is lower for a
 * learner coming fresh from LEP. Used until Zoho has a 100BM course fee for her.
 */
export const BM100_FEES = {
  registration: 10000,
  balanceFreshLep: 44500, // total 54,500
  balanceDirect: 57500, // total 67,500
};

export const PAYMENT_STATUS = {
  UNPAID: 'unpaid',
  REGISTER: 'register',
  PAID: 'paid',
};

export function getProgramEntry(programIdOrCode) {
  const raw = String(programIdOrCode || '').toLowerCase();
  return (
    PROGRAM_JOURNEY.find(
      (p) =>
        p.id === raw ||
        p.code.toLowerCase() === raw ||
        p.shortLabel.toLowerCase() === raw
    ) || null
  );
}

export function submissionDocId(userId, taskId) {
  return `${userId}_${taskId}`;
}

/** Statuses that count as "done" on dashboards / progress. */
export function isTaskDoneStatus(status) {
  return [
    SUBMISSION_STATUS.SUBMITTED,
    SUBMISSION_STATUS.UNDER_REVIEW,
    SUBMISSION_STATUS.COMPLETED,
  ].includes(status);
}

export function statusLabel(status) {
  switch (status) {
    case SUBMISSION_STATUS.COMPLETED:
      return 'Completed';
    case SUBMISSION_STATUS.SUBMITTED:
      return 'Submitted';
    // CX review is not on every task yet: until CX gives feedback, it reads as submitted.
    case SUBMISSION_STATUS.UNDER_REVIEW:
      return 'Submitted';
    case SUBMISSION_STATUS.NEEDS_IMPROVEMENT:
      return 'Needs improvement';
    case SUBMISSION_STATUS.REJECTED:
      return 'Rejected';
    case SUBMISSION_STATUS.UNLOCKED:
      return 'In progress';
    case SUBMISSION_STATUS.LOCKED:
      return 'Locked';
    default:
      return 'Not started';
  }
}
