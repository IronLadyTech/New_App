/** The guest's evening reminder, with her own on / off switch (Guest profile). On until she turns it off. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getGuestIdentity } from './appGuest';
import { cancelGuestReminder, scheduleGuestReminder } from './localEngagementNotifications';

const OFF_KEY = 'il_guest_reminder_off';

export async function guestReminderOn() {
  return (await AsyncStorage.getItem(OFF_KEY).catch(() => null)) !== '1';
}

/** Sets the reminder when the app opens, unless she has switched it off. */
export async function keepGuestReminder({ name }) {
  if (!(await guestReminderOn())) return null;
  const { tier } = await getGuestIdentity();
  return scheduleGuestReminder({ name, tier });
}

export async function setGuestReminder(on, { name } = {}) {
  if (!on) {
    await AsyncStorage.setItem(OFF_KEY, '1').catch(() => {});
    await cancelGuestReminder();
    return { ok: true };
  }
  await AsyncStorage.removeItem(OFF_KEY).catch(() => {});
  return keepGuestReminder({ name });
}
