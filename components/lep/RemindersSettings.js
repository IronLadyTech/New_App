import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Reanimated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import ILText from '../il/ILText';
import Pressable from '../il/Press';
import { G, af } from '../../constants/guestTheme';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { SettingsGroup, SettingsRow } from '../il/SettingsList';
import { useCascade } from '../il/ListMotion';
import { isExpoGo } from '../../services/pushNotifications';
import { STREAK_REMINDER_HOUR } from '../../utils/streakReminderPlan';

function notifications() {
  if (Platform.OS === 'web' || isExpoGo()) return null;
  try {
    return require('expo-notifications');
  } catch {
    return null;
  }
}

/** 'on' | 'off' | 'ask' (never asked) | 'na' (web / Expo Go). Re-read when she comes back from Settings. */
function usePushPermission() {
  const [state, setState] = useState('na');
  const read = useCallback(async () => {
    const N = notifications();
    if (!N) return setState('na');
    try {
      const p = await N.getPermissionsAsync();
      setState(p.status === 'granted' ? 'on' : p.canAskAgain ? 'ask' : 'off');
    } catch {
      setState('na');
    }
  }, []);
  useEffect(() => {
    read();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && read());
    return () => sub.remove();
  }, [read]);
  const turnOn = useCallback(async () => {
    const N = notifications();
    if (!N) return;
    if (state === 'ask') {
      try {
        await N.requestPermissionsAsync();
      } catch {
        /* fall through to re-read */
      }
      read();
    } else {
      Linking.openSettings().catch(() => {});
    }
  }, [state, read]);
  return { state, turnOn };
}

/** The bell gives one small ring when reminders are on, so the state reads at a glance. */
function Bell({ on }) {
  const reduce = useReducedMotion();
  const r = useSharedValue(0);
  useEffect(() => {
    if (!on || reduce) return;
    r.value = withDelay(
      350,
      withSequence(
        withTiming(-14, { duration: 90 }),
        withTiming(12, { duration: 110 }),
        withTiming(-8, { duration: 100 }),
        withTiming(5, { duration: 90 }),
        withTiming(0, { duration: 80 })
      )
    );
  }, [on, reduce]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <View
      style={{
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: on ? 'rgba(248,214,212,0.16)' : 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Reanimated.View style={style}>
        <MaterialIcons name={on ? 'notifications-active' : 'notifications-off'} size={24} color={G.pink} />
      </Reanimated.View>
    </View>
  );
}

function hourLabel(h) {
  const am = h < 12;
  const hh = h % 12 || 12;
  return `${hh}:00 ${am ? 'AM' : 'PM'}`;
}

const STATUS = {
  on: { title: 'Reminders are on', body: 'This phone will remind you at the times below.' },
  ask: { title: 'Reminders are off', body: 'Turn them on so you never miss a class or a ritual.' },
  off: { title: 'Reminders are off', body: 'They were turned off in your phone settings. Turn them on there.' },
  na: { title: 'Reminders live in the app', body: 'Install the Iron Lady app on your phone to get them.' },
};

/** Reminders: whether this phone can remind her, and exactly what she is reminded about and when. */
export default function RemindersSettings() {
  const { state, turnOn } = usePushPermission();
  const cascade = useCascade();
  const on = state === 'on';
  const copy = STATUS[state];

  return (
    <>
      <Reanimated.View entering={cascade(0)} style={{ marginTop: 16, borderRadius: 20, backgroundColor: G.dark, padding: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Bell on={on} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26 }}>
              {copy.title}
            </ILText>
            <ILText role="bodySm" color="rgba(248,214,212,0.9)" style={{ marginTop: 4, fontSize: 13.5, lineHeight: 19 }}>
              {copy.body}
            </ILText>
          </View>
        </View>
        {state === 'ask' || state === 'off' ? (
          <Pressable
            onPress={turnOn}
            accessibilityRole="button"
            style={{
              marginTop: 14,
              minHeight: 46,
              borderRadius: 14,
              backgroundColor: G.cta,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name={state === 'ask' ? 'notifications-active' : 'settings'} size={18} color="#FFFFFF" />
            <ILText role="label" color="#FFFFFF" style={[af, { marginLeft: 8, fontSize: 15 }]}>
              {state === 'ask' ? 'Turn on reminders' : 'Open phone settings'}
            </ILText>
          </Pressable>
        ) : null}
      </Reanimated.View>

      <SettingsGroup label="Every day" order={1}>
        <SettingsRow icon="wb-sunny" tint="#FFEDD5" iconColor="#EA580C" label="5 Rituals" sub="Before your first meeting" value={hourLabel(8)} />
        <SettingsRow
          icon="local-fire-department"
          tint={G.pink}
          iconColor={G.cta}
          label="Keep your streak"
          sub="Only if today is still open"
          value={hourLabel(STREAK_REMINDER_HOUR)}
          last
        />
      </SettingsGroup>

      <SettingsGroup label="Your program" order={2}>
        <SettingsRow icon="videocam" tint="#E4EFEF" iconColor={G.dark} label="Live classes" value="Before each class" />
        <SettingsRow icon="assignment" tint="#E4EFEF" iconColor={G.dark} label="Tasks due" value="Before the deadline" />
        <SettingsRow icon="insights" tint={G.mutedFill} iconColor={G.ink} label="Weekly score" value="Mon 9:00 AM" last />
      </SettingsGroup>

      {on ? (
        <SettingsGroup label="Change or stop" note="Your phone controls sound and which reminders show." order={3}>
          <SettingsRow
            icon="settings"
            tint={G.mutedFill}
            iconColor={G.ink}
            label="Phone notification settings"
            last
            onPress={() => Linking.openSettings().catch(() => {})}
          />
        </SettingsGroup>
      ) : null}
    </>
  );
}
