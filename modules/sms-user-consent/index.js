import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/**
 * One-tap login code from the SMS (Android, APK with this module). Started when the code is
 * requested, so an SMS that arrives before the code screen opens is still caught. On an APK
 * without the module (or iOS / web) everything here does nothing.
 */
const Native = Platform.OS === 'android' ? requireOptionalNativeModule('SmsUserConsent') : null;

export const smsConsentAvailable = Boolean(Native);

let lastCode = null;
let nativeSub = null;
const subs = new Set();

/** Start listening for the next SMS code (up to 5 minutes). */
export function startSmsCodeListener() {
  if (!Native) return;
  lastCode = null;
  if (!nativeSub) {
    nativeSub = Native.addListener('onCode', (e) => {
      const code = String(e?.code || '').replace(/\D/g, '');
      if (code.length !== 6) return;
      lastCode = code;
      subs.forEach((fn) => fn(code));
    });
  }
  try {
    Native.start();
  } catch {
    /* she types the code */
  }
}

/** The code once she allows it (right away if it already came). Returns an unsubscribe. */
export function onSmsCode(fn) {
  subs.add(fn);
  if (lastCode) fn(lastCode);
  return () => subs.delete(fn);
}

export function stopSmsCodeListener() {
  lastCode = null;
  try {
    Native?.stop();
  } catch {
    /* already stopped */
  }
}
