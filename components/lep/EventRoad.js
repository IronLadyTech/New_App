import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Reanimated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { armyEventCalendarUrl, armyEventCityMatches } from '../../utils/armyEventCalendar';
import { addToCalendar, openAddedEvent, useCalendarAdded } from '../../utils/calendarAdd';
import { todayIsoIST } from '../../utils/lepDailyPractice';

const APath = Reanimated.createAnimatedComponent(Path);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const STEP = 124;
const FIRST = 5;

const CITIES = ['All', 'Bengaluru', 'Mumbai', 'Pune', 'Delhi NCR', 'Hyderabad'];
const forCity = (events, city) =>
  city === 'All' ? events : events.filter((ev) => ev.mode === 'offline' && armyEventCityMatches(ev.city, city));

const daysTo = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${todayIsoIST()}T00:00:00Z`)) / 864e5);
const place = (ev) => (ev.mode === 'offline' ? ev.city || 'In person' : 'Online');

/**
 * Iron Lady events as a road: the next one counts down on a red sign, the rest are stops along the
 * way. A city lists that city's in-person meetups; only places with something on are offered.
 */
export default function EventRoad({ events, loading, onMeet, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 480);
  const [city, setCity] = useState('All');
  const [all, setAll] = useState(false);
  // Some rows of the sheet have only a time where the title should be.
  const real = useMemo(
    () =>
      events
        .filter((ev) => ev.dateIso && /[a-z]{3}/i.test(ev.title || ''))
        .sort((a, b) => a.dateIso.localeCompare(b.dateIso) || (a.startHour24 ?? 0) - (b.startHour24 ?? 0)),
    [events]
  );
  const places = CITIES.filter((c) => c === 'All' || forCity(real, c).length);
  const here = places.includes(city) ? city : 'All';
  const list = forCity(real, here);

  if (!list.length) {
    return (
      <View style={[{ borderRadius: 26, backgroundColor: '#FFFDF7', padding: 22 }, style]}>
        <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 30 }}>
          {loading ? 'Getting the dates' : 'New dates are on their way'}
        </ILText>
      </View>
    );
  }
  const [next, ...rest] = list;
  const stops = all ? rest : rest.slice(0, FIRST);

  return (
    <View style={style}>
      {places.length > 2 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginBottom: 14 }} contentContainerStyle={{ paddingLeft: 20, paddingRight: 12 }}>
          {places.map((c) => {
            const on = c === here;
            return (
              <Pressable
                key={c}
                onPress={() => {
                  setCity(c);
                  setAll(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, marginRight: 8, borderRadius: 22, backgroundColor: on ? G.ink : '#FFFDF7' }}
              >
                <ILText role="label" color={on ? '#FFFFFF' : G.ink} style={{ fontSize: 14, lineHeight: 19 }}>
                  {c === 'All' ? 'All places' : c}
                </ILText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <NextSign ev={next} W={W} onMeet={onMeet} />

      {stops.length ? <Road key={`${here}${stops.length}`} stops={stops} still={all} W={W} onMeet={onMeet} /> : null}
      {rest.length > stops.length ? (
        <Pressable
          onPress={() => setAll(true)}
          accessibilityRole="button"
          style={{ marginTop: 4, minHeight: 52, borderRadius: 26, borderWidth: 1.5, borderColor: G.ink, alignItems: 'center', justifyContent: 'center' }}
        >
          <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 21 }}>
            {`Show ${rest.length - stops.length} more`}
          </ILText>
        </Pressable>
      ) : null}
    </View>
  );
}

function NextSign({ ev, W, onMeet }) {
  const url = armyEventCalendarUrl(ev);
  const added = useCalendarAdded(url);
  const n = daysTo(ev.dateIso);
  const word = n <= 0 ? 'Today' : n === 1 ? 'Tomorrow' : String(n);
  const big = Math.round(n > 1 ? W * 0.34 : W * 0.17);
  const meet = ev.mode === 'offline';
  return (
    <View style={{ width: W, alignSelf: 'center' }}>
      <View style={{ width: W, borderRadius: 28, backgroundColor: '#C8161D', padding: 22, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: -W * 0.22, top: -W * 0.22, width: W * 0.74, height: W * 0.74, borderRadius: W * 0.37, backgroundColor: '#AE1017' }} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <ILText role="title" color="#F8D6D4" maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: big, lineHeight: Math.round(big * 1.3), letterSpacing: -2 }}>
            {word}
          </ILText>
          {n > 1 ? (
            <ILText role="label" color="#FFFFFF" style={{ marginLeft: 10, marginBottom: big * 0.22, fontSize: 18, lineHeight: 24 }}>
              days to go
            </ILText>
          ) : null}
        </View>
        <ILText role="title" color="#FFFFFF" style={{ marginTop: 2, fontFamily: IL_FONTS.displayBold, fontSize: 24, lineHeight: 32 }}>
          {ev.title}
        </ILText>
        <ILText role="body" color="#FFFFFF" style={{ marginTop: 6, fontSize: 15, lineHeight: 21 }}>
          {[ev.whenLabel, place(ev)].filter(Boolean).join(', ')}
        </ILText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, marginLeft: -5 }}>
          {meet ? <SignButton icon="place" label="See details" onPress={() => onMeet(ev)} solid /> : null}
          <SignButton icon={added ? 'check-circle' : 'event'} label={added ? 'In your calendar' : 'Add to calendar'} onPress={() => (added ? openAddedEvent(url) : addToCalendar(url))} solid={!meet} />
        </View>
      </View>
      {/* the post the sign stands on: it meets the road */}
      <View style={{ width: 22, height: 20, backgroundColor: G.teal, marginLeft: W * 0.2 - 11 }} />
    </View>
  );
}

function SignButton({ icon, label, onPress, solid }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{ minHeight: 48, margin: 5, paddingHorizontal: 18, borderRadius: 24, backgroundColor: solid ? '#FFFDF7' : 'transparent', borderWidth: 1.5, borderColor: '#FFFDF7', flexDirection: 'row', alignItems: 'center' }}
    >
      <MaterialIcons name={icon} size={19} color={solid ? '#C8161D' : '#FFFFFF'} />
      <ILText role="label" color={solid ? G.ink : '#FFFFFF'} style={{ marginLeft: 8, fontSize: 15, lineHeight: 20 }}>
        {label}
      </ILText>
    </Pressable>
  );
}

/** `still`: the longer road after "Show more" is simply there, so nothing she has read vanishes. */
function Road({ stops, still, W, onMeet }) {
  const calm = useReducedMotion();
  const reduced = calm || still;
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) p.value = withDelay(250, withTiming(1, { duration: 700 + stops.length * 260, easing: Easing.inOut(Easing.quad) }));
  }, [reduced, stops.length, p]);
  const left = W * 0.2;
  const right = W * 0.8;
  const H = stops.length * STEP;
  const x = (i) => (i % 2 ? right : left);
  let d = `M${left} 0 L${left} ${STEP / 2}`;
  let long = STEP / 2;
  for (let i = 1; i < stops.length; i += 1) {
    const y0 = STEP * (i - 0.5);
    const y1 = STEP * (i + 0.5);
    d += ` C${x(i - 1)} ${y0 + STEP * 0.55} ${x(i)} ${y1 - STEP * 0.55} ${x(i)} ${y1}`;
    long += Math.hypot(right - left, STEP) * 1.12;
  }
  const grow = useAnimatedProps(() => ({ strokeDashoffset: long * (1 - p.value) }), [long]);
  return (
    <View style={{ width: W, height: H, alignSelf: 'center' }}>
      <Svg width={W} height={H} style={{ position: 'absolute' }}>
        <APath d={d} stroke={G.teal} strokeWidth={22} fill="none" strokeDasharray={[long, long]} animatedProps={grow} />
        <Path d={d} stroke="#F8D6D4" strokeWidth={2.5} strokeDasharray={[9, 11]} fill="none" />
      </Svg>
      {stops.map((ev, i) => (
        <Stop key={ev.id || `${ev.dateIso}${ev.title}`} ev={ev} i={i} n={stops.length} p={p} W={W} x={x(i)} onMeet={onMeet} />
      ))}
    </View>
  );
}

function Stop({ ev, i, n, p, W, x, onMeet }) {
  const url = armyEventCalendarUrl(ev);
  const added = useCalendarAdded(url);
  const flip = i % 2 === 1;
  const st = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (p.value - (i / n) * 0.9) / 0.1));
    return { opacity: t, transform: [{ translateY: (1 - t) * 14 }] };
  });
  const meet = ev.mode === 'offline';
  const onPress = () => (meet ? onMeet(ev) : added ? openAddedEvent(url) : addToCalendar(url));
  const disc = 68;
  const gap = disc / 2 + 12;
  return (
    <Reanimated.View style={[{ position: 'absolute', top: i * STEP, left: 0, width: W, height: STEP }, st]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${ev.title}. ${ev.whenLabel || ''}. ${place(ev)}. ${meet ? 'See details' : added ? 'In your calendar' : 'Add to calendar'}`}
        style={{ flex: 1 }}
      >
        <View style={{ position: 'absolute', left: x - disc / 2, top: (STEP - disc) / 2, width: disc, height: disc, borderRadius: disc / 2, backgroundColor: meet ? '#C8161D' : '#FFFDF7', borderWidth: 4, borderColor: meet ? '#FFFDF7' : G.teal, alignItems: 'center', justifyContent: 'center' }}>
          <ILText role="title" color={meet ? '#FFFFFF' : G.ink} maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 27 }}>
            {Number(ev.dateIso.slice(8, 10))}
          </ILText>
          <ILText role="label" color={meet ? '#FFFFFF' : G.ink} maxFontSizeMultiplier={1} style={{ fontSize: 12, lineHeight: 15 }}>
            {MON[Number(ev.dateIso.slice(5, 7)) - 1]}
          </ILText>
        </View>
        <View style={{ position: 'absolute', top: 10, bottom: 10, left: flip ? 0 : x + gap, right: flip ? W - x + gap : 0, borderRadius: 20, backgroundColor: '#FFFDF7', paddingHorizontal: 14, paddingVertical: 8, justifyContent: 'center' }}>
          <ILText role="label" color={G.ink} numberOfLines={3} maxFontSizeMultiplier={1.1} style={{ fontSize: 15, lineHeight: 20 }}>
            {ev.title}
          </ILText>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <MaterialIcons name={meet ? 'place' : 'videocam'} size={15} color={meet ? '#C8161D' : '#1B7A4A'} />
            <ILText role="bodySm" color={G.body} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ flex: 1, marginLeft: 5, fontSize: 13, lineHeight: 18 }}>
              {added && !meet ? 'In your calendar' : place(ev)}
            </ILText>
            <MaterialIcons name={meet ? 'chevron-right' : added ? 'check-circle' : 'event'} size={18} color={added && !meet ? '#1B7A4A' : '#C8161D'} />
          </View>
        </View>
      </Pressable>
    </Reanimated.View>
  );
}
