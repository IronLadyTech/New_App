import { useEffect } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { trackGuest } from '../services/appGuest';
import { keepGuestReminder } from '../services/guestReminder';

/** Guest app: count visits for the CMS guest list and keep the evening nudge set. */
export function useGuestTracking() {
  useEffect(() => {
    trackGuest('open');
    AsyncStorage.getItem('il_guest_name')
      .catch(() => null)
      .then((name) => keepGuestReminder({ name }))
      .catch(() => {});
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') trackGuest('open');
    });
    return () => sub.remove();
  }, []);
}
