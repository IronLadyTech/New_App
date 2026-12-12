import React, { useEffect, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Circle, Path } from 'react-native-svg';
import Reanimated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { LEP_PRINCIPLE_TITLES } from '../../constants/lepPrincipleWatch';

const APath = Reanimated.createAnimatedComponent(Path);

/** Nine stars each, joined into a picture: stairs to stand on, a ripple going out, a crown. */
const SKIES = [
  { name: 'Foundation', from: 1, at: [[0.1, 0.9], [0.1, 0.68], [0.3, 0.68], [0.3, 0.47], [0.5, 0.47], [0.5, 0.27], [0.7, 0.27], [0.7, 0.07], [0.9, 0.07]] },
  { name: 'Influence', from: 10, at: [[0.5, 0.47], [0.68, 0.38], [0.72, 0.6], [0.52, 0.74], [0.3, 0.64], [0.26, 0.36], [0.45, 0.15], [0.72, 0.12], [0.9, 0.34]] },
  { name: 'Command', from: 19, closed: true, at: [[0.09, 0.22], [0.29, 0.5], [0.5, 0.1], [0.71, 0.5], [0.91, 0.22], [0.84, 0.8], [0.62, 0.88], [0.38, 0.88], [0.16, 0.8]] },
];
const DUST = Array.from({ length: 34 }, (_, i) => [((i * 61) % 97) / 97, ((i * 37) % 89) / 89, 0.6 + (i % 3) * 0.5]);

/** A four-pointed star of radius r around 0,0. */
function starPath(r) {
  const a = r * 0.14;
  const b = r * 0.3;
  return `M0 ${-r} C${a} ${-b} ${b} ${-a} ${r} 0 C${b} ${a} ${a} ${b} 0 ${r} C${-a} ${b} ${-b} ${a} ${-r} 0 C${-b} ${-a} ${-a} ${-b} 0 ${-r} Z`;
}
const BIG = starPath(20);
const SMALL = starPath(13);

const skyOf = (n) => Math.floor((n - 1) / 9);

/**
 * The 27 principles as 27 stars to steer by: three pictures of nine. Today's star glows red.
 * `open` is how many of them she can enter; the others show their name and wait for her enrollment.
 */
export default function PrincipleSky({ today, open = 27, onOpen, onEnroll, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 480);
  const H = Math.round(W * 0.86);
  const [n, setN] = useState(today && today <= open ? today : 1);
  const sky = skyOf(n);
  const { at, from, closed } = SKIES[sky];
  const locked = n > open;
  const go = () => (locked ? onEnroll?.() : onOpen(n));

  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const draw = useSharedValue(reduced ? 1 : 0);
  const glow = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    draw.value = 0;
    draw.value = withDelay(120, withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.cubic) }));
  }, [sky, reduced, draw]);
  useEffect(() => {
    if (reduced || !focused) return undefined;
    glow.value = 0;
    glow.value = withRepeat(withTiming(1, { duration: 1900, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(glow);
  }, [reduced, focused, glow]);

  const pts = at.map(([x, y]) => [12 + x * (W - 24), 18 + y * (H - 46)]);
  const path = closed ? [...pts, pts[0]] : pts;
  let long = 0;
  for (let i = 1; i < path.length; i += 1) long += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  const d = path.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const line = useAnimatedProps(() => ({ strokeDashoffset: long * (1 - draw.value) }), [long]);

  return (
    <View style={style}>
      <View style={{ width: W, alignSelf: 'center', borderRadius: 28, overflow: 'hidden', backgroundColor: '#0C2A35' }}>
        <View style={{ flexDirection: 'row', paddingHorizontal: 12, paddingTop: 14 }}>
          {SKIES.map((s, i) => {
            const on = i === sky;
            return (
              <Pressable
                key={s.name}
                onPress={() => setN(today && skyOf(today) === i ? today : s.from)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={{ flex: 1, minHeight: 44, marginHorizontal: 3, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#FFFDF7' : '#1D4552' }}
              >
                <ILText role="label" color={on ? G.ink : '#FFFFFF'} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 18 }}>
                  {s.name}
                </ILText>
              </Pressable>
            );
          })}
        </View>

        <View style={{ width: W, height: H }}>
          <Svg width={W} height={H} style={{ position: 'absolute' }}>
            {DUST.map(([x, y, r], i) => (
              <Circle key={i} cx={x * W} cy={y * H} r={r} fill="#5E8792" />
            ))}
            <APath d={d} stroke="#F8D6D4" strokeWidth={1.6} fill="none" strokeLinejoin="round" strokeDasharray={[long, long]} animatedProps={line} />
          </Svg>
          {pts.map(([x, y], i) => (
            <Star
              key={from + i}
              n={from + i}
              i={i}
              x={x}
              y={y}
              on={from + i === n}
              today={from + i === today}
              locked={from + i > open}
              draw={draw}
              glow={glow}
              onPress={() => setN(from + i)}
            />
          ))}
        </View>

        <View style={{ paddingHorizontal: 22, paddingBottom: 22, minHeight: 168, justifyContent: 'flex-end' }}>
          <ILText role="label" color="#F8D6D4" style={{ fontSize: 14, lineHeight: 19 }}>
            {n === today ? `Today’s star, principle ${n}` : `Principle ${n} of 27`}
          </ILText>
          <ILText role="title" color="#FFFFFF" style={{ marginTop: 2, fontFamily: IL_FONTS.displayBold, fontSize: 24, lineHeight: 32 }}>
            {LEP_PRINCIPLE_TITLES[n]}
          </ILText>
          <Pressable
            onPress={go}
            accessibilityRole="button"
            style={{ alignSelf: 'flex-start', marginTop: 14, minHeight: 48, paddingHorizontal: 20, borderRadius: 24, backgroundColor: locked ? '#FFFDF7' : '#D3151C', flexDirection: 'row', alignItems: 'center' }}
          >
            <MaterialIcons name={locked ? 'lock' : 'play-arrow'} size={locked ? 18 : 24} color={locked ? '#C8161D' : '#FFFFFF'} />
            <ILText role="label" color={locked ? G.ink : '#FFFFFF'} style={{ marginLeft: 7, fontSize: 15, lineHeight: 20 }}>
              {locked ? 'Enroll to open' : 'Watch and practice'}
            </ILText>
          </Pressable>
        </View>
      </View>

      {/* The same nine by name, for a quick find */}
      <View style={{ width: W, alignSelf: 'center', marginTop: 14, borderRadius: 24, backgroundColor: '#FFFDF7', paddingHorizontal: 18, paddingVertical: 6 }}>
        {at.map((_, i) => {
          const k = from + i;
          const shut = k > open;
          return (
            <Pressable
              key={k}
              onPress={() => (shut ? onEnroll?.() : onOpen(k))}
              accessibilityRole="button"
              accessibilityLabel={`Principle ${k}, ${LEP_PRINCIPLE_TITLES[k]}. ${shut ? 'Opens when you enroll' : 'Open'}`}
              style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', borderTopWidth: i ? 1 : 0, borderTopColor: '#E9E4D6' }}
            >
              <ILText role="title" color={k === today ? '#D3151C' : G.ink} style={{ width: 38, fontFamily: IL_FONTS.displayBold, fontSize: 18, lineHeight: 25 }}>
                {k}
              </ILText>
              <ILText role="label" color={G.ink} style={{ flex: 1, paddingVertical: 8, fontSize: 15, lineHeight: 21 }}>
                {LEP_PRINCIPLE_TITLES[k]}
              </ILText>
              <MaterialIcons name={shut ? 'lock-outline' : 'chevron-right'} size={shut ? 18 : 22} color={shut ? G.meta : '#D3151C'} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Star({ n, i, x, y, on, today, locked, draw, glow, onPress }) {
  // Each star lights as the line reaches it.
  const lit = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, (draw.value - (i / 9) * 0.85) / 0.12));
    return { opacity: 0.25 + 0.75 * p, transform: [{ scale: 0.6 + 0.4 * p }] };
  });
  const halo = useAnimatedStyle(() => ({ opacity: interpolate(glow.value, [0, 0.15, 1], [0, 0.55, 0]), transform: [{ scale: 0.5 + glow.value * 0.8 }] }));
  const color = today ? '#FF4B50' : locked ? '#7FA2AC' : '#FFFFFF';
  return (
    <Pressable
      onPress={onPress}
      pressFeedback={false}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`${today ? 'Today’s star. ' : ''}Principle ${n}, ${LEP_PRINCIPLE_TITLES[n]}`}
      style={{ position: 'absolute', left: x - 24, top: y - 24, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
    >
      {today ? <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', width: 48, height: 48, borderRadius: 24, backgroundColor: '#ED1D24' }, halo]} /> : null}
      <Reanimated.View pointerEvents="none" style={lit}>
        <Svg width={44} height={44} viewBox="-22 -22 44 44">
          <Circle r={on ? 11 : 7} fill="#0C2A35" />
          <Path d={on ? BIG : SMALL} fill={color} />
        </Svg>
      </Reanimated.View>
      <ILText role="label" color={on ? '#FFFFFF' : '#C9DADF'} maxFontSizeMultiplier={1} style={{ position: 'absolute', left: 33, top: 27, fontSize: 12, lineHeight: 16 }}>
        {n}
      </ILText>
    </Pressable>
  );
}
