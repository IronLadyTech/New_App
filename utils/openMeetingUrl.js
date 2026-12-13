import { Linking, Platform } from 'react-native';

/** QA registration page — preview OTA sets EXPO_PUBLIC_ZOOM_TEST_ALL=1 to route every Join here. */
export const ZOOM_QA_REGISTRATION_URL =
  'https://us02web.zoom.us/meeting/register/4MZrwKfUR2WMrC3k6BQYnQ';

/**
 * iPhones only take production updates, so the preview-only switch above never reaches them.
 * While iPhone testing runs, every Join on an iPhone opens the QA page too (decided 11 Dec 2026).
 * REAL iPhone LEARNERS ALSO GET THE TEST LINK WHILE THIS IS ON: set it to false before live
 * sessions, then publish a production update.
 */
const ZOOM_TEST_ALL_IPHONES = false;

export function zoomTestAllJoins() {
  if (Platform.OS === 'ios' && ZOOM_TEST_ALL_IPHONES) return true;
  return process.env.EXPO_PUBLIC_ZOOM_TEST_ALL === '1';
}

/** CMS / admin pasted join URLs (Zoom, Meet, Teams). */
export function normalizeMeetingUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (/^zoommtg:/i.test(raw)) return raw;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^[a-z0-9.-]+\.[a-z]{2,}\//i.test(raw)) return `https://${raw}`;
  return raw;
}

/** Join URL shown in UI and opened on tap (CMS link, or QA override when testing). */
export function resolveMeetingJoinUrl(url) {
  if (zoomTestAllJoins()) return ZOOM_QA_REGISTRATION_URL;
  return normalizeMeetingUrl(url);
}

/**
 * Open a live-session link. On web uses a new tab; on Android/iOS uses the system handler
 * (Zoom app when installed, otherwise browser).
 */
export function openMeetingUrl(url) {
  const target = resolveMeetingJoinUrl(url);
  if (!target) return false;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(target, '_blank', 'noopener,noreferrer');
    return true;
  }
  Linking.openURL(target).catch(() => {});
  return true;
}