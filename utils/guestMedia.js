/**
 * Podcast episodes, C-suite talks, community videos and practice drills that CX adds in the CMS
 * (Guest app). They join the built-in ones, newest first, in the same shape, so every shelf,
 * table, list and video page shows them without any change of its own.
 */
import { GUEST_KINDS } from '../constants/cms';
import { LESSON_VIDEOS } from '../constants/lessonAssets';
import { VIDEO_SECONDS } from '../constants/videoDurations';
import { WATCH_EXTRA } from '../constants/watchMeta';
import { COMMUNITY_VIDEOS, CSUITE_HOME, DRILLS, DRILL_GUIDES, EPISODES } from '../screens/guest/guestData';
import { shownItems } from './mediaLayout';
import { youtubeIdFromUri } from './videoSource';

const BUILT_IN = {
  [GUEST_KINDS.PODCAST]: EPISODES,
  [GUEST_KINDS.CSUITE]: CSUITE_HOME,
  [GUEST_KINDS.COMMUNITY]: COMMUNITY_VIDEOS,
  [GUEST_KINDS.DRILL]: DRILLS,
};
const SERIES = {
  [GUEST_KINDS.PODCAST]: 'Iron Lady Speaks',
  [GUEST_KINDS.CSUITE]: 'C-suite Speaks',
  [GUEST_KINDS.COMMUNITY]: 'Community video',
};

/**
 * YouTube titles often come in "fancy" letters (𝗦𝗮𝗹𝗲𝘀, Ｓａｌｅｓ). Those are separate characters that no
 * app font has, so the phone shows them in its own font. This gives the normal letters back.
 */
const FANCY = /[\u{1D400}-\u{1D7FF}\uFF01-\uFF5E\u210A-\u2113\u2115\u2119-\u211D\u2124\u2128\u212C\u212D\u212F-\u2131\u2133\u2134]/gu;
export const normalLetters = (v) => String(v ?? '').replace(FANCY, (c) => c.normalize('NFKC'));
export const plainText = (v) => normalLetters(v).trim();

/** Her list as last loaded (built-in until then). For pages opened from a list. */
const loaded = {};
export const guestMediaList = (kind) => loaded[kind] || BUILT_IN[kind] || [];

/** Any YouTube link people paste (share, shorts, live) → the form the app's player knows. */
export function cleanYoutubeUrl(url) {
  const raw = String(url || '').trim();
  const id = youtubeIdFromUri(raw) || raw.match(/youtu\.?be[^\s]*?(?:[?&]v=|\/(?:shorts|live|embed|v)\/)([A-Za-z0-9_-]{11})/)?.[1];
  return id ? `https://youtu.be/${id}` : '';
}

function videoItem(kind, row) {
  const url = cleanYoutubeUrl(row.url);
  const title = plainText(row.title);
  if (!url || !title) return null;
  const videoId = youtubeIdFromUri(url);
  const assetKey = `cms:${row.id}`;
  const mins = Number(row.minutes) || 0;
  const who = [row.who, row.role].map(plainText).filter(Boolean).join(' · ') || 'Iron Lady';
  LESSON_VIDEOS[assetKey] = url;
  if (mins) VIDEO_SECONDS[assetKey] = Math.round(mins * 60);
  WATCH_EXTRA[assetKey] = {
    tag: SERIES[kind],
    series: SERIES[kind],
    takeaways: plainText(row.body).split('\n').map((l) => l.trim()).filter(Boolean),
  };
  return {
    assetKey,
    title,
    who,
    person: who,
    meta: who,
    min: mins ? `${Math.round(mins)} min` : 'Video',
    img: { uri: row.imageUrl || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` },
    ...(row.cutUrl ? { seat: [{ uri: row.cutUrl }, Number(row.cutRatio) || 0.7] } : {}),
    // The C-Suite League covers all have the speaker on the left, so the table can show just her.
    ...(kind === GUEST_KINDS.CSUITE && !row.imageUrl ? { speakerLeft: true } : {}),
  };
}

const guides = {};
export const DRILL_STEP_NUMBERS = [1, 2, 3, 4];

function drillItem(row) {
  const title = String(row.title || '').trim();
  const steps = DRILL_STEP_NUMBERS.filter((n) => String(row[`step${n}`] || '').trim()).map((n, i) => {
    const mode = row[`mode${n}`] || 'say';
    return {
      n: String(i + 1).padStart(2, '0'),
      t: row[`step${n}`].trim(),
      d: String(row[`how${n}`] || '').trim(),
      ...(mode === 'write' ? { input: 'Write it here...' } : { mode, secs: Math.max(5, Number(row[`secs${n}`]) || 20) }),
    };
  });
  if (!title || !steps.length) return null;
  const mins = Math.max(1, Number(row.minutes) || 3);
  const id = `cms:${row.id}`;
  const words = title.split(' ');
  const half = Math.ceil(words.length / 2);
  guides[id] = {
    kicker: `Practice · ${mins} min`,
    title: [words.slice(0, half).join(' '), words.slice(half).join(' ')],
    tagline: String(row.body || '').trim(),
    steps,
    done: 'Practice complete',
  };
  return { id, title, meta: `${mins} min · Practice`, tag: 'Practice', icon: 'bolt', task: String(row.body || '').trim() || title };
}

export const drillGuide = (id) => guides[id] || DRILL_GUIDES[id] || DRILL_GUIDES.silence;

/** CMS rows first, then what is built into the app, without what staff took out of it. */
export function withBuiltIn(kind, rows, base = BUILT_IN[kind], layout = { hidden: [] }) {
  const added = (rows || []).map((r) => (kind === GUEST_KINDS.DRILL ? drillItem(r) : videoItem(kind, r))).filter(Boolean);
  // Drills are a set she knows: new ones join at the end. Videos open with the newest.
  const list = shownItems(!added.length ? base : kind === GUEST_KINDS.DRILL ? [...base, ...added] : [...added, ...base], layout);
  if (base === BUILT_IN[kind]) loaded[kind] = list;
  return list;
}
