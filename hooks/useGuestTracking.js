import { useEffect } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getGuestIdentity, trackGuest } from '../services/appGuest';
import { setUsagePerson } from '../services/appUsage';
import { shareGuestProfile } from '../services/guestProfile';
import { keepGuestReminder } from '../services/guestReminder';

/** Guest app: count visits for the CMS guest list and keep the evening nudge set. */
export function useGuestTracking() {
  useEffect(() => {
    trackGuest('open');
    shareGuestProfile();
    let here = true;
    getGuestIdentity().then(({ phone }) => here && phone && setUsagePerson({ phone }));
    AsyncStorage.getItem('il_guest_name')
      .catch(() => null)
      .then((name) => keepGuestReminder({ name }))
      .catch(() => {});
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') trackGuest('open');
    });
    return () => {
      here = false;
      setUsagePerson(null);
      sub.remove();
    };
  }, []);
}
