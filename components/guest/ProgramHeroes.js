import React, { useEffect, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import Reanimated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { useBlockEntered } from '../il/RevealScroll';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { firstName, womanById } from '../../screens/guest/womenStories';

/** The opening picture of each program page. Motion on the UI thread; reduced motion shows the end. */

const ROOFS = [
  // x, width, height (of 100 across, 60 up)
  [0, 11, 24], [11, 9, 36], [20, 12, 18], [32, 10, 42], [42, 13, 28], [55, 9, 48], [64, 12, 22], [76, 10, 38], [86, 14, 27],
];

/** Masterclass: the sun goes down over the city and the windows come on, with the two real dates. */
export function EveningSky({ offer }) {
  const { width: W } = useWindowDimensions();
  const H = 206;
  const BASE = 92; // the ground floor, behind the two date cards
  const RISE = 1.9; // how tall the buildings stand
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) t.value = withDelay(350, withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.cubic) }));
  }, [reduced, t]);
  const sun = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(t.value, [0, 0.9], [0, 52], Extrapolation.CLAMP) }] }));
  const lights = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0.6, 1], [0, 1], Extrapolation.CLAMP) }));
  const s = W / 100;
  return (
    <View style={{ height: H, overflow: 'hidden', backgroundColor: G.tealMid }}>
      <Reanimated.View style={[{ position: 'absolute', top: 6, left: W * 0.5 - 36, width: 72, height: 72, borderRadius: 36, backgroundColor: '#F2A65A' }, sun]} />
      <Svg width={W} height={H} style={{ position: 'absolute', bottom: 0, left: 0 }}>
        {ROOFS.map(([x, w, h]) => (
          <Rect key={x} x={x * s} y={H - BASE - h * RISE} width={w * s + 1} height={BASE + h * RISE} fill="#0B2C36" />
        ))}
      </Svg>
      <Reanimated.View style={[{ position: 'absolute', top: 0, left: 0 }, lights]}>
        <Svg width={W} height={H}>
          {ROOFS.flatMap(([x, w, h], b) =>
            Array.from({ length: Math.floor(h / 7) }, (_, r) =>
              [0.22, 0.6].map((c, k) =>
                (b * 3 + r * 5 + k * 2) % 4 === 0 ? null : (
                  <Rect key={`${b}-${r}-${k}`} x={(x + w * c) * s} y={H - BASE - h * RISE + 10 + r * 17} width={w * 0.18 * s} height={8} rx={1.5} fill="#FFD9A0" />
                )
              )
            )
          )}
        </Svg>
      </Reanimated.View>
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 16, flexDirection: 'row' }}>
        {[offer.first, offer.second].map((d, i) => (
          <View key={i} style={{ flex: 1, marginLeft: i ? 10 : 0, borderRadius: 16, backgroundColor: '#FFFDF7', paddingHorizontal: 14, paddingVertical: 10 }}>
            <ILText role="bodySm" color={G.body} style={{ fontSize: 14, lineHeight: 18 }}>
              Evening {i + 1}
            </ILText>
            <ILText role="title" color={G.ink} maxFontSizeMultiplier={1.05} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 18, lineHeight: 26 }}>
              {d.day} {d.date} {d.month}
            </ILText>
            <ILText role="bodySm" color={G.body} maxFontSizeMultiplier={1.05} style={{ fontSize: 14, lineHeight: 18 }}>
              {d.time}
            </ILText>
          </View>
        ))}
      </View>
    </View>
  );
}

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** LEP: the month on the wall. The days she meets her batch are red; she taps a week to open it. */
export function MonthPage({ weeks }) {
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  const w = weeks[at];
  return (
    <View style={{ backgroundColor: '#FFFDF7', borderRadius: 22, overflow: 'hidden', marginTop: 20 }}>
      <View style={{ height: 22, backgroundColor: '#C8161D', flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center' }}>
        {[0, 1, 2, 3, 4].map((k) => (
          <View key={k} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: G.tealMid }} />
        ))}
      </View>
      <View style={{ paddingHorizontal: 10, paddingTop: 10 }}>
        <View style={{ flexDirection: 'row', marginBottom: 4 }}>
          {DOW.map((d) => (
            <ILText key={d} role="label" color={G.body} align="center" maxFontSizeMultiplier={1} style={{ flex: 1, fontSize: 14, lineHeight: 18 }}>
              {d}
            </ILText>
          ))}
        </View>
        {weeks.map((row, r) => (
          <Pressable
            key={row.t}
            onPress={() => setAt(r)}
            accessibilityRole="button"
            accessibilityState={{ selected: r === at }}
            accessibilityLabel={`${row.k}: ${row.t}, ${row.when}`}
            style={{ flexDirection: 'row', height: 46, borderRadius: 14, backgroundColor: r === at ? G.pink : 'transparent', alignItems: 'center' }}
          >
            {DOW.map((d, c) => (
              <View key={d} style={{ flex: 1, alignItems: 'center' }}>
                {row.days.includes(c) ? <DayDot i={r * 2 + c} reduced={reduced} /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#D9D3C3' }} />}
              </View>
            ))}
          </Pressable>
        ))}
      </View>
      <View style={{ margin: 10, marginTop: 8, borderTopWidth: 1, borderTopColor: G.dash, padding: 10, minHeight: 142 }}>
        <ILText role="label" color="#C8161D" style={{ fontSize: 14, lineHeight: 19 }}>
          {w.k}
        </ILText>
        <ILText role="title" color={G.ink} style={{ marginTop: 2, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 30 }}>
          {w.t}
        </ILText>
        <ILText role="label" color={G.ink} style={{ marginTop: 3, fontSize: 14, lineHeight: 20 }}>
          {w.when}
        </ILText>
        <ILText role="bodySm" color={G.body} style={{ marginTop: 3, fontSize: 16, lineHeight: 21 }}>
          {w.d}
        </ILText>
      </View>
    </View>
  );
}

function DayDot({ i, reduced }) {
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) p.value = withDelay(400 + i * 90, withSpring(1, { damping: 10, stiffness: 160 }));
  }, [reduced, i, p]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: p.value }] }));
  return (
    <Reanimated.View style={[{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#1B7A4A', alignItems: 'center', justifyContent: 'center' }, style]}>
      <MaterialIcons name="videocam" size={15} color="#FFFFFF" />
    </Reanimated.View>
  );
}

/** Round the board table, clockwise from the far side. `null` is her chair. */
const BOARD = ['rekha', '2674', '444', null, '440', '432', '150'];

/** 100BM: women of the program take their chairs one by one. One chair stays empty: hers. */
export function BoardTable({ onSeat, onWoman }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width - 40, 420);
  const H = Math.round(W * 0.98);
  const size = 66;
  const rx = W / 2 - size / 2 - 2;
  const ry = H / 2 - size / 2 - 16;
  return (
    <View style={{ width: W, height: H + 26, marginTop: 18, alignSelf: 'center' }}>
      <Svg width={W} height={H} style={{ position: 'absolute' }}>
        <Ellipse cx={W / 2} cy={H / 2 + 8} rx={rx - 34} ry={ry - 30} fill="#0A2028" />
        <Ellipse cx={W / 2} cy={H / 2 - 4} rx={rx - 34} ry={ry - 30} fill="#1A5C66" />
        <Ellipse cx={W / 2} cy={H / 2 - 4} rx={rx - 48} ry={ry - 42} fill="none" stroke="#3D8F9A" strokeWidth={1.5} />
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', left: W * 0.25, right: W * 0.25, top: H / 2 - 42 }}>
        <ILText role="title" color="#FFFFFF" align="center" maxFontSizeMultiplier={1.05} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 29 }}>
          One chair is still empty
        </ILText>
      </View>
      {BOARD.map((id, i) => {
        // Her chair is the one nearest to her, at the bottom.
        const a = ((-90 + ((i + 0.5) * 360) / BOARD.length) * Math.PI) / 180;
        return (
          <Chair
            key={id || 'hers'}
            who={id ? womanById(id) : null}
            i={i}
            size={size}
            x={W / 2 + rx * Math.cos(a) - size / 2}
            y={H / 2 + ry * Math.sin(a) - size / 2 - 8}
            onPress={id ? () => onWoman(id) : onSeat}
          />
        );
      })}
    </View>
  );
}

function Chair({ who, i, size, x, y, onPress }) {
  const reduced = useReducedMotion();
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) p.value = withDelay(350 + i * 170 + (who ? 0 : 900), withSpring(1, { damping: 11, stiffness: 130 }));
  }, [reduced, i, who, p]);
  const sit = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 2), transform: [{ scale: 0.4 + 0.6 * p.value }] }));
  const label = who ? firstName(who.name) : 'You';
  return (
    <Reanimated.View style={[{ position: 'absolute', left: x, top: y, width: size }, sit]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={who ? `${who.name}. ${who.after}. Open her story` : 'The empty chair is yours. Take the first step'}
        style={{ alignItems: 'center' }}
      >
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 3,
            borderColor: '#FFFFFF',
            borderStyle: who ? 'solid' : 'dashed',
            backgroundColor: who ? G.pink : '#D3151C',
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {who ? <Image source={who.photo} style={{ width: size - 6, height: size - 6 }} /> : <MaterialIcons name="add" size={30} color="#FFFFFF" />}
        </View>
        <ILText role="label" color="#FFFFFF" align="center" numberOfLines={1} maxFontSizeMultiplier={1} style={{ width: size + 16, fontSize: 14, lineHeight: 18 }}>
          {label}
        </ILText>
      </Pressable>
    </Reanimated.View>
  );
}

const STAGES = ['Onboarding', 'Foundation', 'Pitch and strategy', 'Board ready', 'Challenge', 'Graduation'];

/** 100BM: six months as a staircase that builds while she scrolls, with a flag at the top. */
export function ClimbSteps() {
  return (
    <View style={{ marginTop: 14 }}>
      {STAGES.map((label, i) => (
        <Stair key={label} label={label} i={i} />
      )).reverse()}
    </View>
  );
}

function Stair({ label, i }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const last = i === STAGES.length - 1;
  const grow = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    const p = interpolate(entered.value, [120 + i * 45, 260 + i * 45], [0, 1], Extrapolation.CLAMP);
    return { opacity: p, transform: [{ translateX: (1 - p) * -60 }] };
  });
  return (
    <Reanimated.View
      style={[
        {
          width: `${100 - i * 9}%`,
          alignSelf: 'flex-end',
          minHeight: 48,
          marginTop: 4,
          borderTopLeftRadius: 14,
          borderBottomLeftRadius: 14,
          marginRight: -20,
          paddingLeft: 16,
          paddingRight: 28,
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: last ? '#D3151C' : ['#113744', '#16475A', '#1A5C66', '#256C77', '#2C7480'][i],
        },
        grow,
      ]}
    >
      <ILText role="label" color="#FFFFFF" style={{ flex: 1, fontSize: 16, lineHeight: 20 }}>
        {label}
      </ILText>
      {last ? <MaterialIcons name="flag" size={22} color="#FFFFFF" /> : null}
    </Reanimated.View>
  );
}
