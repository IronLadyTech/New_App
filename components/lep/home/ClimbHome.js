import React, { useEffect, useMemo, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import Reanimated, {
  Easing,
  FadeInDown,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../../il/Press';
import ILText from '../../il/ILText';
import { G } from '../../../constants/guestTheme';
import { IL_FONTS } from '../../../constants/ironLadyBrand';
import { nowIst } from '../../../utils/lepChallenges';
import { TourTarget } from '../../il/Tour';
import useProfilePhoto from '../useProfilePhoto';

const APath = Reanimated.createAnimatedComponent(Path);
const W0 = 390; // the scene is drawn on 390 x 600 and scaled to the phone
const H0 = 600;

const SKIES = {
  dawn: ['#143F4E', '#A84A50', '#F6C9B8'],
  day: ['#12404F', '#4C8592', '#F3DCD2'],
  dusk: ['#15303F', '#8E2A34', '#EE9C82'],
  night: ['#061A22', '#113744', '#33616F'],
};
function skyNow() {
  const h = nowIst().mins / 60;
  return h < 5 || h >= 19.5 ? 'night' : h < 10 ? 'dawn' : h < 16.5 ? 'day' : 'dusk';
}

// Today's trail: three bends up the hill, ending at tonight's camp.
const CURVES = [
  [[64, 548], [200, 574], [350, 545], [318, 490]],
  [[318, 490], [288, 440], [112, 486], [100, 438]],
  [[100, 438], [92, 392], [226, 418], [262, 356]],
];
const TRAIL = `M${CURVES[0][0]} ${CURVES.map((c) => `C${c[1]} ${c[2]} ${c[3]}`).join(' ')}`;
const POINTS = (() => {
  const out = [];
  CURVES.forEach((c, i) => {
    for (let s = i ? 1 : 0; s <= 24; s += 1) {
      const t = s / 24;
      const u = 1 - t;
      const at = (k) => u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k];
      out.push([at(0), at(1)]);
    }
  });
  return out;
})();
const DIST = POINTS.reduce((a, p, i) => [...a, i ? a[i - 1] + Math.hypot(p[0] - POINTS[i - 1][0], p[1] - POINTS[i - 1][1]) : 0], []);
const LENGTH = DIST[DIST.length - 1];
const STEPS = POINTS.map((_, i) => i / (POINTS.length - 1));
const XS = POINTS.map((p) => p[0]);
const YS = POINTS.map((p) => p[1]);
const STARS = [[30, 130], [92, 92], [150, 150], [214, 106], [262, 168], [318, 120], [360, 190], [58, 206], [340, 250]];

/** Home as a climb: her B-HAG is the peak, and each thing she finishes today walks her up. */
export default function ClimbHome({ top, kicker, title, bhag, picks, onPick, onBhag, onMe, camp }) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const sx = width / W0;
  const sy = Math.min(width, 480) / W0;
  const extra = Math.max(0, top - 84);
  const height = H0 * sy + extra;
  const sky = useMemo(skyNow, []);
  const done = picks.filter((p) => p.done).length;
  const total = picks.length;
  const full = total > 0 && done === total;
  const [chosen, setChosen] = useState(null);
  // Done ones first along the trail, so the light always runs unbroken from its start.
  const stops = useMemo(() => [...picks.filter((p) => p.done), ...picks.filter((p) => !p.done)], [picks]);
  const pick = stops.find((p) => p.slot === chosen && !p.done) || stops.find((p) => !p.done) || null;

  const enter = useSharedValue(reduced ? 1 : 0);
  const walk = useSharedValue(0);
  const breathe = useSharedValue(0);
  const drift = useSharedValue(0);
  const camped = useSharedValue(0);
  useEffect(() => {
    if (!reduced) enter.value = withTiming(1, { duration: 1500, easing: Easing.out(Easing.cubic) });
  }, [reduced, enter]);
  useEffect(() => {
    const to = total ? done / total : 0;
    walk.value = reduced ? to : withDelay(500, withTiming(to, { duration: 1800, easing: Easing.inOut(Easing.cubic) }));
  }, [done, total, reduced, walk]);
  useEffect(() => {
    if (reduced || !focused) return;
    breathe.value = withRepeat(withSequence(withTiming(1, { duration: 1700 }), withTiming(0, { duration: 1700 })), -1);
    drift.value = 0;
    drift.value = withRepeat(withTiming(1, { duration: 46000, easing: Easing.linear }), -1);
  }, [reduced, focused, breathe, drift]);
  useEffect(() => {
    camped.value = full ? (reduced ? 1 : withDelay(2100, withTiming(1, { duration: 900 }))) : 0;
  }, [full, reduced, camped]);

  const sun = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - enter.value) * 170 * sy }] }));
  const back = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - enter.value) * 60 }] }));
  const front = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - enter.value) * 150 }] }));
  const cloud = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(drift.value, [0, 1], [-160, width + 40]) }] }));
  const cloud2 = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(drift.value, [0, 1], [width, -200]) }] }));
  const lit = useAnimatedProps(() => ({
    strokeDasharray: [Math.max(0.01, interpolate(walk.value, STEPS, DIST)), LENGTH * 2],
  }));
  const person = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [
      { translateX: interpolate(walk.value, STEPS, XS) * sx - 30 },
      // A small bob while she walks.
      { translateY: interpolate(walk.value, STEPS, YS) * sy - 88 - Math.abs(Math.sin(walk.value * Math.PI * 12)) * 5 },
    ],
  }));
  const halo = useAnimatedStyle(() => ({ opacity: 0.55 - breathe.value * 0.4, transform: [{ scale: 1 + breathe.value * 0.35 }] }));
  const flag = useAnimatedStyle(() => ({ transform: [{ skewY: `${(breathe.value - 0.5) * 16}deg` }, { scaleX: 0.92 + breathe.value * 0.08 }] }));
  const stars = useAnimatedStyle(() => ({ opacity: 0.45 + breathe.value * 0.55 }));
  const fire = useAnimatedStyle(() => ({ opacity: camped.value * (0.75 + breathe.value * 0.25), transform: [{ scale: 0.5 + camped.value * 0.5 + breathe.value * 0.06 }] }));

  const scene = { position: 'absolute', left: 0, bottom: 0, width, height: H0 * sy };
  const art = { width, height: H0 * sy, viewBox: `0 0 ${W0} ${H0}`, preserveAspectRatio: 'none' };
  const late = sky === 'night';
  const [c1, c2, c3] = SKIES[sky];

  return (
    <View style={{ marginHorizontal: -20 }}>
      <View style={{ height, overflow: 'hidden', backgroundColor: c1 }}>
        <Svg width={width} height={height} style={{ position: 'absolute' }}>
          <Defs>
            <LinearGradient id="climbSky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.12" stopColor={c1} />
              <Stop offset="0.5" stopColor={c2} />
              <Stop offset="0.72" stopColor={c3} />
            </LinearGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#climbSky)" />
        </Svg>
        {late ? (
          <Reanimated.View pointerEvents="none" style={[scene, stars]}>
            <Svg {...art}>
              {STARS.map(([x, y], i) => <Circle key={x} cx={x} cy={y} r={i % 3 ? 1.3 : 2} fill="#FFFDF7" />)}
            </Svg>
          </Reanimated.View>
        ) : null}
        <Reanimated.View
          pointerEvents="none"
          style={[{ position: 'absolute', left: 282 * sx, bottom: (H0 - 300) * sy, width: 74 * sy, height: 74 * sy, borderRadius: 40 * sy, backgroundColor: late ? '#F3EBD8' : '#FFF3DC' }, sun]}
        />
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', top: height * 0.43 }, cloud]}>
          <Cloud size={130} />
        </Reanimated.View>
        <Reanimated.View pointerEvents="none" style={[scene, back]}>
          <Svg {...art}>
            <Path d="M0 438 L62 368 L112 398 L212 250 L262 318 L300 290 L390 402 L390 600 L0 600Z" fill={late ? '#1D4957' : '#3B6C79'} />
            <Path d="M212 250 L186 289 L203 282 L214 296 L228 280 L240 288Z" fill="#FFFDF7" opacity={late ? 0.75 : 0.95} />
            <Path d="M0 470 L80 412 L150 436 L250 372 L330 420 L390 392 L390 600 L0 600Z" fill={late ? '#164250' : '#235664'} />
          </Svg>
          {/* The flag on the peak: her B-HAG */}
          <View style={{ position: 'absolute', left: 211 * sx, top: 216 * sy, width: 2.5, height: 36 * sy, backgroundColor: '#FFFDF7' }} />
          <Reanimated.View style={[{ position: 'absolute', left: 211 * sx + 2, top: 217 * sy, transformOrigin: 'left' }, flag]}>
            <Svg width={30} height={20} viewBox="0 0 30 20">
              <Path d="M0 0 L30 3 L23 10 L30 17 L0 20Z" fill="#E52A2A" />
            </Svg>
          </Reanimated.View>
        </Reanimated.View>
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', top: height * 0.6, opacity: 0.6 }, cloud2]}>
          <Cloud size={170} />
        </Reanimated.View>

        <Reanimated.View style={[scene, front]} pointerEvents="box-none">
          <View pointerEvents="none">
            <Svg {...art}>
              <Path d="M0 468 C60 428 130 402 188 376 C230 356 250 342 280 344 C326 348 350 388 390 404 L390 600 L0 600Z" fill="#0C2D38" />
              <Path d="M0 566 C80 540 150 596 250 580 C310 570 350 574 390 560 L390 600 L0 600Z" fill="#08232C" />
              <Path d={TRAIL} fill="none" stroke="#FFFFFF" strokeOpacity={0.28} strokeWidth={4} strokeLinecap="round" strokeDasharray="1 11" />
              <APath d={TRAIL} fill="none" stroke="#FFD9A0" strokeOpacity={0.28} strokeWidth={13} strokeLinecap="round" animatedProps={lit} />
              <APath d={TRAIL} fill="none" stroke="#FFE9C9" strokeWidth={4.5} strokeLinecap="round" animatedProps={lit} />
              {/* Tonight's camp */}
              <Path d="M290 352 L310 320 L330 352Z" fill="#E52A2A" />
              <Path d="M304 352 L310 335 L316 352Z" fill={full ? '#FFE9C9' : '#7A1216'} />
            </Svg>
          </View>
          <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', left: 310 * sx - 60, top: 342 * sy - 60 }, fire]}>
            <Svg width={120} height={120}>
              <Circle cx={60} cy={60} r={58} fill="#FFC37A" opacity={0.14} />
              <Circle cx={60} cy={60} r={36} fill="#FFC37A" opacity={0.2} />
            </Svg>
          </Reanimated.View>
          <TourTarget name="home.trail" pointerEvents="none" style={{ position: 'absolute', left: 22 * sx, right: 22 * sx, top: 312 * sy, height: 256 * sy }} />
          {stops.map((p, i) => {
            const at = POINTS[Math.round(((i + 1) / total) * (POINTS.length - 1))];
            const on = pick?.slot === p.slot;
            return (
              <Pressable
                key={p.slot}
                onPress={() => (p.done ? onPick(p) : setChosen(p.slot))}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${p.title}. ${p.done ? 'Done today' : 'Show this step'}`}
                style={{ position: 'absolute', left: at[0] * sx - 24, top: at[1] * sy - 24, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
              >
                {on ? <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', width: 42, height: 42, borderRadius: 21, backgroundColor: '#E52A2A' }, halo]} /> : null}
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: p.done ? '#FFE9C9' : on ? '#E52A2A' : '#24505D',
                    borderWidth: 2,
                    borderColor: p.done ? '#FFE9C9' : '#FFFDF7',
                  }}
                >
                  <MaterialIcons name={p.done ? 'check' : p.icon} size={18} color={p.done ? G.ink : '#FFFFFF'} />
                </View>
              </Pressable>
            );
          })}
          <Reanimated.View style={[{ position: 'absolute', left: 0, top: 0, width: 60 }, person]} pointerEvents="box-none">
            <Climber onMe={onMe} />
          </Reanimated.View>
        </Reanimated.View>

        <View pointerEvents="none" style={{ position: 'absolute', left: 22, right: 22, top: top + 12 }}>
          <ILText role="label" color="#F8D6D4" style={{ fontSize: 14, lineHeight: 19 }}>
            {kicker}
          </ILText>
          <ILText
            role="display"
            color="#FFFFFF"
            style={{ marginTop: 4, fontFamily: IL_FONTS.display, fontSize: width < 380 ? 28 : 32, lineHeight: width < 380 ? 35 : 40, letterSpacing: -0.6 }}
          >
            {title}
          </ILText>
        </View>
        {/* Her B-HAG, beside its flag */}
        <TourTarget name="home.bhag" pointerEvents="none" style={{ position: 'absolute', left: 22, width: 226 * sx, top: 214 * sy + extra, height: 72 * Math.max(1, sy) }} />
        <Pressable
          onPress={onBhag}
          accessibilityRole="button"
          accessibilityLabel={bhag ? `Your B-HAG: ${bhag}. Refine it` : 'Write your B-HAG'}
          style={{ position: 'absolute', left: 22, top: 222 * sy + extra, width: 172 * sx, minHeight: 48, justifyContent: 'center', borderRadius: 16, borderBottomRightRadius: 4, backgroundColor: '#FFFDF7', paddingHorizontal: 12, paddingVertical: 8 }}
        >
          <ILText role="label" color={G.cta} style={{ fontSize: 12, lineHeight: 16 }}>
            Your B-HAG
          </ILText>
          <ILText role="label" color={G.ink} numberOfLines={2} style={{ fontSize: 13, lineHeight: 18 }}>
            {bhag || 'Name your peak'}
          </ILText>
        </Pressable>
      </View>

      {/* One step at a time, never the whole list */}
      <View style={{ backgroundColor: '#08232C', borderBottomLeftRadius: 30, borderBottomRightRadius: 30, paddingHorizontal: 20, paddingBottom: 24, marginTop: -1 }}>
        <TourTarget name="home.step" style={{ marginTop: -26 }}>
        <Reanimated.View
          key={pick ? pick.key : 'camp'}
          entering={reduced ? undefined : FadeInDown.duration(420)}
          style={{ backgroundColor: '#FFFDF7', borderRadius: 24, padding: 18 }}
        >
          {pick ? (
            <>
              <ILText role="label" color={G.cta} style={{ fontSize: 13, lineHeight: 18 }}>
                {[done ? 'Next step up' : 'First step up', pick.meta].filter(Boolean).join(', ')}
              </ILText>
              <ILText role="title" color={G.ink} numberOfLines={2} style={{ marginTop: 4, fontFamily: IL_FONTS.display, fontSize: 22, lineHeight: 29 }}>
                {pick.title}
              </ILText>
              <Pressable
                onPress={() => onPick(pick)}
                accessibilityRole="button"
                accessibilityLabel={`Take this step: ${pick.title}`}
                style={{ marginTop: 14, minHeight: 50, borderRadius: 25, backgroundColor: '#E52A2A', alignItems: 'center', justifyContent: 'center' }}
              >
                <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
                  Take this step
                </ILText>
              </Pressable>
            </>
          ) : (
            <>
              <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 22, lineHeight: 29 }}>
                You reached today’s camp
              </ILText>
              <ILText role="body" color={G.body} style={{ marginTop: 4, fontSize: 15, lineHeight: 22 }}>
                {camp}
              </ILText>
            </>
          )}
        </Reanimated.View>
        </TourTarget>
      </View>
    </View>
  );
}

function Cloud({ size }) {
  return (
    <Svg width={size} height={size * 0.34} viewBox="0 0 100 34">
      <Path d="M8 34 C-4 34 -2 20 12 21 C14 8 34 4 42 14 C50 2 74 6 74 19 C90 14 104 26 92 34Z" fill="#FFFFFF" opacity={0.22} />
    </Svg>
  );
}

/** Her, on the trail: her own photo, or a place waiting for it. */
function Climber({ onMe }) {
  const { photo, add, busy } = useProfilePhoto();
  return (
    <Pressable
      onPress={photo ? onMe : add}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={photo ? 'You, on the trail. Open your profile' : 'Add your photo'}
      style={{ width: 60, height: 70, alignItems: 'center' }}
    >
      <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 3, borderColor: '#FFFDF7', backgroundColor: '#F8D6D4', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {photo ? <Image source={{ uri: photo }} style={{ width: 50, height: 50 }} resizeMode="cover" /> : <MaterialIcons name="add-a-photo" size={22} color={G.cta} />}
      </View>
      <View style={{ width: 0, height: 0, marginTop: -2, borderLeftWidth: 7, borderRightWidth: 7, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#FFFDF7' }} />
    </Pressable>
  );
}
