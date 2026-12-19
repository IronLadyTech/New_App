import { womanById } from './womenStories';

/** The fan of cards on Home: our strongest stories, each told on video. `word` is drawn huge behind her. */
const LEADS = [
  ['gunjan', '₹1Cr', 'teal'],
  ['lakshmi', 'Board', 'red'],
  ['swapna', '$4M', 'pink'],
  ['buvaneswari', '₹5Cr', 'deep'],
  ['rajeshwari', '₹40L', 'red'],
  ['rajgeetha', '250', 'teal'],
  ['renimol', '+50%', 'pink'],
  ['nazra', 'Head', 'deep'],
  ['malini', 'Back', 'red'],
  ['prabhjot', 'Voice', 'teal'],
];

const RESULT = {
  gunjan: 'Stopped waiting. Pitched, and got a ₹1 crore+ role',
  lakshmi: 'From receptionist to board member',
  swapna: 'Software engineer to $4 million in revenue',
  buvaneswari: '“Not for women” to a ₹5 crore business',
  rajeshwari: 'From ₹17L to ₹40L a year',
  rajgeetha: 'Grew her team from 25 to 250 people',
};

export const IRON_STORIES = LEADS.map(([id, word, tone]) => {
  const w = womanById(id);
  return { ...w, word, tone, result: RESULT[id] || w.after, img: w.cut.img, ratio: w.cut.ratio };
});

/** Small round faces for "women across India are already in". */
export const STORY_FACES = [
  require('../../assets/il/stories/face-rajeshwari.jpg'),
  require('../../assets/il/stories/face-nazra.jpg'),
  require('../../assets/il/stories/face-renimol.jpg'),
  require('../../assets/il/stories/women/457.webp'),
  require('../../assets/il/stories/women/449.webp'),
  require('../../assets/il/stories/women/458.webp'),
  require('../../assets/il/stories/women/429.webp'),
  require('../../assets/il/stories/women/155.webp'),
];
