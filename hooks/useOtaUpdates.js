import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Updates from 'expo-updates';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Set just before restarting into an update: the restart must not replay the intro. */
export const OTA_SKIP_INTRO_KEY = 'il.ota.skipIntro';

/** Last sync result for Profile footer (support / debugging). */
let lastOtaSync = {
  at: null,
  checkAvailable: null,
  fetchedNew: null,
  error: null,
};

async function restartIntoUpdate() {
  await AsyncStorage.setItem(OTA_SKIP_INTRO_KEY, '1').catch(() => {});
  await Updates.reloadAsync();
}

let syncInFlight = false;

/** Check EAS, download if needed, restart into the new bundle. */
export async function syncOtaUpdate({ restart = true } = {}) {
  if (__DEV__ || !Updates.isEnabled) {
    lastOtaSync = { at: new Date(), checkAvailable: null, fetchedNew: null, error: 'disabled' };
    return lastOtaSync;
  }
  if (syncInFlight) return lastOtaSync;
  syncInFlight = true;
  try {
    const check = await Updates.checkForUpdateAsync();
    lastOtaSync.checkAvailable = !!check.isAvailable;
    if (!check.isAvailable) {
      lastOtaSync.fetchedNew = false;
      lastOtaSync.error = null;
      lastOtaSync.at = new Date();
      return lastOtaSync;
    }
    const fetched = await Updates.fetchUpdateAsync();
    lastOtaSync.fetchedNew = !!fetched.isNew;
    lastOtaSync.error = null;
    lastOtaSync.at = new Date();
    // restart may be a function: decided when the download finishes (the splash may be gone by then).
    const shouldRestart = typeof restart === 'function' ? restart() : restart;
    if (fetched.isNew && shouldRestart) await restartIntoUpdate();
    return lastOtaSync;
  } catch (e) {
    lastOtaSync.error = e?.message || String(e);
    lastOtaSync.at = new Date();
    return lastOtaSync;
  } finally {
    syncInFlight = false;
  }
}

/** "Check for app update" on Profile: she asked, so restarting into it is expected. */
export const applyPendingOtaIfAny = () => syncOtaUpdate({ restart: true });

/** Profile opened: check and download quietly; never restart under her (it looked like a crash). */
export const checkOtaQuietly = () => syncOtaUpdate({ restart: false });

/**
 * Whether the launch splash is still covering the app. A restart is only invisible while it is:
 * once she sees her screen, restarting shows the splash/loading again and then the same screen.
 */
let splashShowing = true;
export function markSplashGone() {
  splashShowing = false;
}

/** Away at least this long: restarting into a waiting update on her return is not noticed. */
const APPLY_AFTER_AWAY_MS = 30 * 1000;

/**
 * Check on launch and every time the app returns to foreground (Android often keeps the process
 * alive on a quick “reopen”, so a one-shot useEffect never ran again).
 */
export function useOtaUpdates() {
  const readyRef = useRef(false);
  const leftAtRef = useRef(0);

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return undefined;
    let cancelled = false;

    // Restart into a new update only while the launch splash still covers the app. Once her
    // screen is showing, a restart looks like a crash (the app vanishes and starts again), so the
    // update just downloads: it runs after she has been away 30 s, or on the next launch.
    const run = () => {
      if (cancelled) return;
      syncOtaUpdate({ restart: () => splashShowing }).then((r) => {
        if (r.fetchedNew) readyRef.current = true;
      });
    };

    run();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAtRef.current = Date.now();
      if (state === 'active') {
        run();
        if (
          leftAtRef.current &&
          readyRef.current &&
          Date.now() - leftAtRef.current >= APPLY_AFTER_AWAY_MS
        ) {
          restartIntoUpdate().catch(() => {});
        }
        leftAtRef.current = 0;
      }
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);
}

/** "update 1a2b3c4d · 29 Oct" for the Profile footer; null when running the APK's own bundle. */
export function otaLabel() {
  if (!Updates.isEnabled || Updates.isEmbeddedLaunch || !Updates.updateId) return null;
  const when = Updates.createdAt
    ? ` · ${Updates.createdAt.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
    : '';
  return `update ${String(Updates.updateId).slice(0, 8)}${when}`;
}

export function otaDiagnosticsLine() {
  if (!Updates.isEnabled) return 'OTA disabled on this build';
  const ch = Updates.channel || '—';
  const rv = Updates.runtimeVersion || '—';
  const embedded = Updates.isEmbeddedLaunch ? 'embedded' : 'downloaded';
  const bits = [`ch ${ch}`, `rt ${rv}`, embedded];
  if (lastOtaSync.at) {
    const status =
      lastOtaSync.error ||
      (lastOtaSync.checkAvailable === false
        ? 'server: up to date'
        : lastOtaSync.fetchedNew
          ? 'downloaded'
          : lastOtaSync.checkAvailable
            ? 'pending download'
            : 'checked');
    bits.push(status);
  }
  return bits.join(' · ');
}