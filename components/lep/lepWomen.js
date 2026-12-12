import { womanById, womenFor } from '../../screens/guest/womenStories';

const pick = (ids) => ids.map(womanById).filter((w) => w && (w.photo || w.cut));

/*
 * Each woman is told in one place only, so a learner does not meet the same face on every tab:
 * Home has Buvaneswari, Lisa and Malini (WomenStage); the rest are shared out here.
 */

/** Engage: "They did LEP too". */
export const LEP_WOMEN = pick(['429', '448', '428', '427', '425', '456', '442', '128']);
/** Learn, Community stories. */
export const LEP_COMMUNITY = pick(['437', '441', '443', '433', '445', '153', '460', '424']);
/** Did LEP, then 100 Board Members. */
export const LEP_TO_BOARD = pick(['rekha', '140', 'paramjit']);

/**
 * Learn, Case studies: the problem and the result come from her story; `move` is what she did, in
 * her own published story (womenAbout.js). Nothing is added to it.
 */
const CASES = [
  ['453', 'pay', 'Trained her team for an hour a day until they could deliver without her. Then she presented her case for a lead role.'],
  ['430', 'pay', 'Took her project ideas straight to the company’s directors and pitched them.'],
  ['145', 'back', 'Updated her LinkedIn profile and started sharing what she learned.'],
  ['155', 'back', 'Worked on her skills and her brand, and moved up from small jobs.'],
  ['449', 'influence', 'Began posting about her work on LinkedIn and gave tech talks at the office. People came to her for advice.'],
  ['450', 'influence', 'Started a daily ritual for clarity, and built a dashboard that made her work visible.'],
  ['126', 'business', 'Raised a ₹1.5\u00A0crore loan to meet orders worth ₹3.5\u00A0crore.'],
  ['447', 'business', 'Grew her LinkedIn network from 76 people in under four months.'],
];
export const LEP_CASES = CASES.map(([id, track, move]) => ({ ...womanById(id), track, move }));
export const CASE_TRACKS = [
  ['pay', 'Pay'],
  ['back', 'New start'],
  ['influence', 'Visibility'],
  ['business', 'Business'],
];

export const LEP_WOMEN_COUNT = womenFor('p:lep').length;
