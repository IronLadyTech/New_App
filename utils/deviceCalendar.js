import { Linking, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/**
 * The phone's own calendar (APK 1.2.0+, expo-calendar). The app writes the event itself, so it
 * knows it was added (no "did you save it?" question) and it shows even when Google sync is off.
 * On an older APK the native module is missing: everything here reports "not available" and the
 * caller falls back to the Google Calendar link.
 */

const native = Platform.OS === 'web' ? null : requireOptionalNativeModule('ExpoCalendar');
// Loaded only when the native module exists, so an older APK never touches it.
const Cal = native ? require('expo-calendar/legacy') : null;

/** The app may write the event itself (Android; iPhones show their own "new event" sheet instead). */
export const deviceCalendarAvailable = Boolean(Cal) && Platform.OS === 'android';
/** iOS 17 and later show Apple's event sheet without any calendar permission. */
const iosSheet = Boolean(Cal) && Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) >= 17;

const IST_OFFSET_MIN = 330;

/** "20261128T090000" (India time) or "...Z" (UTC) or "20261128" (all day) → Date. */
function parseGoogleTime(v) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?$/.exec(String(v || ''));
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (h == null) return { date: new Date(Number(y), Number(mo) - 1, Number(d)), allDay: true };
  const utc = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
  return { date: new Date(z ? utc : utc - IST_OFFSET_MIN * 60000), allDay: false };
}

function param(url, key) {
  const v = (new RegExp(`[?&]${key}=([^&]*)`).exec(String(url || '')) || [])[1];
  if (v == null) return '';
  try {
    return decodeURIComponent(v.replace(/\+/g, ' '));
  } catch {
    return v;
  }
}

/** The event inside one of our Google Calendar links. */
export function eventFromCalendarUrl(url) {
  const [a, b] = param(url, 'dates').split('/');
  const start = parseGoogleTime(a);
  const end = parseGoogleTime(b);
  if (!start || !end) return null;
  return {
    title: param(url, 'text') || 'Iron Lady',
    startDate: start.date,
    endDate: end.date,
    allDay: start.allDay,
    notes: param(url, 'details') || undefined,
    location: param(url, 'location') || undefined,
  };
}

function pickCalendar(calendars) {
  const writable = calendars.filter((c) => c.allowsModifications && c.isVisible !== false);
  const google = (c) => /google/i.test(`${c.source?.type || ''} ${c.ownerAccount || ''}`);
  return (
    writable.find((c) => c.isPrimary && google(c)) ||
    writable.find((c) => google(c) && /@/.test(c.ownerAccount || '') && c.ownerAccount === c.name) ||
    writable.find((c) => c.isPrimary) ||
    writable.find(google) ||
    writable[0] ||
    null
  );
}

/**
 * Adds the event to her phone calendar. Returns its id, or null when it could not (no APK
 * support, permission refused, no writable calendar) so the caller can use the link instead.
 */
export async function addEventToDevice(event) {
  if (!deviceCalendarAvailable || !event) return null;
  try {
    const perm = await Cal.requestCalendarPermissionsAsync();
    if (perm?.status !== 'granted') return null;
    const calendar = pickCalendar(await Cal.getCalendarsAsync(Cal.EntityTypes.EVENT));
    if (!calendar) return null;
    const details = {
      title: event.title,
      startDate: event.startDate,
      endDate: event.endDate,
      allDay: event.allDay,
      notes: event.notes,
      location: event.location,
      timeZone: 'Asia/Kolkata',
    };
    let id = null;
    try {
      id = await Cal.createEventAsync(calendar.id, event.allDay ? details : { ...details, alarms: [{ relativeOffset: -30 }] });
    } catch {
      // Some phones' calendars refuse a reminder: the event matters more than the reminder.
      id = await Cal.createEventAsync(calendar.id, details);
    }
    if (!id) return null;
    // Read it back: the button may only turn green for an event that is really there.
    const saved = await Cal.getEventAsync(String(id));
    return saved?.id ? String(id) : null;
  } catch {
    return null;
  }
}

/**
 * The phone's own "new event" page, already filled in; she presses Save there. For phones where the
 * app may not write (permission refused, no account) and for iPhones.
 * Returns 'saved', 'left' (iPhone: she closed it), 'opened' (Android cannot tell) or null.
 */
export async function openNewEventPage(event) {
  if (!event || !(iosSheet || deviceCalendarAvailable)) return null;
  try {
    const r = await Cal.createEventInCalendarAsync({
      title: event.title,
      startDate: event.startDate,
      endDate: event.endDate,
      allDay: event.allDay,
      notes: event.notes,
      location: event.location,
      timeZone: 'Asia/Kolkata',
    });
    if (Platform.OS === 'ios') return r?.action === 'saved' ? 'saved' : 'left';
    return 'opened';
  } catch {
    return null;
  }
}

/** The id of an event with this title and start in her calendar, or null (also when we may not look). */
export async function findEventOnDevice(event) {
  if (!deviceCalendarAvailable || !event) return null;
  try {
    const perm = await Cal.getCalendarPermissionsAsync();
    if (perm?.status !== 'granted') return null;
    const ids = (await Cal.getCalendarsAsync(Cal.EntityTypes.EVENT)).map((c) => c.id);
    if (!ids.length) return null;
    const around = await Cal.getEventsAsync(ids, new Date(event.startDate.getTime() - 60000), new Date(event.endDate.getTime() + 60000));
    const hit = around.find((e) => String(e.title || '').trim() === event.title.trim());
    return hit ? String(hit.id) : null;
  } catch {
    return null;
  }
}

/**
 * Is the event still in her calendar? true / false, or null when the app cannot tell (no APK
 * support or no permission yet) — then nothing changes.
 */
export async function deviceEventExists(id) {
  if (!deviceCalendarAvailable || !id) return null;
  try {
    const perm = await Cal.getCalendarPermissionsAsync();
    if (perm?.status !== 'granted') return null;
    const ev = await Cal.getEventAsync(String(id));
    return Boolean(ev && ev.id);
  } catch (e) {
    // Not found → deleted. Anything else → unknown.
    // Android: EventNotFoundException "Event with id … could not be found" (deleted events too).
    return /could not be found|NOT_FOUND/i.test(`${e?.code || ''} ${e?.message || ''}`) ? false : null;
  }
}

/**
 * Shows the event in her calendar app: the calendar opens on its day and time. Opening the event
 * itself by its id failed in Google Calendar ("The requested event was not found") for an event
 * it had not synced yet, or one deleted there and still kept on the phone.
 */
export function openDeviceEvent(id, startDate) {
  if (!id && !startDate) return Promise.resolve(false);
  const at = startDate instanceof Date ? startDate.getTime() : NaN;
  const url = Number.isFinite(at) ? `content://com.android.calendar/time/${at}` : `content://com.android.calendar/events/${id}`;
  return Linking.openURL(url)
    .then(() => true)
    .catch(() => false);
}
