import React, { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { usageTap } from '../../services/appUsage';
import Reanimated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import Pressable from '../il/Press';
import { MaterialIcons } from '@expo/vector-icons';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

/*
 * 100 Board Members, direct entry: two batches start every week.
 * Day 1 she writes her BHAG; Day 2 is the live session, 8 to 9 PM.
 *   Monday batch:   Mon BHAG, Tue Brand Statement (live)
 *   Thursday batch: Thu BHAG, Fri Brand Video (live)
 */
const BATCHES = [
  { name: 'Monday batch', short: 'Mon – Tue', dow: 1, day2Title: 'Brand Statement' },
  { name: 'Thursday batch', short: 'Thu – Fri', dow: 4, day2Title: 'Brand Video' },
];
const LIVE = '8:00 – 9:00 PM';
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const label = (d) => `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;

/** The next start of each batch: Day 1 today or later, so she can still join it. */
export function nextBmBatches(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return BATCHES.map((b) => {
    const day1 = new Date(today);
    day1.setDate(today.getDate() + ((b.dow - today.getDay() + 7) % 7));
    const day2 = new Date(day1);
    day2.setDate(day1.getDate() + 1);
    return { ...b, day1, day2, d1: label(day1), d2: label(day2) };
  });
}

/** The batch that starts first. */
const soonest = (bs) => (bs[0].day1 <= bs[1].day1 ? 0 : 1);

/** One line for cards: "Next starts Mon 21 Dec or Thu 24 Dec. Live 8–9 PM." */
export function bmStartLine(now) {
  const bs = nextBmBatches(now);
  const [a, b] = soonest(bs) ? [bs[1], bs[0]] : bs;
  return `Next batches start ${a.d1} or ${b.d1}. Live 8–9 PM.`;
}

/** Iron Lady's public number (iamironlady.com header). Her free seat is reserved on WhatsApp. */
export const FAST_TRACK_WHATSAPP = '916360823123';

export function reserveFastTrack(b) {
  usageTap('fasttrack');
  const msg = `Hi Iron Lady, I'd like to reserve my FREE seat in the 100 Board Members Fast Track session, ${b.name}: Day 1 ${b.d1} (BHAG), Day 2 ${b.d2} (${b.day2Title}, live 8-9 PM).`;
  Linking.openURL(`https://wa.me/${FAST_TRACK_WHATSAPP}?text=${encodeURIComponent(msg)}`).catch(() => {});
}

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const RED = '#C8161D';
const CREAM = '#FFFDF7';

/** One of the two days: the date small, what she does big. Day 2 is the live one, in red. */
function DayCard({ n, date, title, sub, live }) {
  const ink = live ? '#FFFFFF' : G.ink;
  return (
    <View style={{ flex: 1, borderRadius: 18, padding: 14, minHeight: 132, backgroundColor: live ? RED : CREAM }}>
      <ILText role="bodySm" color={live ? 'rgba(255,255,255,0.85)' : G.body} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 17 }}>
        Day {n} · {date}
      </ILText>
      <ILText role="title" color={ink} maxFontSizeMultiplier={1.05} style={{ marginTop: 6, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 27 }}>
        {title}
      </ILText>
      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
        {live ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF', marginRight: 6 }} /> : null}
        <ILText role="label" color={live ? '#FFFFFF' : G.body} maxFontSizeMultiplier={1.1} style={{ fontSize: 14, lineHeight: 19 }}>
          {sub}
        </ILText>
      </View>
    </View>
  );
}

/**
 * Direct entry to 100 Board Members: she picks her two days on a week strip
 * (Mon–Tue or Thu–Fri), and the two days appear below with their next dates.
 */
export default function BmDirectStart({ style, compact }) {
  const batches = nextBmBatches();
  const [pick, setPick] = useState(() => soonest(batches));
  const [w, setW] = useState(0);
  const reduced = useReducedMotion();
  const x = useSharedValue(0);
  const col = w / 7;
  useEffect(() => {
    const to = batches[pick].dow === 1 ? 0 : 3;
    x.value = reduced ? to * col : withTiming(to * col, { duration: 380, easing: Easing.out(Easing.cubic) });
  }, [pick, col, reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const b = batches[pick];

  return (
    <View style={style}>
      {/* the week: tap a pair of days */}
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.08)' }}>
        {w ? (
          <Reanimated.View style={[{ position: 'absolute', top: 4, left: 4, width: col * 2 - 8, height: 56, borderRadius: 28, backgroundColor: RED }, slide]} />
        ) : null}
        <View style={{ flexDirection: 'row', height: 64 }}>
          {WEEK.map((d, i) => {
            const batch = i <= 1 ? 0 : i === 3 || i === 4 ? 1 : -1;
            const idx = batch < 0 ? -1 : batches.findIndex((q) => q.dow === (batch ? 4 : 1));
            const on = idx === pick;
            const cell = (
              <ILText role="label" color={on ? '#FFFFFF' : idx >= 0 ? '#FFFFFF' : 'rgba(255,255,255,0.35)'} maxFontSizeMultiplier={1} style={{ fontSize: 18, lineHeight: 22 }}>
                {d}
              </ILText>
            );
            return idx < 0 ? (
              <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                {cell}
              </View>
            ) : (
              <Pressable
                key={i}
                onPress={() => setPick(idx)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${batches[idx].name}: ${batches[idx].short}`}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
              >
                {cell}
              </Pressable>
            );
          })}
        </View>
      </View>
      <ILText role="bodySm" color="rgba(255,255,255,0.75)" style={{ marginTop: 10, fontSize: 14, lineHeight: 20, textAlign: 'center' }}>
        {b.name} · prefer {batches[1 - pick].short}? Tap it.
      </ILText>

      {/* her two days */}
      <View style={{ flexDirection: 'row', marginTop: 16 }}>
        <DayCard n={1} date={b.d1} title="Your BHAG" sub="Set your big goal" />
        <View style={{ width: 10 }} />
        <DayCard n={2} date={b.d2} title={b.day2Title} sub="Live · 8–9 PM" live />
      </View>

      <Pressable
        onPress={() => reserveFastTrack(b)}
        accessibilityRole="button"
        accessibilityLabel={`Reserve my free seat, ${b.name}. Opens WhatsApp.`}
        style={{ marginTop: 16, minHeight: 56, borderRadius: 28, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
      >
        <ILText role="label" color={RED} style={{ fontSize: 17, lineHeight: 22 }}>
          Reserve My Free Seat
        </ILText>
        <MaterialIcons name="arrow-forward" size={20} color={RED} style={{ marginLeft: 8 }} />
      </Pressable>
      {compact ? null : (
        <ILText role="bodySm" color="rgba(255,255,255,0.7)" style={{ marginTop: 10, fontSize: 13, lineHeight: 18, textAlign: 'center' }}>
          Free. No payment. We confirm your seat on WhatsApp.
        </ILText>
      )}
    </View>
  );
}
