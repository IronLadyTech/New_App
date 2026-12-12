import React, { useState } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from './Press';
import ILText from './ILText';
import { G } from '../../constants/guestTheme';
import { addAllToCalendar, addToCalendar, calendarKeyFromUrl, canAddAll, isCalendarAdded, useCalendarAdded } from '../../utils/calendarAdd';

/**
 * Puts every coming session in her calendar with one tap. Where the app may not write by itself
 * (iPhone), the button adds the next one that is not there yet, one sheet at a time.
 */
export default function AddAllToCalendar({ urls, light, style }) {
  const list = urls.filter(Boolean);
  useCalendarAdded(list[0]); // redraws this button when any event is added or removed
  const [busy, setBusy] = useState(false);
  const left = list.filter((u) => !isCalendarAdded(calendarKeyFromUrl(u)));
  if (!list.length) return null;
  const done = !left.length;
  const press = async () => {
    if (busy || done) return;
    setBusy(true);
    try {
      // Nothing could be written (no permission): her phone's own page for the next one.
      if (!canAddAll || !(await addAllToCalendar(left))) await addToCalendar(left[0]);
    } finally {
      setBusy(false);
    }
  };
  const ink = light ? '#FFFFFF' : G.ink;
  const label = done
    ? list.length > 1 ? `All ${list.length} are in your calendar` : 'In your calendar'
    : busy
      ? 'Adding'
      : !canAddAll || left.length === 1
        ? 'Add the next one to my calendar'
        : `Add ${left.length === list.length ? `all ${left.length}` : `the other ${left.length}`} to my calendar`;
  return (
    <Pressable
      onPress={press}
      disabled={busy || done}
      accessibilityRole="button"
      accessibilityState={{ disabled: busy || done, busy }}
      style={[
        {
          minHeight: 50,
          borderRadius: 25,
          borderWidth: done ? 0 : 1.5,
          borderColor: ink,
          backgroundColor: done ? '#E8F6EE' : 'transparent',
          paddingHorizontal: 18,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <MaterialIcons name={done ? 'check-circle' : 'event'} size={20} color={done ? '#1B7A4A' : ink} />
      <ILText role="label" color={done ? '#1B7A4A' : ink} style={{ marginLeft: 8, flexShrink: 1, fontSize: 16, lineHeight: 21 }}>
        {label}
      </ILText>
    </Pressable>
  );
}
