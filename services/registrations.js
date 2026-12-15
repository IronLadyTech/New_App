/**
 * Registrations she paid for in the app, kept on this phone: the receipt and, for a
 * Masterclass, the two evenings with the Zoom and WhatsApp links the server sent her once
 * the payment was confirmed. Cleared when a different number signs in (appGuest).
 */
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';
import { getGuestIdentity } from './appGuest';

const KEY = 'il_registrations';
const listeners = new Set();
let cache = null;
let synced = {}; // one server read per session, for the guest and for the account

async function readAll() {
  if (cache) return cache;
  try {
    cache = JSON.parse((await AsyncStorage.getItem(KEY)) || '{}') || {};
  } catch {
    cache = {};
  }
  return cache;
}

/** Save what verify returned: { programId, paymentId, orderId, amountPaise, paidAt, testMode, mc? }. */
export async function saveRegistration(reg) {
  if (!reg?.programId) return;
  const all = { ...(await readAll()), [reg.programId]: reg };
  cache = all;
  listeners.forEach((fn) => fn(all));
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // storage unavailable: she still saw it on the success screen
  }
}

export async function getRegistration(programId) {
  return (await readAll())[programId] || null;
}

/** Her registration for a program on this phone, or null. Updates the moment she pays. */
export function useRegistration(programId, signedIn = false) {
  const [reg, setReg] = useState(cache?.[programId] || null);
  useEffect(() => {
    let alive = true;
    readAll().then((all) => alive && setReg(all[programId] || null));
    syncRegistrations(signedIn);
    const fn = (all) => setReg(all[programId] || null);
    listeners.add(fn);
    return () => {
      alive = false;
      listeners.delete(fn);
    };
  }, [programId, signedIn]);
  return reg;
}

/**
 * Once per app session: fetch what she paid for from the server, so a new phone or a
 * reinstall still shows her receipt and Masterclass links. `signedIn` = a learner account.
 */
export function syncRegistrations(signedIn) {
  const who = signedIn ? 'account' : 'guest';
  if (synced[who]) return synced[who];
  const session = synced; // signing out replaces it: a late answer is then dropped
  session[who] = (async () => {
    const phone = signedIn ? null : (await getGuestIdentity()).phone;
    if (!signedIn && !phone) return;
    const { data } = await httpsCallable(functions, 'getMyRegistrations')(phone ? { phone } : {});
    const server = data?.registrations || {};
    if (session !== synced) return;
    if (!signedIn && !Object.keys(server).length) return;
    // An account shows only its own payments: another number may have been a guest here before.
    const all = signedIn ? server : { ...(await readAll()), ...server };
    cache = all;
    listeners.forEach((fn) => fn(all));
    await AsyncStorage.setItem(KEY, JSON.stringify(all)).catch(() => {});
  })().catch(() => {
    session[who] = null; // try again next time
  });
  return session[who];
}

/** Signed out: the next person on this phone must not see her receipts or class links. */
export function clearRegistrations() {
  cache = {};
  synced = {};
  listeners.forEach((fn) => fn(cache));
  return AsyncStorage.removeItem(KEY).catch(() => {});
}
