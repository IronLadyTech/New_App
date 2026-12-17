import React, { useCallback, useEffect, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import Reanimated, {
  Easing,
  Extrapolation,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';

/**
 * The opening of About Iron Lady: a short film on one clock (`t`, in seconds, UI thread).
 * Two black-and-white scenes of what women are told, each word struck out in red; a red sweep
 * brings the colour; then the full hall and the vision. Touch skips to the end, and it can be
 * watched again. Reduced motion shows the last scene at once. Photos: iamironlady.com.
 */
const CUTS = [0, 2.9, 5.7, 8.5]; // when each scene starts
const END = 11; // everything has settled
const LAST = 40; // the last photo keeps drifting until here
const DARK = '#071D26';
const RED = '#ED1D24';

const SCENES = [
  { pic: require('../../assets/il/about/film-1.webp'), from: 0.1, to: 0.34 },
  { pic: require('../../assets/il/about/film-2.webp'), from: 0.62, to: 0.3 },
  { pic: require('../../assets/il/about/film-3.webp'), from: 0.2, to: 0.46 },
  { pic: require('../../assets/il/about/film-4.webp'), from: 0.2, to: 0.72 },
];

const CLAMP = Extrapolation.CLAMP;

export default function AboutFilm({ height: H, bottom = 0 }) {
  const { width: W } = useWindowDimensions();
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? END : 0);
  const [done, setDone] = useState(reduced);
  const small = W < 350;

  const run = useCallback(
    (from) => {
      cancelAnimation(t);
      t.value = from;
      if (!reduced) t.value = withTiming(LAST, { duration: (LAST - from) * 1000, easing: Easing.linear });
    },
    [reduced, t]
  );
  useEffect(() => {
    run(reduced ? END : 0);
    return () => cancelAnimation(t);
  }, [run, reduced, t]);
  useAnimatedReaction(
    () => t.value >= END,
    (now, before) => {
      if (now !== before) runOnJS(setDone)(now);
    }
  );

  // The red sheet that crosses the screen just as the colour arrives.
  const sweep = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(t.value, [CUTS[2] - 0.34, CUTS[2], CUTS[2] + 0.36], [-W * 1.9, 0, W * 1.9], CLAMP) },
      { skewX: '-14deg' },
    ],
  }));
  const button = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0.6, 1.1], [0, 1], CLAMP) }));

  return (
    <View style={{ height: H, backgroundColor: DARK, overflow: 'hidden' }}>
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel="Iron Lady. They said balance. They said adjust. She said win. A million women at the top."
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      >
        {SCENES.map((s, i) => (
          <Scene key={i} i={i} s={s} t={t} W={W} H={H} />
        ))}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(7,29,38,0.62)', 'rgba(7,29,38,0)']}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 130 }}
        />
        <Told t={t} from={CUTS[0] + 0.35} to={CUTS[1]} word="Balance." H={H - bottom} small={small} />
        <Told t={t} from={CUTS[1] + 0.2} to={CUTS[2] - 0.1} word="Adjust." H={H - bottom} small={small} />
        <Win t={t} H={H - bottom} small={small} />
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: -W * 0.3, width: W * 1.6, backgroundColor: RED }, sweep]} />
        <Vision t={t} small={small} bottom={bottom} />
      </View>
      {done ? null : (
        <Pressable
          onPress={() => run(CUTS[3] + 0.6)}
          pressFeedback={false}
          accessible={false}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        >
          <View style={{ flex: 1 }} />
        </Pressable>
      )}
      <Reanimated.View style={[{ position: 'absolute', right: 14, bottom: bottom + 16 }, button]}>
        <Pressable
          onPress={() => run(done ? 0 : CUTS[3] + 0.6)}
          accessibilityRole="button"
          accessibilityLabel={done ? 'Watch again' : 'Skip the opening'}
          style={{ minHeight: 44, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center' }}
        >
          <MaterialIcons name={done ? 'replay' : 'skip-next'} size={20} color="#FFFFFF" />
          <ILText role="label" color="#FFFFFF" style={{ marginLeft: 5, fontSize: 15, lineHeight: 20 }}>
            {done ? 'Watch Again' : 'Skip'}
          </ILText>
        </Pressable>
      </Reanimated.View>
    </View>
  );
}

/** One photo, slowly moving across the top of the screen. */
function Scene({ i, s, t, W, H }) {
  const h = Math.round(H * (i === 3 ? 0.62 : 0.72));
  const w = Math.max(h * 1.5, W * 1.1);
  const start = CUTS[i];
  const end = i < 3 ? CUTS[i + 1] : LAST;
  const show = useAnimatedStyle(() => ({
    opacity: i ? interpolate(t.value, [start - 0.02, start + (i === 3 ? 0.5 : 0.02)], [0, 1], CLAMP) : 1,
  }));
  const style = useAnimatedStyle(() => {
    const p = interpolate(t.value, [start, end], [0, 1], CLAMP);
    return {
      transform: [
        { translateX: -(w - W) * (s.from + (s.to - s.from) * p) },
        // Each photo lands a little too close, then settles.
        { scale: 1.04 + 0.12 * interpolate(t.value, [start, start + 0.5], [1, 0], CLAMP) },
      ],
    };
  });
  return (
    <Reanimated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: DARK }, show]}>
      <View style={{ height: h, overflow: 'hidden' }}>
        <Reanimated.Image source={s.pic} resizeMode="cover" style={[{ position: 'absolute', top: 0, left: 0, width: w, height: h }, style]} />
        <LinearGradient
          colors={['rgba(7,29,38,0)', 'rgba(7,29,38,0.8)', DARK]}
          locations={[0, 0.62, 1]}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h * (i === 3 ? 0.26 : 0.42) }}
        />
      </View>
    </Reanimated.View>
  );
}

const display = (size) => ({ fontFamily: IL_FONTS.displayBold, fontSize: size, lineHeight: Math.round(size * 1.28), letterSpacing: -size * 0.025 });

/** “They Said …”, struck out. */
function Told({ t, from, to, word, H, small }) {
  const said = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [from, from + 0.25, to - 0.22, to], [0, 1, 1, 0], CLAMP),
  }));
  const slam = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [from + 0.45, from + 0.55, to - 0.22, to], [0, 1, 1, 0], CLAMP),
    transform: [
      { translateY: interpolate(t.value, [to - 0.3, to], [0, 60], CLAMP) },
      { scale: interpolate(t.value, [from + 0.45, from + 0.68], [1.9, 1], CLAMP) },
      { rotateZ: `${interpolate(t.value, [to - 0.3, to], [0, 7], CLAMP)}deg` },
    ],
  }));
  const strike = useAnimatedStyle(() => ({
    transform: [{ rotateZ: '-4deg' }, { scaleX: interpolate(t.value, [from + 1.35, from + 1.58], [0, 1], CLAMP) }],
  }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 24, right: 24, top: H * 0.6 }}>
      <Reanimated.View style={said}>
        <ILText role="title" color="#FFFFFF" maxFontSizeMultiplier={1} style={display(small ? 26 : 30)}>
          They Said
        </ILText>
      </Reanimated.View>
      <Reanimated.View style={[{ alignSelf: 'flex-start', transformOrigin: '0% 50%' }, slam]}>
        <ILText role="display" color="#FFFFFF" maxFontSizeMultiplier={1} numberOfLines={1} style={display(small ? 58 : 68)}>
          {word}
        </ILText>
        <Reanimated.View style={[{ position: 'absolute', left: -8, right: -8, top: '54%', height: 9, borderRadius: 2, backgroundColor: RED, transformOrigin: '0% 50%' }, strike]} />
      </Reanimated.View>
    </View>
  );
}

/** “She Said Win.” */
function Win({ t, H, small }) {
  const from = CUTS[2] + 0.25;
  const to = CUTS[3];
  const said = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [from, from + 0.2, to, to + 0.3], [0, 1, 1, 0], CLAMP),
  }));
  const slam = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [from + 0.45, from + 0.52, to, to + 0.3], [0, 1, 1, 0], CLAMP),
    transform: [
      { scale: interpolate(t.value, [from + 0.45, from + 0.66, from + 0.78, from + 0.9, to], [2.4, 0.95, 1.03, 1, 1.05], CLAMP) },
      { rotateZ: '-3deg' },
    ],
  }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 24, right: 24, top: H * 0.57 }}>
      <Reanimated.View style={said}>
        <ILText role="title" color="#FFFFFF" maxFontSizeMultiplier={1} style={display(small ? 28 : 32)}>
          She Said
        </ILText>
      </Reanimated.View>
      <Reanimated.View style={[{ alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 20, paddingBottom: 8, backgroundColor: RED, transformOrigin: '0% 50%' }, slam]}>
        <ILText role="display" color="#FFFFFF" maxFontSizeMultiplier={1} numberOfLines={1} style={display(small ? 92 : 108)}>
          Win.
        </ILText>
      </Reanimated.View>
    </View>
  );
}

/** The last scene: the name, the vision, and how far it has come. It stays. */
function Vision({ t, small, bottom }) {
  const from = CUTS[3] + 0.3;
  const iron = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [from, from + 0.1], [0, 1], CLAMP),
    transform: [{ translateX: interpolate(t.value, [from, from + 0.28], [-220, 0], CLAMP) }],
  }));
  const lady = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [from + 0.15, from + 0.25], [0, 1], CLAMP),
    transform: [{ translateX: interpolate(t.value, [from + 0.15, from + 0.43], [260, 0], CLAMP) }],
  }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 24, right: 24, bottom: bottom + 68 }}>
      <View style={{ flexDirection: 'row', marginBottom: 12 }}>
        <Reanimated.View style={iron}>
          <Image source={require('../../assets/il/launch-iron.png')} style={{ width: 61, height: 30 }} />
        </Reanimated.View>
        <Reanimated.View style={[{ marginLeft: 9 }, lady]}>
          <Image source={require('../../assets/il/launch-lady.png')} style={{ width: 61, height: 30 }} />
        </Reanimated.View>
      </View>
      {['A Million Women', 'at the Top.'].map((line, i) => (
        <Line key={line} t={t} at={from + 0.55 + i * 0.28}>
          <ILText role="display" color="#FFFFFF" maxFontSizeMultiplier={1} numberOfLines={1} style={display(small ? 33 : 38)}>
            {line}
          </ILText>
        </Line>
      ))}
      <Line t={t} at={from + 1.3}>
        <ILText role="body" color="#FFFFFF" maxFontSizeMultiplier={1.15} style={{ marginTop: 8, fontSize: 16, lineHeight: 23 }}>
          India’s leadership platform for women. 1,00,000+ trained, 203+ earning ₹1 crore and more.
        </ILText>
      </Line>
    </View>
  );
}

function Line({ t, at, children }) {
  const style = useAnimatedStyle(() => {
    const p = interpolate(t.value, [at, at + 0.4], [0, 1], CLAMP);
    const e = 1 - (1 - p) * (1 - p);
    return { opacity: e, transform: [{ translateY: (1 - e) * 34 }] };
  });
  return <Reanimated.View style={style}>{children}</Reanimated.View>;
}
