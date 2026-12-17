import React from 'react';
import { useNavigation } from '@react-navigation/native';
import GlassHeader from './GlassHeader';
import { useGuestProfile } from '../../services/guestProfile';

/** The top bar of the guest app: logo, bell, and her face, which opens her profile. */
export default function GuestHeader({ floating = false }) {
  const navigation = useNavigation();
  const p = useGuestProfile();
  return (
    <GlassHeader
      showCalendar={false}
      photo={p.photoUri ? { uri: p.photoUri } : null}
      initial={p.first}
      onProfile={() => navigation.navigate('GuestMe')}
      floating={floating}
    />
  );
}
