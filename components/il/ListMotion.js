import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Circle } from 'react-native-svg';
import Reanimated, {
  Easing,
  FadeInDown,
  ZoomIn,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { G } from '../../constants/guestTheme';

/** Rows and groups come in from slightly below, one after another, as a screen opens. */
export function useCascade() {
  const reduce = useReducedMotion();
  return (i) => (reduce ? undefined : FadeInDown.delay(60 + i * 45).duration(320).springify().damping(18));
}

export function usePop() {
  const reduce = useReducedMotion();
  return (i) => (reduce ? undefined : ZoomIn.delay(250 + i * 70).springify().damping(12));
}

/**
 * A round tick that springs in when done, with a ring of red ink spreading out of it.
 * Tap feedback is part of the row; this only shows the change.
 */
export function AnimatedTick({ on, size = 26 }) {
  const reduce = useReducedMotion();
  const fill = useSharedValue(on ? 1 : 0);
  const ring = useSharedValue(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      fill.value = on ? 1 : 0;
      return;
    }
    if (reduce) {
      fill.value = on ? 1 : 0;
      return;
    }
    fill.value = withSpring(on ? 1 : 0, { damping: 9, stiffness: 260 });
    if (on) {
      ring.value = 0;
      ring.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.quad) });
    }
  }, [on, reduce]);
  const dot = useAnimatedStyle(() => ({ opacity: Math.min(1, fill.value * 1.4), transform: [{ scale: 0.4 + 0.6 * fill.value }] }));
  const ink = useAnimatedStyle(() => ({
    opacity: ring.value > 0 && ring.value < 1 ? 0.6 * (1 - ring.value) : 0,
    transform: [{ scale: 1 + 1.1 * ring.value }],
  }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: G.dash }} />
      <Reanimated.View
        pointerEvents="none"
        style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: G.cta }, ink]}
      />
      <Reanimated.View
        style={[
          { width: size, height: size, borderRadius: size / 2, backgroundColor: G.cta, alignItems: 'center', justifyContent: 'center' },
          dot,
        ]}
      >
        <MaterialIcons name="check" size={size * 0.62} color="#FFFFFF" />
      </Reanimated.View>
    </View>
  );
}

const BURST_N = 14;
const BURST_COLORS = [G.cta, '#F59E0B', G.dark, '#F8A5A8', '#3D8F9A'];

/** A one-off burst of small pieces, for "all five done today". Plays each time `play` turns true. */
export function Burst({ play, width = 320 }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!play || reduce) return;
    t.value = 0;
    t.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) });
  }, [play, reduce]);
  if (reduce) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 0, alignItems: 'center' }}>
      {Array.from({ length: BURST_N }).map((_, i) => (
        <BurstPiece key={i} i={i} t={t} spread={width / 2} />
      ))}
    </View>
  );
}

function BurstPiece({ i, t, spread }) {
  const ang = (-Math.PI * (i + 0.5)) / BURST_N;
  const dist = spread * (0.55 + ((i * 37) % 10) / 22);
  const style = useAnimatedStyle(() => {
    const v = t.value;
    return {
      opacity: v > 0 && v < 1 ? 1 - v * v : 0,
      transform: [
        { translateX: Math.cos(ang) * dist * v },
        { translateY: Math.sin(ang) * dist * 0.55 * v + 120 * v * v },
        { rotate: `${v * 540 * (i % 2 ? 1 : -1)}deg` },
      ],
    };
  });
  const w = i % 3 === 0 ? 10 : 7;
  return (
    <Reanimated.View
      style={[
        { position: 'absolute', width: w, height: i % 2 ? w : w * 1.6, borderRadius: i % 3 === 0 ? w / 2 : 2, backgroundColor: BURST_COLORS[i % BURST_COLORS.length] },
        style,
      ]}
    />
  );
}

/** A flame that flickers while the streak is alive (paused off-screen and with reduced motion). */
export function Flicker({ on, children }) {
  const reduce = useReducedMotion();
  const focused = useIsFocused();
  const v = useSharedValue(0);
  useEffect(() => {
    if (!on || reduce || !focused) {
      cancelAnimation(v);
      v.value = 0;
      return undefined;
    }
    v.value = withRepeat(withSequence(withTiming(1, { duration: 380 }), withTiming(0.3, { duration: 260 }), withTiming(0.8, { duration: 300 }), withTiming(0, { duration: 420 })), -1);
    return () => cancelAnimation(v);
  }, [on, reduce, focused]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scaleY: 1 + 0.12 * v.value }, { rotate: `${-4 + 8 * v.value}deg` }, { translateY: -2 * v.value }],
  }));
  return <Reanimated.View style={style}>{children}</Reanimated.View>;
}

/** A thin bar that fills to `percent` as it appears. */
export function FillBar({ percent, width = 90, color = G.cta, delay = 350 }) {
  const reduce = useReducedMotion();
  const v = useSharedValue(reduce ? percent : 0);
  useEffect(() => {
    v.value = reduce ? percent : withDelay(delay, withTiming(percent, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [percent, reduce]);
  const style = useAnimatedStyle(() => ({ width: (width * Math.max(0, Math.min(100, v.value))) / 100 }));
  return (
    <View style={{ width, height: 6, borderRadius: 3, backgroundColor: G.mutedFill, overflow: 'hidden' }}>
      <Reanimated.View style={[{ height: 6, borderRadius: 3, backgroundColor: color }, style]} />
    </View>
  );
}

const ArcCircle = Reanimated.createAnimatedComponent(Circle);

/** A ring around her photo that draws how complete her profile is. */
export function CompletionRing({ percent, size, stroke = 3.5, color = G.cta, children }) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = useSharedValue(reduce ? percent / 100 : 0);
  useEffect(() => {
    const to = Math.max(0, Math.min(1, percent / 100));
    v.value = reduce ? to : withDelay(300, withTiming(to, { duration: 1000, easing: Easing.out(Easing.cubic) }));
  }, [percent, reduce]);
  const arc = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - v.value) }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={G.mutedFill} strokeWidth={stroke} fill="none" />
        <ArcCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={percent >= 100 ? '#1B7A4A' : color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          animatedProps={arc}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

/** Gently grows and fades a ring around today's day, so she sees where she is this week. */
export function TodayPulse({ size }) {
  const reduce = useReducedMotion();
  const focused = useIsFocused();
  const v = useSharedValue(0);
  useEffect(() => {
    if (reduce || !focused) {
      cancelAnimation(v);
      return undefined;
    }
    v.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1);
    return () => cancelAnimation(v);
  }, [reduce, focused]);
  const style = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - v.value), transform: [{ scale: 1 + 0.45 * v.value }] }));
  return (
    <Reanimated.View
      pointerEvents="none"
      style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: G.dark }, style]}
    />
  );
}

