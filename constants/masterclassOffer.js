import { usageTap } from '../services/appUsage';
import { Linking } from 'react-native';

/**
 * The Masterclass as sold on Iron Lady's own booking page. These are the built-in values: what CX
 * enters in CMS → Guest app → Masterclass dates comes first (hooks/useMasterclassOffer). The
 * booking page must show the same days and price. Checked 11 Dec 2026.
 */
export const MC_OFFER = {
  url: 'https://workshops.iamironlady.com/masterclass_app',
  price: '₹129',
  was: '₹499',
  start1: '19:00',
  end1: '20:30',
  start2: '18:30',
  end2: '20:30',
};

/** It runs twice a week: Tuesday with Wednesday, and Friday with Saturday (0 = Sunday). */
const WEEKLY = [
  { day: 2, start1: '19:00', end1: '20:30', start2: '18:30', end2: '20:30' },
  { day: 5, start1: '19:00', end1: '20:30', start2: '17:00', end2: '19:00' },
];

const DAY = 24 * 60 * 60 * 1000;
const IST = 5.5 * 60 * 60 * 1000;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const isoOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const validDate = (iso) => {
  const s = String(iso || '').trim();
  const t = /^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(`${s}T00:00:00Z`) : NaN;
  return Number.isFinite(t) && isoOf(t) === s;
};
const validTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || '').trim());
/** The moment a class starts, from India's date and clock. */
const at = (iso, time) => Date.parse(`${iso}T${time}:00Z`) - IST;
const clock = (t) => {
  const [h, m] = t.split(':').map(Number);
  return [`${h % 12 || 12}:${String(m).padStart(2, '0')}`, h < 12 ? 'AM' : 'PM'];
};
const timeRange = (a, b) => {
  const [t1, p1] = clock(a);
  const [t2, p2] = clock(b);
  return p1 === p2 ? `${t1} – ${t2} ${p2}` : `${t1} ${p1} – ${t2} ${p2}`;
};
const evening = (iso, start, end) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return { day: DAYS[d.getUTCDay()], date: String(d.getUTCDate()), month: MONTHS[d.getUTCMonth()], time: timeRange(start, end) };
};

/** The two evenings of a batch she has booked, for her seat card. */
export function masterclassEvenings(row) {
  if (!row || !validDate(row.date1) || !validTime(row.start1)) return null;
  const date2 = validDate(row.date2) ? row.date2 : row.date1;
  return {
    first: evening(row.date1, row.start1, validTime(row.end1) ? row.end1 : row.start1),
    second: evening(date2, validTime(row.start2) ? row.start2 : row.start1, validTime(row.end2) ? row.end2 : row.start1),
    /** True once the second evening has ended. */
    over: (now = Date.now()) => now > at(date2, validTime(row.end2) ? row.end2 : '23:59'),
  };
}

/** What is wrong with a CMS row, in words for the person typing it. Null when it is fine. */
export function masterclassRowError(row) {
  if (!validDate(row.date1) || !validDate(row.date2)) return 'Pick both dates.';
  if (String(row.date2).trim() <= String(row.date1).trim()) return 'Evening 2 must be after evening 1.';
  for (const k of ['start1', 'end1', 'start2', 'end2']) if (!validTime(row[k])) return 'Fill in all four times.';
  if (row.end1 <= row.start1 || row.end2 <= row.start2) return 'An evening must end after it starts.';
  if (row.url && !/^https:\/\/\S+$/.test(String(row.url).trim())) return 'The booking link must start with https://';
  return null;
}

/** "Tue 15 Dec and Wed 16 Dec": how a row is named in the CMS list. */
export function masterclassRowTitle(row) {
  if (!validDate(row.date1) || !validDate(row.date2)) return 'Masterclass';
  const n = (iso) => {
    const e = evening(iso, '00:00', '00:00');
    return `${e.day} ${e.date} ${e.month}`;
  };
  return `${n(row.date1)} and ${n(row.date2)}`;
}

/** The next weekly classes, soonest first, India time: shown until CX enters a batch in the CMS. */
export function automaticRows(now = Date.now()) {
  const ist = new Date(now + IST); // read with getUTC*: India's wall clock
  return WEEKLY.map(({ day, ...times }) => {
    let days = (day - ist.getUTCDay() + 7) % 7;
    if (days === 0 && now >= at(isoOf(ist.getTime()), times.start1)) days = 7;
    return { date1: isoOf(ist.getTime() + days * DAY), date2: isoOf(ist.getTime() + (days + 1) * DAY), ...times };
  }).sort((a, b) => a.date1.localeCompare(b.date1));
}

/** The one class to sell now: the soonest CMS row that has not started, or else the next weekly class. */
export function masterclassOffer(rows, now = Date.now()) {
  const coming = (rows || [])
    .filter((r) => !masterclassRowError(r) && at(r.date1, r.start1) > now)
    .sort((a, b) => at(a.date1, a.start1) - at(b.date1, b.start1));
  const next = coming[0];
  const o = { ...MC_OFFER, ...(next ? null : automaticRows(now)[0]) };
  Object.entries(next || {}).forEach(([k, v]) => {
    if (typeof v === 'string' && v.trim()) o[k] = v.trim();
  });
  // An old price only makes sense next to a price someone set with it.
  if (next && String(next.price || '').trim() && !String(next.was || '').trim()) o.was = '';
  const days = Math.round((Date.parse(`${o.date1}T00:00:00Z`) - Date.parse(`${isoOf(now + IST)}T00:00:00Z`)) / DAY);
  return {
    url: o.url,
    price: o.price,
    was: o.was,
    first: evening(o.date1, o.start1, o.end1),
    second: evening(o.date2, o.start2, o.end2),
    starts: days <= 0 ? (o.start1 < '16:00' ? 'Starts today' : 'Starts tonight') : days === 1 ? 'Starts tomorrow' : `Starts in ${days} days`,
    /** The row that was picked, or null when these are the built-in weekly dates. */
    row: next || null,
  };
}

/** Opens the booking page. `from` (home, stories, drill, masterclass) shows which screen sold the seat. */
export function bookMasterclass(from = 'home', url = MC_OFFER.url) {
  usageTap('book.mc');
  const tag = `utm_source=app&utm_medium=guest&utm_campaign=${encodeURIComponent(from)}`;
  return Linking.openURL(`${url}${url.includes('?') ? '&' : '?'}${tag}`).catch(() => {});
}
