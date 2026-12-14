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
  mc: { bg: G.cta, ink: '#FFFFFF', big: '#FFFFFF', name: G.cta, n: '2', unit: 'evenings' },
  lep: { bg: G.teal, ink: '#FFFFFF', big: G.pink, name: G.teal, n: '4', unit: 'weeks' },
  '100bm': { bg: G.pink, ink: G.ink, big: G.cta, name: G.cta, n: '6', unit: 'months' },
  mbw: { bg: G.tealMid, ink: '#FFFFFF', big: G.page, name: G.tealMid, n: '1', unit: 'year' },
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
          <Arrow name="arrow-back" label="Previous program" onPress={() => go(-1)} />
          <ILText role="label" color={G.ink} align="center" style={{ fontSize: 14, width: 72 }}>
            {`${index + 1} of ${n}`}
          </ILText>
          <Arrow name="arrow-forward" label="Next program" onPress={() => go(1)} />
        </View>
      ) : null}
    </View>
  );
}

/**
 * Depth in the pile: 0 on top, 1 under it …; between -1 and 0 the card is being thrown aside.
 * The last hair of the spring counts as settled: a card left at scale 0.999 for the seconds the
 * spring takes to rest drew its words soft, and they sharpened only when it stopped.
 */
function depthOf(i, pos, n) {
  'worklet';
  const r = (((i - pos) % n) + n) % n;
  const d = n > 1 && r > n - 1 ? r - n : r;
  const whole = Math.round(d);
  return Math.abs(d - whole) < 0.02 ? whole : d;
}

function Poster({ s, i, n, pos, width, top, onOpen }) {
  const look = LOOK[s.id] || LOOK.lep;
  const known = Boolean(LOOK[s.id]);
  // Only a picture staff set in the CMS; otherwise the poster is colour and type.
  const photo = s.photo || null;
  const ink = photo ? '#FFFFFF' : look.ink;

  const card = useAnimatedStyle(() => {
    const d = depthOf(i, pos.value, n);
    if (d === 0) {
      // On top and still: no transform at all, so the text is drawn at its own size.
      return { zIndex: n, opacity: 1, transform: [] };
    }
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
  // The big number slides in; it is not scaled, so it stays sharp.
  const big = useAnimatedStyle(() => {
    const d = depthOf(i, pos.value, n);
    if (d === 0) return { opacity: 1, transform: [] };
    return {
      opacity: d < 0 ? 1 : interpolate(d, [0, 1], [1, 0], Extrapolation.CLAMP),
      transform: [{ translateX: d < 0 ? d * -90 : interpolate(d, [0, 1], [0, 70], Extrapolation.CLAMP) }],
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
        },
        card,
      ]}
    >
      {/* The whole card opens the programme, not only the button at the bottom. */}
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`${s.program}. ${s.title}. ${s.cta}`}
        style={{ flex: 1, padding: 22 }}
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
            {/* Line height above the font size and room on the right: at 168/168 with tight
                letter-spacing the top and the right edge of a single digit (the 6) were cut. */}
            <ILText
              role="title"
              color={look.big}
              maxFontSizeMultiplier={1}
              style={[
                af,
                {
                  fontFamily: IL_FONTS.displayBold,
                  fontSize: 140,
                  lineHeight: 150,
                  letterSpacing: look.n.length > 1 ? -6 : 0,
                  paddingRight: 6,
                },
              ]}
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
        {/* What kind of card this is: the Masterclass is the first step, not one of the programs. */}
        {s.id !== 'link' ? (
          <View
            style={{
              position: 'absolute',
              top: 18,
              right: 18,
              paddingHorizontal: 12,
              paddingVertical: 5,
              borderRadius: 999,
              borderWidth: 1.5,
              borderColor: ink,
            }}
          >
            <ILText role="label" color={ink} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 17 }}>
              {s.id === 'mc' ? 'Masterclass · first step' : 'Program'}
            </ILText>
          </View>
        ) : null}
        {/* The program name, set in a white pill so it reads first. */}
        <View
          style={{
            alignSelf: 'flex-start',
            marginTop: 10,
            paddingHorizontal: 12,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: '#FFFFFF',
            maxWidth: '100%',
          }}
        >
          <ILText
            role="label"
            color={photo ? G.ink : look.name}
            numberOfLines={1}
            maxFontSizeMultiplier={1.1}
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: 16, lineHeight: 20 }}
          >
            {s.program}
          </ILText>
        </View>
        <ILText
          role="title"
          color={ink}
          numberOfLines={2}
          maxFontSizeMultiplier={1.1}
          style={{ marginTop: 8, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 31 }}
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
        <View
          pointerEvents="none"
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
        </View>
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
