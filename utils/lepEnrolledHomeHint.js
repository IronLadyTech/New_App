import { resolveMeetingJoinUrl } from './openMeetingUrl';
import { addCalendarDays } from './lepBatchSchedule';
import { nextCmsBatchSession, upcomingRawCmsSessions } from './cmsBatchSessions';
import { day1CalendarUrl, formatLepDay, lepSessionCalendarUrl } from './registeredHomeData';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseLocal(iso) {
  const [y, m, d] = String(iso || '').split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function fmtShort(iso) {
  const d = parseLocal(iso);
  if (!d) return '';
  return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
}

/** CMS stores 24h `19:00`; home shows `7:00 PM`. */
function clockLabel(timeStr) {
  const raw = String(timeStr || '').trim();
  if (!raw) return '';
  if (/am|pm/i.test(raw)) return raw.replace(/\s+/g, ' ');
  const m = /^(\d{1,2}):(\d{2})$/.exec(raw);
  if (!m) return raw;
  let h = Number(m[1]);
  const min = m[2];
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${min} ${ap}`;
}

function hoursLine(startTime, endTime, fallbackMeta) {
  const start = clockLabel(startTime);
  const end = clockLabel(endTime);
  if (start && end) return `${start} – ${end} IST`;
  if (start) return `${start} IST`;
  return fallbackMeta || '';
}

function durationHours(startTime, endTime) {
  const parse = (t) => {
    const label = clockLabel(t);
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label);
    if (!m) return null;
    let h = Number(m[1]) % 12;
    if (m[3].toUpperCase() === 'PM') h += 12;
    return h + Number(m[2]) / 60;
  };
  const a = parse(startTime);
  const b = parse(endTime);
  if (a == null || b == null || b <= a) return 1;
  return Math.max(0.5, Math.round((b - a) * 2) / 2); // 7:00 to 8:30 is an hour and a half
}

/** The calendar link of one batch session. Home and Schedule share it, so a session is never added twice. */
export function sessionCalendarUrl(s) {
  const iso = String(s?.date || s?.dateIso || '').slice(0, 10);
  if (!iso) return '';
  return lepSessionCalendarUrl({
    iso,
    clockLabelText: clockLabel(s.startTime || '') || '9:00 AM',
    title: `LEP · ${s.title}`,
    durationHours: durationHours(s.startTime || '', s.endTime || ''),
  });
}

/** Orientation + intensive weekend only (registered home / pre–Day 1 My Program). */
export const LEP_REGISTERED_INTENSIVE_CODES = new Set(['S0', 'S1', 'S2']);

/**
 * Enrolled home “Next live session” card.
 *
 * Day-of-week + clock come from the fixed LEP journey template
 * (Orientation Thu 7 PM, Day 1 Sat 9 AM–7 PM, …).
 * CMS / Zoho only supply which Day 1 Saturday this batch is, and Zoom links
 * (or a rare time/title override) when ops change something.
 *
 * @param {object|null} cmsBatch
 * @param {{ day1Iso?: string, registeredIntensiveOnly?: boolean }} [opts]
 */
export function buildUpcomingSessionCard(cmsBatch, opts = {}) {
  const day1 = String(cmsBatch?.day1Date || opts.day1Iso || '').slice(0, 10);
  const day2 = day1 ? addCalendarDays(day1, 1) : '';
  const anchor = cmsBatch || (day1 ? { day1Date: day1, sessions: [] } : null);
  const sessionCodes = opts.registeredIntensiveOnly ? LEP_REGISTERED_INTENSIVE_CODES : null;
  const coming = upcomingRawCmsSessions(anchor, new Date(), { day1Iso: day1, sessionCodes });
  const raw = coming[0] || null;
  const card = sessionCodes
    ? null
    : nextCmsBatchSession(anchor, new Date(), { day1Iso: day1 });

  if (raw || card?.title) {
    const dateIso = raw?.date ? String(raw.date).slice(0, 10) : '';
    const title = raw?.title || card?.title || 'Upcoming session';
    const startTime = raw?.startTime || '';
    const endTime = raw?.endTime || '';
    const joinLink = resolveMeetingJoinUrl(String(raw?.joinLink || card?.linkUrl || '').trim());
    const hours = hoursLine(startTime, endTime, card?.meta);
    const calendarUrl = dateIso
      ? lepSessionCalendarUrl({
          iso: dateIso,
          clockLabelText: clockLabel(startTime) || '9:00 AM',
          title: `LEP · ${title}`,
          durationHours: durationHours(startTime, endTime),
        })
      : day1
        ? day1CalendarUrl(day1, '9:00 AM')
        : '';
    return {
      kicker: 'Next live session',
      title,
      iso: dateIso,
      when: dateIso ? fmtShort(dateIso) : card?.doneMeta || 'On your schedule',
      hours,
      joinLink,
      calendarUrl,
      // The sessions after this one: once this one is in her calendar, Home offers the next.
      later: coming
        .slice(1, 10)
        .map((s) => ({ title: s.title, when: fmtShort(String(s.date).slice(0, 10)), calendarUrl: sessionCalendarUrl(s) }))
        .filter((s) => s.calendarUrl),
      ready: Boolean(joinLink),
      code: raw?.code || '',
      // Live: from 15 minutes before it starts until it ends (Home shows LIVE + Join only).
      live: (() => {
        const start = Date.parse(raw?.startAt || '');
        const end = Date.parse(raw?.endAt || '');
        const t = Date.now();
        return Number.isFinite(start) && Number.isFinite(end) && t >= start - 15 * 60000 && t <= end;
      })(),
    };
  }

  if (sessionCodes && day1 && !raw) {
    return {
      kicker: 'Live sessions',
      title: 'Orientation, Day 1 & Day 2',
      when: 'Your intensive weekends are on your calendar',
      hours: '',
      joinLink: '',
      calendarUrl: day1CalendarUrl(day1, '9:00 AM'),
      ready: false,
      code: '',
    };
  }

  // Only while the weekend is still ahead: a past one is not something to add to a calendar.
  if (day1 && day2 && new Date(`${day2}T19:00:00+05:30`) > new Date()) {
    return {
      kicker: 'Live Weekend Boardroom',
      iso: day1,
      title: cmsBatch?.name || 'Leadership Essentials program',
      when: `${fmtShort(day1)} – ${fmtShort(day2)}`,
      hours: '9:00 AM – 7:00 PM IST (both days)',
      joinLink: '',
      calendarUrl: day1CalendarUrl(day1, '9:00 AM'),
      ready: false,
      code: '',
    };
  }

  return {
    kicker: 'Live sessions',
    title: 'Your next session',
    when: 'Dates appear when your batch is linked',
    hours: '',
    joinLink: '',
    calendarUrl: '',
    ready: false,
    code: '',
  };
}

function isDailyPrinciplePractice(item) {
  if (!item || item.done) return false;
  if (item.practiceId === 'lep-principle') return true;
  return /^Revise Principle \d+/i.test(String(item.title || ''));
}

function weekFocusPracticeItem(practice) {
  return (practice || []).find(
    (p) =>
      !p.done &&
      (String(p.id || '').startsWith('week-') ||
        /next for this week/i.test(String(p.meta || '')))
  );
}

function practiceWhisperLine(item) {
  if (!item?.title) return '';
  const t = String(item.title);
  if (/^Revise Principle/i.test(t)) return `${t} — say it out loud once today.`;
  if (/27 Principles/i.test(t) && !/^Watch/i.test(t)) {
    return `Watch the 27 Principles session — then note one you will use this week.`;
  }
  if (/Shameless|Differentiated Brand|brand roadmap/i.test(t)) {
    return `${t} — watch or prep before your live session.`;
  }
  return `${t} — that keeps your streak honest.`;
}

/**
 * Live whisper for this learner — never nudges a completed due/task.
 * Priority: urgent dues → this week’s journey task → other dues → daily principle → session → streak.
 */
/** Without her name the line would start "today's next step…": sentences start with a capital. */
export function enrolledWhisperFallback(args) {
  const line = buildEnrolledWhisper(args);
  return line ? line.charAt(0).toUpperCase() + line.slice(1) : line;
}

function buildEnrolledWhisper({
  name = '',
  nextSession = null,
  nextTaskTitle = '',
  nextTaskId = null,
  dueItems = [],
  practice = [],
  ritualsUnlocked = false,
  practiceDoneToday = 0,
  practiceTotalToday = 0,
  currentStreak = 0,
} = {}) {
  const first = String(name || '').trim().split(/\s+/)[0] || '';
  const hi = first ? `${first}, ` : '';

  const openDues = (dueItems || []).filter((d) => !d.done);
  const urgent = openDues.find((d) => d.urgent || /overdue|today|tomorrow|live today/i.test(String(d.due || '')));
  if (urgent?.title) {
    return `${hi}${urgent.title} is ${String(urgent.due || 'due soon').toLowerCase()}. Finish it before the live room.`;
  }

  const weekItem = weekFocusPracticeItem(practice);
  if (weekItem?.title) {
    return `${hi}today's next step: ${practiceWhisperLine(weekItem)}`;
  }

  if (openDues[0]?.title) {
    return `${hi}${openDues[0].title} is still open this week. Clear it while you have momentum.`;
  }

  const dueDoneIds = new Set(
    (dueItems || []).filter((d) => d.done && d.taskId).map((d) => d.taskId)
  );
  const nextStillOpen =
    nextTaskTitle &&
    (!nextTaskId || !dueDoneIds.has(nextTaskId));
  if (nextStillOpen) {
    return `${hi}pick up ${nextTaskTitle} next — it keeps you current with your cohort.`;
  }

  const dailyPrinciple = (practice || []).find((p) => isDailyPrinciplePractice(p));
  if (dailyPrinciple?.title) {
    return `${hi}today's next step: ${practiceWhisperLine(dailyPrinciple)}`;
  }

  const openPractice = (practice || []).find((p) => !p.done);
  if (openPractice?.title) {
    return `${hi}today's next step: ${practiceWhisperLine(openPractice)}`;
  }

  if (nextSession?.title) {
    const when = nextSession.meta || nextSession.doneMeta || nextSession.date || 'soon';
    return `${hi}your next live session is ${nextSession.title} — ${when}. Join a few minutes early.`;
  }

  if (practiceTotalToday > 0 && practiceDoneToday >= practiceTotalToday) {
    if (currentStreak >= 2) {
      return `${hi}${currentStreak}-day streak and today’s practice is done. Rest the checklist — show up sharp for the next live room.`;
    }
    return `${hi}today’s practice is done. You’re clear for now — come back tomorrow or open My Program for the next milestone.`;
  }

  if (!ritualsUnlocked) {
    return `${hi}pre-work and Day 1–2 set the foundation. Your 5 Rituals unlock after the intensive weekend.`;
  }

  return `${hi}you’re caught up. Protect the streak tomorrow — the women who show up daily walk into live sessions ready.`;
}

export function formatUpcomingWeekendLine(day1Iso) {
  if (!day1Iso) return '';
  const day2 = addCalendarDays(day1Iso, 1);
  const a = formatLepDay(day1Iso);
  const b = formatLepDay(day2);
  return a && b ? `${a} – ${b}` : a || '';
}
