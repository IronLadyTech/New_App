/**
 * App usage for the CMS: time on each page and the main buttons tapped.
 *
 * Only page names and the fixed button names in constants/usageNames.js are counted, never
 * typed text. Counted in memory, sent as one small batch when the app goes to the background
 * and every few minutes while it is open, and kept on the phone until it has been sent.
 * Fire-and-forget: nobody ever waits for it, and a failure is silent.
 */
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';
import { todayIsoIST } from '../utils/lepDailyPractice';

const KEY = 'il_usage_queue_v1';
const SEND_EVERY_MS = 5 * 60 * 1000;
const NEW_VISIT_MS = 30 * 60 * 1000;
/** A page left open longer than this in one go was forgotten (a browser tab), not used. */
const LONGEST_MS = 2 * 3600 * 1000;
const MAX_WAITING = 20;

const empty = () => ({ visits: 0, screens: {}, taps: {} });
let who = null; // { phone } for a guest, { uid, segment } for a learner
let now = empty();
let screen = null;
let since = 0; // when the current page started counting; 0 while not counting
let leftAt = 0;
let last = { id: null, at: 0 }; // who was counted last, and until when
let timer = null;
let sending = false;

const inFront = () => AppState.currentState !== 'background' && AppState.currentState !== 'inactive';

function stopClock() {
  if (screen && since) {
    const row = (now.screens[screen] = now.screens[screen] || [0, 0]);
    row[0] += Math.min(LONGEST_MS, Math.max(0, Date.now() - since)) / 1000;
  }
  since = 0;
}

function startClock() {
  since = who && screen && inFront() ? Date.now() : 0;
}

/** The page now showing. `params.id` tells the program pages apart. */
export function usageScreen(name, params) {
  const id = name === 'ProgramDetail' && /^[a-z0-9]{1,10}$/.test(String(params?.id || '')) ? `.${params.id}` : '';
  const next = name ? `${name}${id}` : null;
  if (next === screen) return;
  stopClock();
  screen = next;
  if (who && screen) (now.screens[screen] = now.screens[screen] || [0, 0])[1] += 1;
  startClock();
}

/** A main button was tapped. `name` is one of USAGE_TAPS. */
export function usageTap(name) {
  if (who && name) now.taps[name] = (now.taps[name] || 0) + 1;
}

async function readQueue() {
  try {
    const list = JSON.parse((await AsyncStorage.getItem(KEY)) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

// One change to the saved list at a time, so two never overwrite each other.
let turn = Promise.resolve();
function changeQueue(fn) {
  turn = turn
    .then(async () => AsyncStorage.setItem(KEY, JSON.stringify(fn(await readQueue()).slice(-MAX_WAITING))))
    .catch(() => {});
  return turn;
}

/** Close the batch being counted and send everything still waiting. */
export async function flushUsage() {
  if (!who) return;
  const counting = since > 0;
  stopClock();
  if (counting) startClock();
  const screens = Object.fromEntries(Object.entries(now.screens).map(([k, [sec, views]]) => [k, [Math.round(sec), views]]));
  if (now.visits || Object.keys(now.taps).length || Object.values(screens).some(([s, v]) => s || v)) {
    const batch = {
      ...who,
      id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
      day: todayIsoIST(),
      visits: now.visits,
      screens,
      taps: now.taps,
    };
    now = empty();
    await changeQueue((list) => [...list, batch]);
  }
  if (sending) return;
  sending = true;
  try {
    for (const batch of await readQueue()) {
      const { uid, ...data } = batch;
      // A learner's batch can only be sent while she is the one signed in.
      if (uid && uid !== who?.uid) continue;
      await httpsCallable(functions, 'trackAppUsage')(data);
      await changeQueue((list) => list.filter((b) => b.id !== batch.id));
    }
  } catch {
    // offline: they go with the next one
  } finally {
    sending = false;
  }
}

/** Who is using the app. null stops counting (signed out, demo, CMS preview). */
export function setUsagePerson(next) {
  const same = JSON.stringify(next || null) === JSON.stringify(who);
  if (same) return;
  stopClock();
  if (who) {
    last = { id: who.uid || who.phone, at: Date.now() };
    flushUsage();
  }
  who = next || null;
  now = empty();
  clearInterval(timer);
  timer = null;
  if (!who) return;
  // The app's screens can start twice on opening: the same person a moment later is one visit.
  if (last.id !== (who.uid || who.phone) || Date.now() - last.at > NEW_VISIT_MS) now.visits = 1;
  if (screen) now.screens[screen] = [0, 1];
  startClock();
  timer = setInterval(() => inFront() && flushUsage(), SEND_EVERY_MS);
}

AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    if (who && leftAt && Date.now() - leftAt > NEW_VISIT_MS) now.visits += 1;
    leftAt = 0;
    if (!since) startClock();
    return;
  }
  if (leftAt) return;
  leftAt = Date.now();
  stopClock();
  flushUsage();
});
