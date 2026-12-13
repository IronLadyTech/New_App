import { useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { calendarKeyFromUrl } from './calendarLinks';
import {
  addEventToDevice,
  deviceCalendarAvailable,
  deviceEventExists,
  eventFromCalendarUrl,
  findEventOnDevice,
  openDeviceEvent,
  openNewEventPage,
} from './deviceCalendar';

export { calendarAllDay, calendarDates, calendarKeyFromUrl, googleCalendarUrl } from './calendarLinks';

/**
 * "Add to calendar" for every event and session in the app, with a remembered "added" state per
 * event, so a button she already used turns into a small green "In your calendar".
 *
 * Android: the app writes the event itself, reads it back, then opens it in her calendar so she
 * sees it there. It notices when she deletes it. If it may not write, her phone's own "new event"
 * page opens, filled in. iPhone: Apple's event sheet (iOS 17+). Last resort, the Google link.
 * A button turns green only when the event is known to be there (with the link, on her return).
 */

// v2: v1 marked an event as added as soon as the link opened, even when nothing was saved.
// A value is the date it was added ("2026-11-26") or { on, id } when the app wrote it itself.
const KEY = 'il.calendarAdded.v2';
let added = {};
let loaded = false;
const subs = new Set();

function notify() {
  subs.forEach((fn) => fn());
}

function save() {
  AsyncStorage.setItem(KEY, JSON.stringify(added)).catch(() => {});
}

/** Events the app wrote itself and she has since deleted go back to "Add to calendar". */
let checking = false;
async function dropDeleted() {
  if (!deviceCalendarAvailable || checking) return;
  checking = true;
  try {
    const gone = [];
    for (const [key, v] of Object.entries(added)) {
      if (v && typeof v === 'object' && v.id && (await deviceEventExists(v.id)) === false) gone.push(key);
    }
    if (gone.length) {
      added = { ...added };
      gone.forEach((k) => delete added[k]);
      save();
      notify();
    }
  } finally {
    checking = false;
  }
}

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    added = JSON.parse((await AsyncStorage.getItem(KEY)) || '{}') || {};
  } catch {
    added = {};
  }
  notify();
  dropDeleted();
  // Back in the app (she may have deleted an event in her calendar meanwhile).
  AppState.addEventListener('change', (s) => s === 'active' && dropDeleted());
}

export function isCalendarAdded(key) {
  return Boolean(key && added[key]);
}

/** The phone-calendar event id, when the app wrote the event itself. */
export function calendarEventId(key) {
  const v = key ? added[key] : null;
  return v && typeof v === 'object' ? v.id || null : null;
}

export function markCalendarAdded(key, eventId = null) {
  if (!key || (added[key] && !eventId)) return;
  const on = new Date().toISOString().slice(0, 10);
  added = { ...added, [key]: eventId ? { on, id: String(eventId) } : on };
  save();
  notify();
}

/**
 * Link path (older APK / no permission): the app cannot see her calendar, so it never asks —
 * the event counts as added once she has been to the calendar and comes back.
 */
function markWhenBack(key) {
  if (!key || Platform.OS === 'web') {
    markCalendarAdded(key);
    return;
  }
  let left = false;
  const sub = AppState.addEventListener('change', (state) => {
    if (state !== 'active') {
      left = true;
      return;
    }
    if (!left) return;
    sub.remove();
    markCalendarAdded(key);
  });
  // Never keep listening for long.
  setTimeout(() => sub.remove(), 30 * 60 * 1000);
}

/** On her return from the phone's "new event" page: is it there now? */
function lookWhenBack(key, event) {
  let left = false;
  const sub = AppState.addEventListener('change', (state) => {
    if (state !== 'active') {
      left = true;
      return;
    }
    if (!left) return;
    sub.remove();
    findEventOnDevice(event).then((id) => id && markCalendarAdded(key, id));
  });
  setTimeout(() => sub.remove(), 30 * 60 * 1000);
}

// A second tap while the first is still being saved must not add the event twice.
const busy = new Set();

/** Add the event to her calendar. `show: false` adds it without leaving the app ("Add all"). */
export async function addToCalendar(url, { show = true } = {}) {
  if (!url) return false;
  const key = calendarKeyFromUrl(url);
  if (busy.has(key)) return true;
  busy.add(key);
  try {
    const event = eventFromCalendarUrl(url);
    if (deviceCalendarAvailable) {
      const id = (await findEventOnDevice(event)) || (await addEventToDevice(event));
      if (id) {
        markCalendarAdded(key, id);
        if (show) await openDeviceEvent(id, event?.startDate);
        return true;
      }
    }
    if (!show) return false;
    const page = await openNewEventPage(event);
    if (page === 'saved') markCalendarAdded(key);
    if (page === 'opened') lookWhenBack(key, event);
    if (page) return true;
    return await openLinkFor(url, key);
  } finally {
    busy.delete(key);
  }
}

/** Adds several events quietly; returns how many are in her calendar now. */
export async function addAllToCalendar(urls) {
  let n = 0;
  for (const url of urls.filter(Boolean)) {
    if (isCalendarAdded(calendarKeyFromUrl(url)) || (await addToCalendar(url, { show: false }))) n += 1;
    else break; // it may not write here: the next ones would fail the same way
  }
  return n;
}

/** Only where the app writes events itself can it add many at once. */
export const canAddAll = deviceCalendarAvailable;

async function openLinkFor(url, key) {
  try {
    await Linking.openURL(url);
    markWhenBack(key);
    return true;
  } catch {
    return false;
  }
}

/** Tapping "In your calendar": open the event the app wrote, or add it again. */
export async function openAddedEvent(url) {
  const key = calendarKeyFromUrl(url);
  const id = calendarEventId(key);
  if (id && (await deviceEventExists(id)) === false) {
    // She deleted it in her calendar: add it again.
    added = { ...added };
    delete added[key];
    save();
    notify();
  } else if (id && (await openDeviceEvent(id, eventFromCalendarUrl(url)?.startDate))) {
    return true;
  }
  return addToCalendar(url);
}

/** True once this event is in her calendar (written by the app, or she confirmed it). */
export function useCalendarAdded(url) {
  const key = calendarKeyFromUrl(url);
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    subs.add(fn);
    load();
    return () => subs.delete(fn);
  }, []);
  return isCalendarAdded(key);
}
