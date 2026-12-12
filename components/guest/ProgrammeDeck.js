import React, { useEffect, useRef, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G, af } from '../../constants/guestTheme';

const LOOK = {
  mc: { bg: G.cta, ink: '#FFFFFF', big: '#FFFFFF', n: '2', unit: 'evenings' },
  lep: { bg: G.teal, ink: '#FFFFFF', big: G.pink, n: '11', unit: 'steps' },
  '100bm': { bg: G.pink, ink: G.ink, big: G.cta, n: '6', unit: 'months' },
  mbw: { bg: G.tealMid, ink: '#FFFFFF', big: G.page, n: '1', unit: 'year' },
};
const HEIGHT = 430;
const STEP_MS = 5000;
const HOLD_MS = 9000;
const SPRING = { damping: 19, stiffness: 120, mass: 0.9 };

/**
 * Turns the deck by itself while this page is on screen. On its own, so that changing tabs redraws
 * nothing else: the question used to be asked by Home, which then redrew the whole page each time.
 */
function AutoTurn({ pos, touched }) {
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return undefined;
    const t = setInterval(() => {
      if (Date.now() - touched.current < HOLD_MS) return;
      pos.value = withSpring(Math.round(pos.value) + 1, SPRING);
    }, STEP_MS);
    return () => clearInterval(t);
  }, [focused, pos, touched]);
  return null;
}

/**
 * The programmes as a pile of posters. She throws the top one aside and the next comes up;
 * swiping the other way brings it back. It turns by itself until she touches it.
 */
export default function ProgrammeDeck({ slides, onOpen, style }) {
  const { width: screen } = useWindowDimensions();
  const width = screen - 40;
  const n = slides.length;
  const reduced = useReducedMotion();
  const pos = useSharedValue(0);
  const from = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const touched = useRef(0);
  const touch = () => {
    touched.current = Date.now();
  };

  useAnimatedReaction(
    () => ((Math.round(pos.value) % n) + n) % n,
    (i, prev) => {
      if (i !== prev) runOnJS(setIndex)(i);
    },
    [n]
  );
  const go = (by) => {
    touch();
    const to = Math.round(pos.value) + by;
    pos.value = reduced ? to : withSpring(to, SPRING);
  };

  const pan = Gesture.Pan()
    .enabled(n > 1)
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onStart(() => {
      from.value = Math.round(pos.value);
      runOnJS(touch)();
    })
    .onUpdate((e) => {
      pos.value = from.value - Math.max(-1, Math.min(1, e.translationX / (width * 0.85)));
    })
    .onEnd((e) => {
      const flick = Math.abs(e.velocityX) > 500 ? -Math.sign(e.velocityX) : 0;
      const moved = pos.value - from.value;
      const by = flick || (Math.abs(moved) > 0.28 ? Math.sign(moved) : 0);
      pos.value = withSpring(from.value + by, SPRING);
      runOnJS(touch)();
    });

  return (
    <View style={style}>
      {reduced || n < 2 ? null : <AutoTurn pos={pos} touched={touched} />}
      <GestureDetector gesture={pan} touchAction="pan-y">
        <View style={{ height: HEIGHT + 34 }}>
          {slides.map((s, i) => (
            <Poster
              key={s.key || s.program}
              s={s}
              i={i}
              n={n}
              pos={pos}
              width={width}
              top={i === index}
              onOpen={() => onOpen(s)}
            />
          ))}
        </View>
      </GestureDetector>
      {n > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 10 }}>
          <Arrow name="arrow-back" label="Previous programme" onPress={() => go(-1)} />
          <ILText role="label" color={G.ink} align="center" style={{ fontSize: 14, width: 72 }}>
            {`${index + 1} of ${n}`}
          </ILText>
          <Arrow name="arrow-forward" label="Next programme" onPress={() => go(1)} />
        </View>
      ) : null}
    </View>
  );
}

/** Depth in the pile: 0 on top, 1 under it …; between -1 and 0 the card is being thrown aside. */
function depthOf(i, pos, n) {
  'worklet';
  const r = (((i - pos) % n) + n) % n;
  return n > 1 && r > n - 1 ? r - n : r;
}

function Poster({ s, i, n, pos, width, top, onOpen }) {
  const look = LOOK[s.id] || LOOK.lep;
  const known = Boolean(LOOK[s.id]);
  // Only a picture staff set in the CMS; otherwise the poster is colour and type.
  const photo = s.photo || null;
  const ink = photo ? '#FFFFFF' : look.ink;

  const card = useAnimatedStyle(() => {
    const d = depthOf(i, pos.value, n);
    if (d < 0) {
      return {
        zIndex: n + 1,
        opacity: 1,
        transform: [
          { translateX: d * width * 1.25 },
          { translateY: d * -40 },
          { rotateZ: `${d * 16}deg` },
          { scale: 1 },
        ],
      };
    }
    return {
      zIndex: n - Math.round(d),
      opacity: interpolate(d, [0, 2, 3], [1, 1, 0], Extrapolation.CLAMP),
      transform: [
        { translateX: 0 },
        { translateY: interpolate(d, [0, 1, 2, 3], [0, 30, 58, 58], Extrapolation.CLAMP) },
        { rotateZ: '0deg' },
        { scale: interpolate(d, [0, 1, 2, 3], [1, 0.94, 0.88, 0.84], Extrapolation.CLAMP) },
      ],
    };
  });
  const big = useAnimatedStyle(() => {
    const d = depthOf(i, pos.value, n);
    return {
      transform: [
        { translateX: d < 0 ? d * -90 : interpolate(d, [0, 1], [0, 70], Extrapolation.CLAMP) },
        { scale: d < 0 ? 1 : interpolate(d, [0, 1], [1, 0.55], Extrapolation.CLAMP) },
      ],
    };
  });

  return (
    <Reanimated.View
      pointerEvents={top ? 'auto' : 'none'}
      accessibilityElementsHidden={!top}
      importantForAccessibility={top ? 'auto' : 'no-hide-descendants'}
      style={[
        {
          position: 'absolute',
          left: 0,
          width,
          height: HEIGHT,
          borderRadius: 28,
          overflow: 'hidden',
          backgroundColor: look.bg,
          padding: 22,
        },
        card,
      ]}
    >
      {photo ? (
        <>
          <Image
            source={photo}
            style={{ position: 'absolute', top: 0, left: 0, width, height: HEIGHT }}
            resizeMode="cover"
          />
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width,
              height: HEIGHT,
              backgroundColor: 'rgba(10,32,40,0.6)',
            }}
          />
        </>
      ) : null}
      {known && !photo ? (
        <Reanimated.View style={[{ flexDirection: 'row', alignItems: 'flex-end', height: 150 }, big]}>
          <ILText
            role="title"
            color={look.big}
            maxFontSizeMultiplier={1}
            style={[af, { fontFamily: IL_FONTS.displayBold, fontSize: 168, lineHeight: 168, letterSpacing: -10 }]}
          >
            {look.n}
          </ILText>
          <ILText
            role="title"
            color={look.big}
            maxFontSizeMultiplier={1}
            style={[
              af,
              { fontFamily: IL_FONTS.displayBold, fontSize: 34, lineHeight: 40, marginLeft: 16, marginBottom: 18 },
            ]}
          >
            {look.unit}
          </ILText>
        </Reanimated.View>
      ) : (
        <View style={{ height: 150 }} />
      )}
      <ILText role="label" color={ink} numberOfLines={1} style={{ marginTop: 10, fontSize: 14 }}>
        {s.program}
      </ILText>
      <ILText
        role="title"
        color={ink}
        numberOfLines={2}
        maxFontSizeMultiplier={1.1}
        style={{ marginTop: 6, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 31 }}
      >
        {s.title}
      </ILText>
      <ILText
        role="bodySm"
        color={ink}
        numberOfLines={3}
        maxFontSizeMultiplier={1.1}
        style={{ marginTop: 8, fontSize: 14, lineHeight: 20 }}
      >
        {s.body}
      </ILText>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        style={{
          position: 'absolute',
          left: 22,
          right: 22,
          bottom: 22,
          minHeight: 50,
          backgroundColor: '#FFFFFF',
          borderRadius: 999,
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'center',
        }}
      >
        <ILText role="label" color={G.ink} style={{ fontSize: 16 }}>
          {s.cta}
        </ILText>
        <MaterialIcons name="arrow-forward" size={18} color={G.ink} style={{ marginLeft: 8 }} />
      </Pressable>
    </Reanimated.View>
  );
}

function Arrow({ name, label, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: G.dash,
        backgroundColor: G.white,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialIcons name={name} size={18} color={G.ink} />
    </Pressable>
  );
}
