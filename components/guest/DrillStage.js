import React, { useCallback, useEffect, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Reanimated, {
  Easing,
  Extrapolation,
  FadeIn,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { useBlockEntered } from '../il/RevealScroll';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

const CREAM = '#FFFDF7';
const HOLD = 3800;

/** One part of a drawing: it comes in between `from` and `to` (0 to 1) as the drill is played. */
function Part({ t, from, to = from + 0.18, kind = 'rise', style, children }) {
  const st = useAnimatedStyle(() => {
    const p = interpolate(t.value, [from, to], [0, 1], Extrapolation.CLAMP);
    if (kind === 'write') return { transform: [{ scaleX: p }] };
    if (kind === 'pop') return { opacity: p > 0 ? 1 : 0, transform: [{ scale: interpolate(p, [0, 0.7, 1], [0.4, 1.12, 1]) }] };
    return { opacity: p, transform: [{ translateY: (1 - p) * 14 }] };
  });
  return <Reanimated.View style={[style, kind === 'write' ? { transformOrigin: 'left center' } : null, st]}>{children}</Reanimated.View>;
}

function Line({ t, from, w, color = '#D9D3C2', top = 8, h = 8 }) {
  return <Part t={t} from={from} kind="write" style={{ width: w, height: h, borderRadius: h / 2, marginTop: top, backgroundColor: color }} />;
}

function Profile({ t }) {
  return (
    <View style={{ width: 206, borderRadius: 16, backgroundColor: CREAM, overflow: 'hidden', paddingBottom: 14 }}>
      <View style={{ height: 34, backgroundColor: G.pink }} />
      <Part t={t} from={0.05} kind="pop" style={{ position: 'absolute', left: 14, top: 12, width: 46, height: 46, borderRadius: 23, borderWidth: 3, borderColor: CREAM, backgroundColor: G.tealMid, alignItems: 'center', justifyContent: 'center' }}>
        <MaterialIcons name="person" size={28} color="#FFFFFF" />
      </Part>
      <View style={{ paddingHorizontal: 14, paddingTop: 26 }}>
        <Line t={t} from={0.2} w={112} color={G.teal} h={9} />
        <Line t={t} from={0.35} w={168} />
        <Line t={t} from={0.5} w={140} />
      </View>
      <Part t={t} from={0.7} kind="pop" style={{ position: 'absolute', right: 14, top: 46, width: 28, height: 28, borderRadius: 14, backgroundColor: G.cta, alignItems: 'center', justifyContent: 'center' }}>
        <MaterialIcons name="check" size={18} color="#FFFFFF" />
      </Part>
    </View>
  );
}

function Statement({ t }) {
  return (
    <View style={{ width: 214, borderRadius: 16, backgroundColor: CREAM, padding: 16 }}>
      <ILText role="title" color={G.ink} maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 30 }}>
        I am
      </ILText>
      <Line t={t} from={0.1} w={178} color={G.cta} h={10} />
      <Line t={t} from={0.32} w={150} color={G.cta} h={10} top={10} />
      <Part t={t} from={0.65} kind="pop" style={{ position: 'absolute', right: 12, top: 10 }}>
        <MaterialIcons name="bolt" size={30} color={G.cta} />
      </Part>
    </View>
  );
}

const ERRC = [
  ['Eliminate', G.cta, '#FFFFFF'],
  ['Reduce', G.pink, G.ink],
  ['Raise', CREAM, G.ink],
  ['Create', G.tealMid, '#FFFFFF'],
];

function Grid({ t }) {
  return (
    <View style={{ width: 220, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
      {ERRC.map(([word, bg, ink], i) => (
        <Part key={word} t={t} from={0.05 + i * 0.18} kind="pop" style={{ width: 106, height: 52, marginTop: i > 1 ? 8 : 0, borderRadius: 12, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
          <ILText role="label" color={ink} maxFontSizeMultiplier={1} style={{ fontSize: 16, lineHeight: 22 }}>
            {word}
          </ILText>
        </Part>
      ))}
    </View>
  );
}

function Talk({ t }) {
  const bubble = (from, right, w, bg, line) => (
    <Part t={t} from={from} style={{ alignSelf: right ? 'flex-end' : 'flex-start', width: w, borderRadius: 16, [right ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 4, backgroundColor: bg, paddingHorizontal: 14, paddingTop: 4, paddingBottom: 12, marginTop: 8 }}>
      <Line t={t} from={from + 0.08} w={w - 28} color={line} h={7} />
    </Part>
  );
  return (
    <View style={{ width: 230 }}>
      {bubble(0.02, false, 150, CREAM, '#D9D3C2')}
      {bubble(0.28, true, 168, G.cta, 'rgba(255,255,255,0.75)')}
      {bubble(0.56, false, 120, CREAM, '#D9D3C2')}
    </View>
  );
}

function Book({ t }) {
  const leaf = useAnimatedStyle(() => ({
    transform: [{ scaleX: interpolate(t.value, [0.25, 0.75], [1, -1], Extrapolation.CLAMP) }],
  }));
  const rows = (side) => (
    <View style={{ padding: 14 }}>
      {[70, 62, 70, 48].map((w, i) => (
        <View key={i} style={{ width: w, height: 7, borderRadius: 4, marginTop: i ? 10 : 4, backgroundColor: i === 1 && side ? G.cta : '#D9D3C2' }} />
      ))}
    </View>
  );
  const page = { width: 100, height: 112, backgroundColor: CREAM };
  return (
    <View style={{ flexDirection: 'row' }}>
      <View style={[page, { borderTopLeftRadius: 12, borderBottomLeftRadius: 12 }]}>{rows(false)}</View>
      <View style={[page, { marginLeft: 2, borderTopRightRadius: 12, borderBottomRightRadius: 12 }]}>{rows(true)}</View>
      <Reanimated.View style={[page, { position: 'absolute', left: 102, top: 0, backgroundColor: G.pink, borderTopRightRadius: 12, borderBottomRightRadius: 12, transformOrigin: 'left center' }, leaf]} />
    </View>
  );
}

const BARS = [22, 44, 30, 62, 40, 70, 34, 54, 26];

function Bar({ wave, i, h }) {
  const st = useAnimatedStyle(() => ({ transform: [{ scaleY: 0.45 + 0.55 * Math.abs(Math.sin(wave.value * Math.PI + i * 0.8)) }] }));
  return <Reanimated.View style={[{ width: 8, height: h, borderRadius: 4, marginLeft: 7, backgroundColor: i % 3 ? CREAM : G.pink }, st]} />;
}

function Speech({ wave }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: G.cta, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
        <MaterialIcons name="mic" size={32} color="#FFFFFF" />
      </View>
      {BARS.map((h, i) => (
        <Bar key={i} wave={wave} i={i} h={h} />
      ))}
    </View>
  );
}

const DRILLS = [
  { name: 'LinkedIn', line: 'The profile people look up before they meet you.', Scene: Profile },
  { name: 'SuperPower statement', line: 'What you are strongest at, in your own words.', Scene: Statement },
  { name: 'ERRC grid', line: 'What to eliminate, reduce, raise and create.', Scene: Grid },
  { name: 'Role plays', line: 'Act out the conversation before the real one.', Scene: Talk },
  { name: 'Read like a leader', line: 'Make reading part of how you lead.', Scene: Book },
  { name: 'AI speech', line: 'Practice your speech out loud.', Scene: Speech },
];

/**
 * 100BM's practice drills, played one after another on a small stage. A tap on a name plays that
 * drill and stops the tour. It only runs while it is on screen; with reduced motion it stands still.
 */
export default function DrillStage({ style }) {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const entered = useBlockEntered();
  const { height } = useWindowDimensions();
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState(false);
  const [onScreen, setOnScreen] = useState(!entered);
  const t = useSharedValue(reduced ? 1 : 0);
  const wave = useSharedValue(0.3);
  const playing = onScreen && focused && !reduced;

  useAnimatedReaction(
    () => (entered ? entered.value > 180 && entered.value < height + 380 : true),
    (now, before) => {
      if (now !== before) runOnJS(setOnScreen)(now);
    }
  );

  // The stage is emptied first, so the next drawing never flashes up finished.
  const show = useCallback(
    (next) => {
      if (!reduced) t.value = 0;
      setAt(next);
    },
    [reduced, t]
  );

  useEffect(() => {
    if (reduced) {
      t.value = 1;
      return undefined;
    }
    if (!playing) return undefined;
    t.value = withSequence(withTiming(0, { duration: 0 }), withDelay(150, withTiming(1, { duration: 1700, easing: Easing.linear })));
    if (picked) return undefined;
    const id = setTimeout(() => show((at + 1) % DRILLS.length), HOLD);
    return () => clearTimeout(id);
  }, [at, picked, playing, reduced, show, t]);

  const speaking = playing && DRILLS[at].Scene === Speech;
  useEffect(() => {
    if (!speaking) return undefined;
    wave.value = 0;
    wave.value = withRepeat(withTiming(2, { duration: 1800, easing: Easing.linear }), -1);
    return () => cancelAnimation(wave);
  }, [speaking, wave]);

  const { name, line, Scene } = DRILLS[at];
  return (
    <View style={style}>
      <View style={{ borderRadius: 24, backgroundColor: G.teal, overflow: 'hidden', paddingHorizontal: 20, paddingBottom: 20 }}>
        <View
          key={name}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ height: 176, alignItems: 'center', justifyContent: 'center' }}
        >
          <Scene t={t} wave={wave} />
        </View>
        <Reanimated.View key={`${name}-text`} entering={reduced ? undefined : FadeIn.duration(260)} style={{ minHeight: 76 }}>
          <ILText role="title" color="#FFFFFF" maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 30 }}>
            {name}
          </ILText>
          <ILText role="bodySm" color="#FFFFFF" maxFontSizeMultiplier={1.2} style={{ marginTop: 2, fontSize: 16, lineHeight: 22 }}>
            {line}
          </ILText>
        </Reanimated.View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
        {DRILLS.map((d, i) => {
          const on = i === at;
          return (
            <Pressable
              key={d.name}
              onPress={() => {
                setPicked(true);
                if (i !== at) show(i);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${d.name}. ${d.line}`}
              style={{ minHeight: 44, justifyContent: 'center', marginRight: 8, marginBottom: 8, borderRadius: 22, borderWidth: 1, borderColor: on ? G.cta : G.dash, backgroundColor: on ? G.cta : CREAM, paddingHorizontal: 14 }}
            >
              <ILText role="label" color={on ? '#FFFFFF' : G.ink} style={{ fontSize: 14, lineHeight: 19 }}>
                {d.name}
              </ILText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
