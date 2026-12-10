/**
 * Crash diary, so intermittent crashes can be traced without a cable or a crash SDK.
 *
 * - JS errors (render errors caught by ErrorBoundary, and fatal errors that close the app):
 *   saved on the phone at once, with the screen she was on, and uploaded on the next open.
 * - Crashes in native code cannot be caught from JS. A session that never reached the
 *   background is marked "open"; if the next launch still finds it open and no JS crash was
 *   saved, it is recorded as "ended-unexpectedly" with the last screen.
 *
 * Uploads go to app_activity/{uid}/days/{day}.crashes (allowed by the existing rules), only for
 * a real signed-in learner. Never throws; never blocks the app.
 */
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { arrayUnion, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { todayIsoIST } from './lepDailyPractice';

const PENDING_KEY = 'il_crash_pending_v1';
const SESSION_KEY = 'il_crash_session_v1';
const MAX_PENDING = 6;

let lastScreen = null;
let sessionStartedAt = new Date().toISOString();
let installed = false;
let screenWriteTimer = null;

function baseInfo() {
  return {
    platform: Platform.OS,
    osVersion: String(Platform.Version || ''),
    appVersion: Constants.expoConfig?.version || null,
    updateId: Updates.updateId ? String(Updates.updateId).slice(0, 8) : 'embedded',
    screen: lastScreen,
    at: new Date().toISOString(),
  };
}

async function savePending(entry) {
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.push(entry);
    await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(list.slice(-MAX_PENDING)));
  } catch {
    /* nothing more we can do */
  }
}

function errorEntry(error, kind) {
  return {
    ...baseInfo(),
    kind,
    message: String(error?.message || error || 'unknown').slice(0, 300),
    stack: String(error?.stack || '').slice(0, 1500),
  };
}

function writeSession() {
  AsyncStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ ...baseInfo(), open: true, screen: lastScreen, startedAt: sessionStartedAt })
  ).catch(() => {});
}

/** Navigation calls this on every screen change (cheap: memory now, storage at most once a second). */
export function noteScreen(name) {
  if (!name || name === lastScreen) return;
  lastScreen = name;
  clearTimeout(screenWriteTimer);
  screenWriteTimer = setTimeout(() => {
    writeSession();
  }, 1000);
}

/** ErrorBoundary: a render error she saw as "Something went wrong". */
export function recordRenderError(error, info) {
  const entry = errorEntry(error, 'render');
  if (info?.componentStack) entry.componentStack = String(info.componentStack).slice(0, 800);
  savePending(entry);
}

/** Call once, as early as possible (App.js). */
export function installCrashRecorder() {
  if (installed || Platform.OS === 'web') return;
  installed = true;

  // Last session still "open" → it ended without reaching the background (native crash or kill).
  AsyncStorage.multiGet([SESSION_KEY, PENDING_KEY])
    .then(([[, session], [, pending]]) => {
      const prev = session ? JSON.parse(session) : null;
      const pendingList = pending ? JSON.parse(pending) : [];
      const jsFatalSaved = pendingList.some((p) => p.kind === 'fatal' && prev && p.at >= prev.startedAt);
      // A restart that applied an update is not a crash (different update id).
      const current = baseInfo();
      if (prev?.open && !jsFatalSaved && prev.updateId === current.updateId) {
        const { open, ...rest } = prev;
        savePending({ ...rest, kind: 'ended-unexpectedly', recordedAt: current.at });
      }
    })
    .catch(() => {})
    .finally(writeSession);

  // Leaving for the background (or a clean close) is not a crash.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      sessionStartedAt = new Date().toISOString();
      writeSession();
    } else if (state === 'background') {
      AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ open: false })).catch(() => {});
    }
  });

  const ErrorUtilsRef = global.ErrorUtils;
  if (!ErrorUtilsRef?.getGlobalHandler) return;
  const previous = ErrorUtilsRef.getGlobalHandler();
  ErrorUtilsRef.setGlobalHandler((error, isFatal) => {
    if (!isFatal) {
      savePending(errorEntry(error, 'error'));
      previous?.(error, isFatal);
      return;
    }
    // Give the save a moment before the default handler closes the app.
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      previous?.(error, isFatal);
    };
    savePending(errorEntry(error, 'fatal')).finally(finish);
    setTimeout(finish, 600);
  });
}

/** Upload what the phone saved, once a real learner is signed in (useActivityTracking). */
export async function flushCrashes(uid) {
  if (!uid || Platform.OS === 'web') return;
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!list.length) return;
    const day = todayIsoIST();
    await setDoc(
      doc(db, 'app_activity', uid, 'days', day),
      { uid, day, crashes: arrayUnion(...JSON.parse(JSON.stringify(list))), updatedAt: serverTimestamp() },
      { merge: true }
    );
    await AsyncStorage.removeItem(PENDING_KEY);
  } catch {
    // Offline or not allowed: keep them for the next open.
  }
}
