import { useMemo } from 'react';
import { useArmyEventCalendar } from './useArmyEventCalendar';

/** Program names in full: guests do not know our short forms. */
const NAMES = [
  [/\bmbw\b/gi, 'C-Suite League'],
  [/\b100\s*bm\b/gi, '100 Board Members'],
  [/\blep\b/gi, 'Leadership Essentials Program'],
  [/\bmc\b/gi, 'Masterclass'],
  [/\b(cto|cxo|wtb|bhag|ai)\b/gi, (w) => w.toUpperCase()],
];

const CITY_WORDS = /^(blore|bangalore|bengaluru|mumbai|delhi|pune|hyderabad|chennai|kolkata|[\s/,&-])+$/i;

/** The sheet's shorthand as a name a guest reads: full program names, no "sir"/"mam", a city alone becomes a meetup. */
export function guestEventName(ev) {
  let t = NAMES.reduce((acc, [re, to]) => acc.replace(re, to), String(ev?.title || ''))
    .replace(/\s+(sir|mam|ma'am)\b/gi, '')
    .replace(/\bconfirmed\b/gi, '')
    .replace(/^[\s\-–—·:]+|^of\s+/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (ev?.mode === 'offline' && (!t || CITY_WORDS.test(t))) t = ev.city ? `Iron Lady meetup in ${ev.city}` : 'Iron Lady meetup';
  return t;
}

function todayIso() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

/**
 * A row a guest can come to: not members only, and a real event. Some sheet rows hold only a time
 * or a count, or a bare date kept free; a replay ("re run") still counts, it is shown as Replay.
 */
export function isGuestEvent(ev) {
  const title = String(ev?.title || '');
  if (!ev?.dateIso || ev.audience === 'members') return false;
  if (!/[a-z]{3}/i.test(title) || /^week\b/i.test(title)) return false;
  return !ev.placeholder || ev.rerun;
}

const byDate = (a, b) => a.dateIso.localeCompare(b.dateIso) || (a.startHour24 ?? 0) - (b.startHour24 ?? 0);

/**
 * Events from the Army sheet that a guest may attend: the upcoming ones soonest first, and the
 * ones that have happened, latest first (replays left out, they repeat an earlier talk).
 */
export function useGuestEvents() {
  const { events, loading } = useArmyEventCalendar();
  return useMemo(() => {
    const today = todayIso();
    const open = (events || []).filter(isGuestEvent);
    return {
      loading,
      upcoming: open.filter((ev) => ev.dateIso >= today).sort(byDate),
      past: open.filter((ev) => ev.dateIso < today && !ev.rerun).sort((a, b) => byDate(b, a)),
    };
  }, [events, loading]);
}
