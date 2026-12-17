/**
 * A guest's own profile: name, photo, city, work, experience, what she wants next and her big goal.
 * It belongs to one number: another guest signing in here starts fresh.
 * Each answer she saves is also sent to the CMS guest list, as the page tells her. Her photo is not,
 * and neither are answers saved before the page said so. `unsent` holds what still has to go.
 * Her name is the one the pass on Home greets her with (il_guest_name).
 */
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GUEST_PREVIEW } from '../utils/guestPreview';
import { getGuestIdentity, sendGuestProfile } from './appGuest';

const KEY = 'il_guest_profile_v1';
const NAME_KEY = 'il_guest_name';
const FIELDS = ['name', 'city', 'work', 'experience', 'next', 'goal'];

const listeners = new Set();
let cache = null;

/** iPhones move the app's folder with every update, so only the photo's file name is saved. */
const photoFolder = () => require('expo-file-system/legacy').documentDirectory;
const photoUri = (saved) => (!saved ? '' : Platform.OS === 'web' ? saved : `${photoFolder()}${saved}`);

async function read() {
  const { phone } = await getGuestIdentity();
  const name = GUEST_PREVIEW ? '' : String((await AsyncStorage.getItem(NAME_KEY).catch(() => '')) || '').trim();
  let saved = cache;
  if (!saved && !GUEST_PREVIEW) {
    try {
      saved = JSON.parse((await AsyncStorage.getItem(KEY)) || 'null');
    } catch {
      saved = null;
    }
  }
  const mine = saved && (saved.phone || null) === (phone || null) ? saved : {};
  cache = { ...mine, phone: phone || null, name: GUEST_PREVIEW ? mine.name || '' : name };
  return cache;
}

async function write(next) {
  cache = next;
  listeners.forEach((fn) => fn(next));
  if (GUEST_PREVIEW) return; // the CMS phone frame saves nothing
  const { name, ...rest } = next;
  // A browser has little room: a very large photo is shown until she closes the page, not saved.
  if (Platform.OS === 'web' && String(rest.photo || '').length > 1500000) delete rest.photo;
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(rest));
    if (name) await AsyncStorage.setItem(NAME_KEY, name);
    else await AsyncStorage.removeItem(NAME_KEY);
  } catch {
    // storage unavailable: it stays for this session
  }
}

export async function saveGuestProfile(partial) {
  const now = await read();
  const unsent = [...new Set([...(now.unsent || []), ...FIELDS.filter((k) => k in partial)])];
  await write({ ...now, ...partial, unsent });
  shareGuestProfile();
}

let sharing = false;

/** Send the answers that have not reached the team yet. Tried again on the next save or app open. */
export async function shareGuestProfile() {
  if (sharing || GUEST_PREVIEW) return;
  sharing = true;
  try {
    for (;;) {
      const p = await read();
      const keys = p.unsent || [];
      if (!p.phone || !keys.length) return;
      const sent = Object.fromEntries(keys.map((k) => [k, p[k] || '']));
      if (!(await sendGuestProfile(p.phone, sent))) return;
      // She may have changed an answer while it was on its way: that one goes again.
      const after = await read();
      if (after.phone !== p.phone) return;
      await write({ ...after, unsent: (after.unsent || []).filter((k) => !(k in sent) || (after[k] || '') !== sent[k]) });
    }
  } finally {
    sharing = false;
  }
}

/** Choose a photo from the phone and keep a copy with the app. False when she closed the gallery. */
export async function pickGuestPhoto() {
  const picked = await require('./profilePhoto').pickImageAsset();
  if (!picked) return false;
  let photo = picked;
  if (Platform.OS !== 'web') {
    const FileSystem = require('expo-file-system/legacy');
    const before = (await read()).photo;
    photo = `guest-photo-${Date.now()}.jpg`;
    await FileSystem.copyAsync({ from: picked, to: `${FileSystem.documentDirectory}${photo}` });
    if (before) FileSystem.deleteAsync(photoUri(before), { idempotent: true }).catch(() => {});
  }
  await saveGuestProfile({ photo });
  return true;
}

/** { name, first, photoUri, city, …, done, total }, live: it follows every save. */
export function useGuestProfile() {
  const [p, setP] = useState(cache);
  useEffect(() => {
    let alive = true;
    const fn = (next) => alive && setP(next);
    listeners.add(fn);
    read().then(fn);
    return () => {
      alive = false;
      listeners.delete(fn);
    };
  }, []);
  const v = p || {};
  return {
    ...v,
    ready: Boolean(p),
    first: String(v.name || '').trim().split(/\s+/)[0] || '',
    photoUri: photoUri(v.photo),
    done: FIELDS.filter((k) => v[k]).length + (v.photo ? 1 : 0),
    total: FIELDS.length + 1,
  };
}
