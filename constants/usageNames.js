/** Plain names for CMS > App usage. Taps: the fixed list the app may count (services/appUsage.js). */
const PROGRAM = { mc: 'Masterclass', lep: 'LEP', '100bm': '100BM', mbw: 'MBW' };

export const USAGE_TAPS = {
  'book.mc': 'Book / pay: Masterclass',
  'book.lep': 'Book / pay: LEP',
  'book.100bm': 'Book / pay: 100BM',
  'book.mbw': 'Book / pay: MBW',
  'open.mc': 'Masterclass card',
  'open.lep': 'LEP card',
  'open.100bm': '100BM card',
  'open.mbw': 'MBW card',
  zoom: 'Join Zoom',
  whatsapp: 'WhatsApp group',
  call: 'Call us',
  share: 'Share',
  watch: 'Play a video',
  document: 'Open a document',
  stories: 'Stories',
  challenge: '4-Day Challenge',
  drill: 'Guest drill',
  moment: 'Take a moment card',
  practice: 'Ticked a practice or task',
  about: 'Iron Lady logo',
  signin: 'Already registered? Sign in',
};

const SCREENS = {
  GuestHome: 'Guest Home',
  Programs: 'Guest Programs',
  GuestMe: 'Guest profile',
  GuestStories: 'Guest stories',
  GuestWomen: 'Women of Iron Lady',
  GuestDrill: 'Guest drill',
  ChallengeHub: '4-Day Challenge',
  ChallengeDay: 'Challenge day',
  ChallengeComplete: 'Challenge day finished',
  ChallengeDone: 'Challenge finished',
  ChallengeBonus: 'Challenge bonus',
  AboutIronLady: 'About Iron Lady',
  EngageMediaList: 'Podcasts and talks list',
  Watch: 'Video player',
  LepHome: 'Learner Home',
  LepLearn: 'Learn',
  LepProgram: 'My Program',
  LepEngage: 'Engage',
  LepProgress: 'Progress',
  LepStories: 'Stories',
  LepWomen: 'Women of Iron Lady',
  CourseTask: 'Task',
  TaskDocument: 'Document',
  ProfileHome: 'Profile',
  GuideChat: 'IL Guide chat',
  RitualsDashboard: '5 Rituals',
  HelpSupport: 'Help',
};

export function usageScreenLabel(name) {
  if (SCREENS[name]) return SCREENS[name];
  const [base, id] = String(name).split('.');
  if (base === 'ProgramDetail') return `Program page${id ? `: ${PROGRAM[id] || id}` : ''}`;
  // "SessionCheckin" reads as "Session checkin".
  const words = String(name).replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const usageTapLabel = (name) => USAGE_TAPS[name] || name;

/** "45 sec", "12 min", "3 h 20 min" */
export function usageTime(seconds) {
  const s = Math.round(Number(seconds) || 0);
  if (s < 60) return `${s} sec`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
}
