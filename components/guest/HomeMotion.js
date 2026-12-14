import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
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
import BrandBackdrop from './BrandBackdrop';
import { useBlockEntered } from '../il/RevealScroll';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G, af } from '../../constants/guestTheme';
import { isLaunchRevealPending, onLaunchReveal } from '../../utils/launchReveal';

/** Guest Home's moving parts. All on the UI thread; reduced motion shows the end state. */

const OUT = Easing.bezier(0.16, 1, 0.3, 1);

/** True once the launch splash has lifted: opening motion must not play unseen underneath it. */
export function useScreenSeen() {
  const [seen, setSeen] = useState(() => !isLaunchRevealPending());
  useEffect(() => {
    if (seen) return undefined;
    const off = onLaunchReveal(() => setSeen(true));
    // Never leave the words hidden: if a phone drops the splash without telling us, show them.
    const t = setTimeout(() => setSeen(true), 6000);
    return () => {
      off();
      clearTimeout(t);
    };
  }, [seen]);
  return seen;
}

function RisingWord({ word, i, size }) {
  const reduced = useReducedMotion();
  const seen = useScreenSeen();
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced && seen) p.value = withDelay(250 + i * 95, withTiming(1, { duration: 800, easing: OUT }));
  }, [reduced, seen, i, p]);
  const line = Math.round(size * 1.25);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - p.value) * line * 1.1 }, { rotateZ: `${(1 - p.value) * 9}deg` }],
  }));
  return (
    <View style={{ overflow: 'hidden', height: line, marginRight: size * 0.25 }}>
      <Reanimated.View style={style}>
        <ILText
          role="title"
          color={G.ink}
          maxFontSizeMultiplier={1}
          style={[af, { fontFamily: IL_FONTS.displayBold, fontSize: size, lineHeight: line, letterSpacing: -0.8 }]}
        >
          {word}
        </ILText>
      </Reanimated.View>
    </View>
  );
}

/** A headline whose words rise into place one after another when Home opens. */
export function RisingLine({ text, size = 38 }) {
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={text}
      style={{ flexDirection: 'row', flexWrap: 'wrap' }}
    >
      {text.split(' ').map((w, i) => (
        <RisingWord key={`${w}${i}`} word={w} i={i} size={size} />
      ))}
    </View>
  );
}

function RollingDigit({ digit, i, size, color, font }) {
  const reduced = useReducedMotion();
  const seen = useScreenSeen();
  const line = Math.round(size * 1.25);
  const to = -digit * line;
  const y = useSharedValue(reduced ? to : line);
  useEffect(() => {
    if (reduced) y.value = to;
    else if (seen) y.value = withDelay(350 + i * 110, withTiming(to, { duration: 1600, easing: OUT }));
  }, [reduced, seen, to, i, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <View style={{ height: line, overflow: 'hidden' }}>
      <Reanimated.View style={style}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].slice(0, digit + 1).map((n) => (
          <ILText
            key={n}
            role="label"
            color={color}
            align="center"
            maxFontSizeMultiplier={1}
            style={[af, { fontFamily: font, fontSize: size, lineHeight: line, minWidth: size * 0.44 }]}
          >
            {n}
          </ILText>
        ))}
      </Reanimated.View>
    </View>
  );
}

/**
 * A number that rolls up to its value like a mileage counter, e.g. "78,000+". When the roll
 * has had its time it is swapped for the plain number, so a phone that pauses or cuts the
 * animation (app sent to the background, splash, a slow device) still shows every digit.
 */
export function RollingNumber({ value, size = 26, color = G.cta, font = IL_FONTS.bold }) {
  const reduced = useReducedMotion();
  const seen = useScreenSeen();
  const [settled, setSettled] = useState(reduced);
  useEffect(() => {
    if (reduced) {
      setSettled(true);
      return undefined;
    }
    if (!seen || settled) return undefined;
    const t = setTimeout(() => setSettled(true), 350 + value.length * 110 + 1700);
    return () => clearTimeout(t);
  }, [reduced, seen, settled, value]);
  const text = { fontFamily: font, fontSize: size, lineHeight: Math.round(size * 1.25) };
  if (settled) {
    return (
      <ILText accessibilityLabel={value} role="label" color={color} maxFontSizeMultiplier={1} style={[af, text]}>
        {value}
      </ILText>
    );
  }
  return (
    <View accessible accessibilityLabel={value} style={{ flexDirection: 'row' }}>
      {value.split('').map((c, i) =>
        /\d/.test(c) ? (
          <RollingDigit key={i} digit={Number(c)} i={i} size={size} color={color} font={font} />
        ) : (
          <ILText key={i} role="label" color={color} maxFontSizeMultiplier={1} style={[af, text]}>
            {c}
          </ILText>
        )
      )}
    </View>
  );
}

function Face({ source, i, size }) {
  const reduced = useReducedMotion();
  const seen = useScreenSeen();
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced && seen) p.value = withDelay(800 + i * 150, withSpring(1, { damping: 11, stiffness: 150 }));
  }, [reduced, seen, i, p]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.value * 2),
    transform: [
      { translateX: (1 - p.value) * -60 },
      { rotateZ: `${(1 - p.value) * -90}deg` },
      { scale: p.value },
    ],
  }));
  return (
    <Reanimated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
          marginLeft: i ? -size * 0.28 : 0,
          borderWidth: 3,
          borderColor: G.page,
          backgroundColor: G.page,
        },
        style,
      ]}
    >
      <Image source={source} style={{ width: size - 6, height: size - 6, borderRadius: size / 2 }} />
    </Reanimated.View>
  );
}

/** Faces that roll in one by one. */
export function RollingFaces({ faces, size = 50 }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {faces.map((f, i) => (
        <Face key={i} source={f} i={i} size={size} />
      ))}
    </View>
  );
}

/** Cards dealt onto the page as the section scrolls up. `base`: where the grid starts in its block. */
export function Dealt({ i = 0, base = 60, style, children }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const y = useSharedValue(0);
  const side = i % 2 ? 1 : -1;
  const late = (i % 2) * 40;
  const move = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    const p = interpolate(entered.value - base - y.value, [10 + late, 210 + late], [0, 1], Extrapolation.CLAMP);
    const left = (1 - p) * (1 - p);
    return {
      opacity: Math.min(1, p * 2.5),
      transform: [
        { translateX: left * side * 90 },
        { translateY: left * 70 },
        { rotateZ: `${left * side * 16}deg` },
      ],
    };
  });
  return (
    <Reanimated.View
      onLayout={(e) => {
        y.value = e.nativeEvent.layout.y;
      }}
      style={[style, move]}
    >
      {children}
    </Reanimated.View>
  );
}

/** A photo that drifts inside its frame while the page scrolls past it. */
export function DriftImage({ source, height }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const extra = Math.round(height * 0.3);
  const move = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          reduced || !entered
            ? -extra / 2
            : interpolate(entered.value, [0, 1000], [-extra, 0], Extrapolation.CLAMP),
      },
    ],
  }));
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height, overflow: 'hidden' }}>
      <Reanimated.View style={[{ height: height + extra }, move]}>
        <Image source={source} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      </Reanimated.View>
    </View>
  );
}

function PathStep({ step, i, last, base, rowH }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const at = base + i * rowH;
  const disc = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    const p = interpolate(entered.value - at, [90, 190], [0, 1], Extrapolation.CLAMP);
    return {
      transform: [{ scale: interpolate(p, [0, 0.7, 1], [0, 1.3, 1]) }, { rotateZ: `${(1 - p) * -120}deg` }],
    };
  });
  const words = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    const p = interpolate(entered.value - at, [110, 230], [0, 1], Extrapolation.CLAMP);
    return { opacity: p, transform: [{ translateX: (1 - p) * 46 }] };
  });
  const line = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    return {
      transform: [{ scaleY: interpolate(entered.value - at, [170, 270], [0, 1], Extrapolation.CLAMP) }],
    };
  });
  return (
    <View style={{ flexDirection: 'row', height: last ? 48 : rowH }}>
      <View style={{ width: 40, alignItems: 'center' }}>
        {last ? null : (
          <Reanimated.View
            style={[
              {
                position: 'absolute',
                top: 40,
                width: 2,
                height: rowH - 40,
                backgroundColor: step.on ? G.cta : 'rgba(255,255,255,0.3)',
                transformOrigin: 'top',
              },
              line,
            ]}
          />
        )}
        <Reanimated.View
          style={[
            {
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: step.on ? G.cta : G.dark,
              borderWidth: 2,
              borderColor: step.on ? G.cta : G.pink,
              alignItems: 'center',
              justifyContent: 'center',
            },
            disc,
          ]}
        >
          {step.on ? (
            <MaterialIcons name="check" size={20} color="#FFFFFF" />
          ) : (
            <ILText role="label" color={G.pink} style={[af, { fontSize: 16 }]}>
              {step.n}
            </ILText>
          )}
        </Reanimated.View>
      </View>
      <Reanimated.View style={[{ flex: 1, marginLeft: 14, paddingTop: 1 }, words]}>
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 20 }}>
          {step.t}
        </ILText>
        <ILText role="bodySm" color="rgba(255,255,255,0.72)" style={{ fontSize: 14, lineHeight: 18 }}>
          {step.d}
        </ILText>
      </Reanimated.View>
    </View>
  );
}

/** The four days as a path that draws itself downwards as she scrolls. */
export function DayPath({ days, base = 210 }) {
  return (
    <View style={{ marginTop: 18 }}>
      {days.map((d, i) => (
        <PathStep key={d.n} step={d} i={i} last={i === days.length - 1} base={base} rowH={66} />
      ))}
    </View>
  );
}

/** A thought on the front, what to do with it on the back. One tap turns it over. */
export function FlipCard({ kicker, front, back, height = 210 }) {
  const reduced = useReducedMotion();
  const entered = useBlockEntered();
  const turn = useSharedValue(0);
  const [open, setOpen] = useState(false);
  const flip = () => {
    const next = !open;
    setOpen(next);
    turn.value = reduced ? Number(next) : withSpring(Number(next), { damping: 15, stiffness: 90 });
  };
  const face = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 24,
    padding: 22,
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
  };
  const a = useAnimatedStyle(() => {
    // It sways a little as it scrolls in, so it looks like something she can turn.
    const sway =
      reduced || !entered
        ? 0
        : interpolate(entered.value, [60, 200, 330, 440], [0, 24, -12, 0], Extrapolation.CLAMP);
    return {
      opacity: turn.value < 0.5 ? 1 : 0,
      transform: [{ perspective: 900 }, { rotateY: `${turn.value * 180 + sway}deg` }],
    };
  });
  const b = useAnimatedStyle(() => ({
    opacity: turn.value < 0.5 ? 0 : 1,
    transform: [{ perspective: 900 }, { rotateY: `${turn.value * 180 - 180}deg` }],
  }));
  return (
    <Pressable
      onPress={flip}
      accessibilityRole="button"
      accessibilityLabel={open ? back : `${kicker}. ${front} Turn over`}
      style={{ marginTop: 12, height }}
    >
      <Reanimated.View style={[face, { backgroundColor: G.dark }, a]}>
        <BrandBackdrop look="dark" radius={24} />
        <ILText role="label" color={G.pink} style={{ fontSize: 14 }}>
          {kicker}
        </ILText>
        <ILText
          role="title"
          color="#FFFFFF"
          style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 34 }}
        >
          {front}
        </ILText>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialIcons name="flip" size={18} color="#FFFFFF" />
          <ILText role="label" color="#FFFFFF" style={{ marginLeft: 8, fontSize: 14 }}>
            Tap to turn over
          </ILText>
        </View>
      </Reanimated.View>
      <Reanimated.View style={[face, { backgroundColor: G.cta, justifyContent: 'center' }, b]}>
        <ILText role="body" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 26 }}>
          {back}
        </ILText>
      </Reanimated.View>
    </Pressable>
  );
}
