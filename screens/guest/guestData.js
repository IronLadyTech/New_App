import { COVER } from '../lep/lepData';
import { videoLength } from '../../constants/videoDurations';
import { COMMUNITY_ASSET_KEYS, CSUITE_ASSET_KEYS, PODCAST_ASSET_KEYS } from '../../constants/lessonAssets';

export const FACE = require('../../assets/il/suvarna-face.jpg');
export const MC_COVER = require('../../assets/il/mc-evenings.jpg');

export const PROGRAM_PATH = [
  { id: 'mc', code: 'MC', meta: '2 evenings', fill: '#ED1D24' },
  { id: 'lep', code: 'LEP', meta: '1 month', fill: '#C41E21' },
  { id: '100bm', code: '100BM', meta: '6 months', fill: '#113744' },
  { id: 'mbw', code: 'MBW', meta: '1 year', fill: '#3A4A4E' },
];

export const PROGRAM_CARDS = [
  {
    id: 'mc',
    num: '01',
    badge: 'START HERE',
    title: 'Masterclass',
    body: 'Two evenings, live — Tue 7:00 PM and Wed 6:30 PM · four of the 27 principles: BHAG, branding, shameless pitching, negotiation.',
    chips: ['2 evenings', '4 of 27 principles', 'Twice a week'],
    img: MC_COVER,
  },
  {
    id: 'lep',
    num: '02',
    badge: 'MOST CHOSEN',
    title: 'Leadership Essentials Program',
    body: 'A 4-week personal transformation sprint — from your first belief-shift to your certificate.',
    chips: ['1 month', 'Certification', 'Starts every Saturday'],
  },
  {
    id: '100bm',
    num: '03',
    badge: 'BOARD-READY',
    title: '100 Board Members',
    body: 'A 6-month board-readiness journey — build the profile, pitch and presence a board expects.',
    chips: ['6 months', 'Online', 'Starts every month'],
  },
  {
    id: 'mbw',
    num: '04',
    badge: 'BY APPLICATION',
    title: 'C-Suite League',
    body: 'Master of Business Warfare: one year from capability to command — four powerful in-person sessions.',
    chips: ['1 year', '4 in-person sessions', '~5 batches a year'],
  },
];

/** First steps for a guest: one line to read, one small thing to do. Iron Lady's own words. */
export const DRILLS = [
  { id: 'silence', title: 'Declare Your Dream', meta: '1 min · Dream', tag: 'Dream', icon: 'campaign' },
  { id: 'pose', title: 'Strengthen Your Strengths', meta: '2 min · Strengths', tag: 'Strengths', icon: 'fitness-center' },
  { id: 'journal', title: 'Let Go of One Blocker', meta: '1 min · Blocker', tag: 'Blocker', icon: 'lock-open' },
];

export const DRILL_GUIDES = {
  silence: {
    kicker: 'First step · 1 min',
    title: ['Declare', 'Your Dream'],
    tagline: 'Saying it out loud begins your journey.',
    steps: [
      {
        n: '01',
        t: 'Write your dream',
        d: 'The one thing you want to reach. Not the safe one, the real one.',
        input: 'I will...',
        min: 2,
      },
      {
        n: '02',
        t: 'Say it out loud',
        d: 'Clearly, like it is already decided.',
        mode: 'say',
        secs: 15,
      },
      {
        n: '03',
        t: 'Hold the silence',
        d: 'Say it once more, then stay quiet. Feel it.',
        mode: 'hush',
        secs: 10,
        start: 'Hold the silence',
      },
    ],
    done: 'Your journey has begun',
  },
  pose: {
    kicker: 'First step · 2 min',
    title: ['Strengthen', 'Your Strengths'],
    tagline: 'Build on what you are good at.',
    steps: [
      {
        n: '01',
        t: 'Write three strengths',
        d: 'Three things you are good at.',
        input: 'I am good at...',
      },
      {
        n: '02',
        t: 'Build on one',
        d: 'Are you growing these, or only worrying about your weaknesses? Pick one strength to grow this week.',
        input: 'This week I will grow...',
      },
    ],
    done: 'Strength-based excellence starts now',
  },
  journal: {
    kicker: 'First step · 1 min',
    title: ['Let Go of', 'One Blocker'],
    tagline: 'One less thing holding you back.',
    steps: [
      {
        n: '01',
        t: 'Name one blocker',
        d: 'One challenge that keeps you stuck as a woman.',
        input: 'I am stuck with...',
      },
      {
        n: '02',
        t: 'Let it go today',
        d: 'Decide you are done with it. Write how.',
        input: 'Today I let go by...',
      },
    ],
    done: 'Begin your journey',
  },
};

export const REELS = ['Boardroom confidence', 'Negotiation', 'Strategy'];

export const PRINCIPLES_PREVIEW = [
  { n: '01', title: 'Own the Room Before You Speak' },
  { n: '02', title: 'Say No Without Explaining' },
];

export const TOPICS = [
  { title: 'Executive presence', icon: 'mic' },
  { title: 'Negotiation & pay', icon: 'emoji-events' },
  { title: 'Personal brand & LinkedIn', icon: 'share' },
  { title: 'Office politics', icon: 'groups' },
  { title: 'Career comeback', icon: 'east' },
  { title: 'Board readiness', icon: 'crop-square' },
  { title: 'Starting up', icon: 'check' },
  { title: 'Maximise, not balance', icon: 'schedule' },
];

const EPISODE_META = [
  {
    title: 'The One Notch Up: A Global CEO’s Blueprint for Leadership',
    person: 'Simon Newman · Co-Founder & Chairman, Iron Lady',
    host: 'Suvarna Hegde, Founder & CEO',
    min: '46 min',
    img: COVER.speaks06,
    featured: true,
  },
  {
    title: "The ‘Remote Factory Girl’ — who rules manufacturing boardrooms now",
    person: 'Priyanka Singla · manufacturing leader',
    min: '61 min',
    img: COVER.speaks05,
  },
  {
    title: 'From Invisible to Unstoppable | Inside the mind of a global technology leader',
    person: 'Charu Sharma · global technology leader',
    min: '44 min',
    img: COVER.speaks04c,
  },
  {
    title: '“My Work Will Speak for Me” — the biggest myth she broke after 21 years',
    person: 'Mohini Hanwate · Global Quality Lead',
    min: '36 min',
    img: COVER.speaks04m,
  },
  {
    title: 'From invisible legal head to global board member',
    person: 'Lakshmi Nayak · board member, global MNC',
    min: '72 min',
    img: COVER.speaks02,
  },
  {
    title: 'The 11×11 Mission: building a healthcare ecosystem',
    person: 'Pushpalatha · healthcare entrepreneur',
    min: '74 min',
    img: COVER.speaks01,
  },
];

export const EPISODES = EPISODE_META.map((ep, i) => ({
  ...ep,
  assetKey: PODCAST_ASSET_KEYS[i],
  // the real length of the episode, not a typed one
  min: videoLength(PODCAST_ASSET_KEYS[i], ep.min),
}));

const CSUITE_META = [
  { title: 'From chaos to cyber resilience', who: 'Priyanka Sunder · Cybersecurity', tag: 'C-suite', img: COVER.priyanka },
  { title: 'Pygmalion Effect in Management', who: 'Kamini Chawla · Leadership', tag: 'C-suite', img: COVER.kamini },
  { title: 'Print isn’t dying. It’s evolving.', who: 'Rekha Sharma · Media', tag: 'C-suite', img: COVER.rekha },
  { title: 'Technology isn’t a cost. It’s a growth multiplier.', who: 'Radhika Sharma · Technology', tag: 'C-suite', img: COVER.radhika },
  { title: 'What is your 20-mile march?', who: 'Suma Bhat · Product', tag: 'C-suite', img: COVER.suma },
  { title: 'Predictability comes from teams that feel safe to speak', who: 'Varsha Fulzele · Delivery', tag: 'C-suite', img: COVER.varsha },
  { title: 'Stop jumping to solutions', who: 'Smriti Mishra · Product', tag: 'C-suite', img: COVER.smriti },
  { title: 'Turn people insight into impact', who: 'Meghna Makkar · HR', tag: 'C-suite', img: COVER.meghna },
  { title: 'Human API & program management', who: 'Divya Mona · Programs', tag: 'C-suite', img: COVER.divya },
  { title: 'AI accelerates. Governance protects.', who: 'Poornima George · AI', tag: 'C-suite', img: COVER.poornima },
];

export const CSUITE_HOME = CSUITE_META.map((item, i) => ({
  ...item,
  assetKey: CSUITE_ASSET_KEYS[i],
}));

const COMMUNITY_META = [
  {
    title: "75+ Iron Ladies who've reached the 1 crore income!",
    meta: '100BM and LEP',
    img: require('../../assets/il/community-75-crore.jpg'),
  },
  {
    title: '26th April — Winning Ways for Women with Indra Nooyi',
    meta: '100BM and LEP',
    img: require('../../assets/il/community-indra-nooyi.jpg'),
  },
];

export const COMMUNITY_VIDEOS = COMMUNITY_META.map((item, i) => ({
  ...item,
  assetKey: COMMUNITY_ASSET_KEYS[i],
}));

export const WINS = [
  {
    icon: 'emoji-events',
    title: '75+ Iron Ladies who’ve reached the 1 crore income!',
    sub: 'Community video · Watch now',
  },
  { icon: 'east', title: 'Promoted to VP in 3 months', sub: 'Fintech · LEP batch of Mar 2026' },
  { icon: 'check', title: 'Closed a ₹62L enterprise deal', sub: 'SaaS sales · using the negotiation framework' },
  { icon: 'person', title: 'Raised a ₹2Cr seed round', sub: 'Founder · MBW alumna' },
];

export const HOME_SLIDES = [
  {
    kicker: 'Start here',
    program: 'Masterclass',
    title: 'Two evenings that change how you see your career.',
    body: 'Set your BHAG, find your market worth and learn to pitch without apology — 4 of the 27 principles, live.',
    chips: ['2 evenings · live', '4 of 27 principles'],
    cta: 'Explore Masterclass',
    id: 'mc',
    img: MC_COVER,
  },
  {
    kicker: 'Most chosen',
    program: 'Leadership Essentials Program',
    title: '4 weeks. One transformation.',
    body: 'Two full days live, then weekly practice — from identity to execution, with a certificate.',
    chips: ['1 month', 'Certificate'],
    cta: 'Begin Your Journey',
    id: 'lep',
  },
  {
    kicker: 'Board-ready',
    program: '100 Board Members',
    title: 'Six months to a board-ready profile.',
    body: 'Weekly live Q&A. Brand, visibility, governance, negotiation — fully online.',
    chips: ['6 months', 'Online'],
    cta: 'Explore',
    id: '100bm',
  },
  {
    kicker: 'By application',
    program: 'C-Suite League',
    title: 'From capability to command.',
    body: 'Four in-person intensives. Enterprise influence and board-ready authority.',
    chips: ['1 year', 'Closed cohort'],
    cta: 'Explore',
    id: 'mbw',
  },
];

export const STORIES = ['Promotion', 'Board seat', 'Comeback', 'Founder', 'Pay raise'];

export const CHALLENGE_DAYS = [
  { n: '1', t: 'Your BHAG', d: 'The goal big enough to scare you', on: true },
  { n: '2', t: 'Your worth', d: 'Projection and the 5x rule' },
  { n: '3', t: 'Your brand', d: 'A line people repeat about you' },
  { n: '4', t: 'Your ask', d: 'Negotiate for what you deserve' },
];

export const QOTD = [
  ['A', 'Stay quiet — good work speaks for itself.'],
  ['B', 'Thank him, then add one line: what you did and what it unlocks next.'],
  ['C', 'Email the leadership team later with the full details.'],
  ['D', 'Let it go this time and hope it’s noticed next quarter.'],
];
