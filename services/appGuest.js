/**
 * App guests (no program seat): remember the verified number and guest type on the
 * device, register her name (creates her Zoho Lead when the number was not in Zoho),
 * and report visits and challenge progress for the CMS guest list.
 * Every call is fire-and-forget — a guest is never blocked by tracking.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';
import { GUEST_PREVIEW } from '../utils/guestPreview';

const PHONE_KEY = 'il_guest_phone';
const TIER_KEY = 'il_guest_tier';
const NAME_KEY = 'il_guest_name';
const OPEN_GAP_MS = 30 * 60 * 1000;
let lastOpenAt = 0;

export async function saveGuestIdentity({ phone, tier }) {
  try {
    const nextPhone = phone ? String(phone) : '';
    const prevPhone = await AsyncStorage.getItem(PHONE_KEY);
    // A different number on this phone: forget the previous guest's name.
    if (nextPhone && prevPhone && prevPhone !== nextPhone) {
      await AsyncStorage.multiRemove([NAME_KEY, 'il_guest_pass_no']);
      // Loaded here, not at the top: registrations.js itself imports this file.
      await require('./registrations').clearRegistrations();
    }
    if (nextPhone) await AsyncStorage.setItem(PHONE_KEY, nextPhone);
    await AsyncStorage.setItem(TIER_KEY, tier === 'mc' ? 'mc' : 'explore');
  } catch {
    // device storage unavailable — tracking just stays off
  }
}

/** { phone, tier } — tier 'mc' means Masterclass recordings are unlocked. */
export async function getGuestIdentity() {
  // CMS preview: show the chosen tier, and no phone — so nothing is tracked or registered.
  if (GUEST_PREVIEW) return { phone: null, tier: GUEST_PREVIEW.tier };
  try {
    const [phone, tier] = await Promise.all([AsyncStorage.getItem(PHONE_KEY), AsyncStorage.getItem(TIER_KEY)]);
    return { phone: phone || null, tier: tier === 'mc' ? 'mc' : 'explore' };
  } catch {
    return { phone: null, tier: 'explore' };
  }
}

/** First name for the guest greeting — the name she typed on this phone. */
export async function guestGreetingFirstName() {
  try {
    const raw = String((await AsyncStorage.getItem(NAME_KEY)) || '').trim();
    return raw.split(/\s+/)[0] || '';
  } catch {
    return '';
  }
}

const PASS_KEY = 'il_guest_pass_no';

/** Her saved guest pass number (No. 78,xxx), or null before the server has given one. */
export async function cachedGuestPassNo() {
  if (GUEST_PREVIEW) return 78001;
  try {
    const raw = Number(await AsyncStorage.getItem(PASS_KEY));
    return Number.isFinite(raw) && raw > 0 ? raw : null;
  } catch {
    return null;
  }
}

/** Ask the server for her guest pass number (given once, kept for good) and remember it. */
export async function fetchGuestPassNo() {
  const { phone } = await getGuestIdentity();
  if (!phone) return null;
  try {
    const { data } = await httpsCallable(functions, 'trackAppGuest')({ phone, event: 'pass' });
    const n = Number(data?.passNo);
    if (!Number.isFinite(n) || n <= 0) return null;
    await AsyncStorage.setItem(PASS_KEY, String(n)).catch(() => {});
    return n;
  } catch {
    return null;
  }
}

/** She typed her name on the guest start screen. */
export async function registerGuestName(name) {
  const { phone } = await getGuestIdentity();
  if (!phone) return;
  httpsCallable(functions, 'registerAppGuest')({ phone, name: String(name || '').trim() }).catch(() => {});
}

/** Her profile answers for the CMS guest list. True once the server has kept them. */
export async function sendGuestProfile(phone, profile) {
  try {
    const { data } = await httpsCallable(functions, 'saveAppGuestProfile')({ phone, profile });
    return data?.saved === true;
  } catch {
    return false;
  }
}

/** event: 'open' | 'challenge-start' | 'challenge-day' | 'challenge-done' | 'recording' */
export async function trackGuest(event, extra = {}) {
  if (event === 'open') {
    if (Date.now() - lastOpenAt < OPEN_GAP_MS) return;
    lastOpenAt = Date.now();
  }
  const { phone } = await getGuestIdentity();
  if (!phone) return;
  httpsCallable(functions, 'trackAppGuest')({ phone, event, ...extra }).catch(() => {});
}
