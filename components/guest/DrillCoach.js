import React, { useEffect, useRef, useState } from 'react';
import { Vibration, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Reanimated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

const Ring = Reanimated.createAnimatedComponent(Circle);
const SIZE = 196;
const STROKE = 9;
const R = (SIZE - STROKE) / 2;
const ROUND = 2 * Math.PI * R;
const BREATH = 4; // seconds in, seconds out

const clock = (s) => (s < 60 ? String(s) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);

/** What she reads while the clock runs, by kind of step. */
function cueOf({ mode, rounds, cues, secs }, left) {
  const gone = secs - left;
  if (mode === 'breathe') return Math.floor(gone / BREATH) % 2 ? 'Breathe out' : 'Breathe in';
  if (mode === 'hush') return 'Do not speak';
  if (rounds) return `Round ${Math.min(rounds, Math.floor((gone / secs) * rounds) + 1)} of ${rounds}`;
  if (cues?.length) return cues[Math.min(cues.length - 1, Math.floor((gone / secs) * cues.length))];
  return mode === 'hold' ? 'Hold it' : 'Out loud, now';
}

const BAR = [26, 48, 34, 62, 40, 54, 28];
function VoiceBar({ i, h, live }) {
  const st = useAnimatedStyle(() => ({ transform: [{ scaleY: 0.3 + 0.7 * Math.abs(Math.sin(live.value * Math.PI + i * 0.9)) }] }));
  return <Reanimated.View style={[{ width: 7, height: h, borderRadius: 4, marginHorizontal: 3, backgroundColor: i % 3 ? '#FFFDF7' : G.pink }, st]} />;
}

/**
 * One step, really practised: she starts it, the ring empties while she speaks, stands, breathes
 * or stays silent, and only a finished clock ticks the step (`onDone`, with the seconds she did).
 */
export default function DrillCoach({ step, onDone, onClaim }) {
  const { mode = 'say', secs = 20 } = step;
  const reduced = useReducedMotion();
  const [left, setLeft] = useState(secs);
  const [running, setRunning] = useState(false);
  const drained = useSharedValue(0);
  const live = useSharedValue(0.4);
  const done = useRef(onDone);
  done.current = onDone;
  const last = running && left > 0 && left <= 3;

  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);

  // The ring empties evenly, and stops where it is when she pauses.
  useEffect(() => {
    if (running) drained.value = withTiming(1, { duration: left * 1000, easing: Easing.linear });
    else {
      cancelAnimation(drained);
      drained.value = (secs - left) / secs;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  // What moves inside the ring: her voice, or a circle that breathes with her.
  useEffect(() => {
    if (!running || reduced) {
      cancelAnimation(live);
      live.value = withTiming(0.4, { duration: 200 });
      return undefined;
    }
    if (mode === 'breathe') {
      const gone = (secs - left) % (BREATH * 2);
      const ease = Easing.inOut(Easing.quad);
      // Pick the breath up where the words are.
      live.value = gone
        ? withTiming(0, { duration: (BREATH * 2 - gone) * 1000, easing: ease }, (ok) => {
            if (ok) live.value = withRepeat(withSequence(withTiming(1, { duration: BREATH * 1000 }), withTiming(0, { duration: BREATH * 1000 })), -1);
          })
        : withSequence(
            withTiming(0, { duration: 0 }),
            withRepeat(withSequence(withTiming(1, { duration: BREATH * 1000, easing: ease }), withTiming(0, { duration: BREATH * 1000, easing: ease })), -1)
          );
    } else {
      live.value = 0;
      live.value = withRepeat(withTiming(2, { duration: 1700, easing: Easing.linear }), -1);
    }
    return () => cancelAnimation(live);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, reduced, mode]);

  useEffect(() => {
    if (last) Vibration.vibrate(50);
    if (!running || left > 0) return;
    setRunning(false);
    Vibration.vibrate([0, 350, 140, 350]);
    done.current?.(secs);
  }, [left, running, last, secs]);

  const ring = useAnimatedProps(() => ({ strokeDashoffset: ROUND * drained.value }));
  const breath = useAnimatedStyle(() => ({ transform: [{ scale: mode === 'breathe' ? 0.5 + live.value * 0.5 : 1 }] }));
  const started = left < secs;

  return (
    <View style={{ marginTop: 16, alignItems: 'center' }}>
      <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="rgba(255,255,255,0.16)" strokeWidth={STROKE} fill="none" />
          <Ring cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={G.cta} strokeWidth={STROKE} fill="none" strokeLinecap="round" strokeDasharray={`${ROUND} ${ROUND}`} animatedProps={ring} />
        </Svg>
        {mode === 'breathe' ? (
          <Reanimated.View style={[{ position: 'absolute', width: SIZE - 34, height: SIZE - 34, borderRadius: SIZE / 2, backgroundColor: G.tealMid }, breath]} />
        ) : null}
        {mode === 'say' ? (
          <View style={{ height: 66, flexDirection: 'row', alignItems: 'center' }}>
            {BAR.map((h, i) => (
              <VoiceBar key={i} i={i} h={h} live={live} />
            ))}
          </View>
        ) : mode === 'breathe' ? null : (
          <MaterialIcons name={mode === 'hush' ? 'volume-off' : 'accessibility-new'} size={58} color={G.pink} />
        )}
        <ILText role="title" color="#FFFFFF" maxFontSizeMultiplier={1.05} style={{ marginTop: 4, fontFamily: IL_FONTS.displayBold, fontSize: last ? 42 : 32, lineHeight: 50 }}>
          {clock(left)}
        </ILText>
      </View>
      <ILText role="title" color="#FFFFFF" align="center" accessibilityLiveRegion="polite" style={{ marginTop: 12, minHeight: 30, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 30 }}>
        {running ? cueOf(step, left) : started ? 'Paused' : `${clock(secs)}${secs < 60 ? ' seconds' : ' minute'}${secs < 60 ? '' : secs >= 120 ? 's' : ''}`}
      </ILText>
      <Pressable
        onPress={() => setRunning((v) => !v)}
        accessibilityRole="button"
        style={{ marginTop: 12, minHeight: 54, alignSelf: 'stretch', borderRadius: 27, backgroundColor: running ? 'rgba(255,255,255,0.16)' : '#D3151C', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
      >
        <MaterialIcons name={running ? 'pause' : 'play-arrow'} size={24} color="#FFFFFF" />
        <ILText role="label" color="#FFFFFF" style={{ marginLeft: 6, fontSize: 16, lineHeight: 21 }}>
          {running ? 'Pause' : started ? 'Carry on' : step.start || (mode === 'say' ? 'Start speaking' : 'Start')}
        </ILText>
      </Pressable>
      {running ? (
        <View style={{ height: 44 }} />
      ) : (
        <Pressable onPress={onClaim} accessibilityRole="button" style={{ minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' }}>
          <ILText role="label" color={G.pink} style={{ fontSize: 14, lineHeight: 19 }}>
            I already did this
          </ILText>
        </Pressable>
      )}
    </View>
  );
}
