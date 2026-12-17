import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import Reanimated, {
  Easing,
  FadeIn,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { BRAVE_CARDS, STRONGER_WORDS, momentSet } from '../../constants/lepMoments';

/* "Take a moment" cards she does right here on Home: breathe, say it stronger, pick a brave card. */

const RED = '#D3151C';
const CREAM = '#FFFDF7';

const shell = { marginTop: 14, borderRadius: 24, overflow: 'hidden', padding: 20 };

function Title({ children, color = '#FFFFFF' }) {
  return (
    <ILText role="title" color={color} maxFontSizeMultiplier={1.2} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 25, lineHeight: 33 }}>
      {children}
    </ILText>
  );
}

function Button({ label, icon, onPress, bg = RED, color = '#FFFFFF', style }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[{ minHeight: 52, borderRadius: 26, paddingHorizontal: 20, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <ILText role="label" color={color} maxFontSizeMultiplier={1.2} style={{ fontSize: 16, lineHeight: 22 }}>
        {label}
      </ILText>
      {icon ? <MaterialIcons name={icon} size={20} color={color} style={{ marginLeft: 8 }} /> : null}
    </Pressable>
  );
}

// ---------------------------------------------------------------- One-minute breath

const IN_S = 4;
const OUT_S = 6;
const BREATHS = 6; // 6 × 10 seconds: one minute
const TOTAL_S = (IN_S + OUT_S) * BREATHS;
const RING = 190;

/** The circle grows as she breathes in and settles as she breathes out, for one minute. */
export function BreatheMomentCard() {
  const [state, setState] = useState('ready'); // ready | on | done
  const [sec, setSec] = useState(0);
  const reduced = useReducedMotion();
  const air = useSharedValue(0);

  useEffect(() => {
    if (state !== 'on') return undefined;
    const began = Date.now();
    if (!reduced) {
      const ease = Easing.inOut(Easing.sin);
      air.value = withRepeat(
        withSequence(withTiming(1, { duration: IN_S * 1000, easing: ease }), withTiming(0, { duration: OUT_S * 1000, easing: ease })),
        BREATHS
      );
    }
    const tick = setInterval(() => {
      const s = Math.floor((Date.now() - began) / 1000);
      if (s >= TOTAL_S) setState('done');
      else setSec(s);
    }, 250);
    return () => {
      clearInterval(tick);
      cancelAnimation(air);
      air.value = withTiming(0, { duration: 300 });
    };
  }, [state, reduced, air]);

  const outer = useAnimatedStyle(() => ({ opacity: interpolate(air.value, [0, 1], [0.1, 0.24]), transform: [{ scale: 0.62 + air.value * 0.38 }] }));
  const middle = useAnimatedStyle(() => ({ opacity: interpolate(air.value, [0, 1], [0.2, 0.36]), transform: [{ scale: 0.58 + air.value * 0.26 }] }));
  const core = useAnimatedStyle(() => ({ transform: [{ scale: 0.54 + air.value * 0.14 }] }));

  const breathingIn = sec % (IN_S + OUT_S) < IN_S;
  const on = state === 'on';
  const start = () => {
    setSec(0);
    setState('on');
  };
  const ring = { position: 'absolute', width: RING, height: RING, borderRadius: RING / 2, backgroundColor: G.pink };

  return (
    <View style={[shell, { backgroundColor: G.teal }]}>
      <Title>{state === 'done' ? 'That minute was yours' : 'One minute, just for you'}</Title>
      <ILText role="body" color="#DCE6EA" style={{ marginTop: 4, fontSize: 15, lineHeight: 22 }}>
        {state === 'done' ? 'What is the one thing that matters most today?' : 'Six slow breaths before the next thing on your list.'}
      </ILText>

      <View style={{ height: RING + 12, alignItems: 'center', justifyContent: 'center', marginTop: 10 }}>
        <Reanimated.View style={[ring, outer]} />
        <Reanimated.View style={[ring, middle]} />
        <Reanimated.View style={[ring, core]} />
        <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ width: 92, alignItems: 'center' }}>
          {on ? (
            <ILText role="title" color={G.ink} maxFontSizeMultiplier={1} style={{ textAlign: 'center', fontFamily: IL_FONTS.displayBold, fontSize: 20, lineHeight: 26 }}>
              {breathingIn ? 'Breathe in' : 'Breathe out'}
            </ILText>
          ) : (
            <MaterialIcons name={state === 'done' ? 'favorite' : 'self-improvement'} size={44} color={state === 'done' ? RED : G.ink} />
          )}
        </View>
      </View>

      {on ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, minHeight: 52 }}>
          <ILText role="label" color="#DCE6EA" style={{ flex: 1, fontSize: 15, lineHeight: 21 }}>
            {`Breath ${Math.floor(sec / (IN_S + OUT_S)) + 1} of ${BREATHS}`}
          </ILText>
          <Button label="Stop" onPress={() => setState('ready')} bg="rgba(255,255,255,0.16)" />
        </View>
      ) : (
        <Button label={state === 'done' ? 'Once more' : 'Start'} onPress={start} style={{ marginTop: 10 }} />
      )}
    </View>
  );
}

// ---------------------------------------------------------------- Say it stronger

const TURN = { duration: 420, easing: Easing.bezier(0.3, 0, 0.1, 1) };

/** Two sides of one card. The sides swap at the edge-on point, which looks the same on every phone. */
function TurnCard({ turned, front, back, height, reduced }) {
  const t = useSharedValue(turned ? 1 : 0);
  useEffect(() => {
    t.value = reduced ? (turned ? 1 : 0) : withTiming(turned ? 1 : 0, TURN);
  }, [t, turned, reduced]);
  const a = useAnimatedStyle(() => ({ opacity: t.value < 0.5 ? 1 : 0, transform: [{ perspective: 900 }, { rotateY: `${t.value * 180}deg` }] }));
  const b = useAnimatedStyle(() => ({ opacity: t.value < 0.5 ? 0 : 1, transform: [{ perspective: 900 }, { rotateY: `${t.value * 180 - 180}deg` }] }));
  const side = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 };
  return (
    <View style={{ height }}>
      <Reanimated.View accessibilityElementsHidden={turned} importantForAccessibility={turned ? 'no-hide-descendants' : 'auto'} style={[side, a]}>
        {front}
      </Reanimated.View>
      <Reanimated.View accessibilityElementsHidden={!turned} importantForAccessibility={turned ? 'auto' : 'no-hide-descendants'} style={[side, b]}>
        {back}
      </Reanimated.View>
    </View>
  );
}

/** What we often say; she thinks of a better way, then turns the card. Three each time. */
export function StrongerMomentCard({ round }) {
  const list = momentSet(STRONGER_WORDS, round);
  const [at, setAt] = useState(0);
  const [turned, setTurned] = useState(false);
  const reduced = useReducedMotion();
  const p = list[at];
  const last = at === list.length - 1;
  const next = () => {
    setTurned(false);
    setAt(last ? 0 : at + 1);
  };
  const face = { flex: 1, borderRadius: 20, padding: 18, justifyContent: 'center' };

  return (
    <View style={[shell, { backgroundColor: G.pink }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Title color={G.ink}>Say it stronger</Title>
        </View>
        <ILText role="label" color={G.ink} accessibilityLabel={`Line ${at + 1} of ${list.length}`} style={{ marginLeft: 12, marginTop: 7, fontSize: 14, lineHeight: 19 }}>
          {at + 1}/{list.length}
        </ILText>
      </View>
      <ILText role="body" color={G.ink} style={{ marginTop: 4, marginBottom: 14, fontSize: 15, lineHeight: 22 }}>
        {turned ? 'Say this one aloud, once.' : 'How would you say it with power?'}
      </ILText>

      <Pressable
        key={at}
        onPress={() => setTurned((v) => !v)}
        pressFeedback={false}
        accessibilityRole="button"
        accessibilityLabel={turned ? `Stronger: ${p.strong} ${p.why}` : `We often say: ${p.weak}`}
        accessibilityHint="Turns the card"
      >
        <TurnCard
          turned={turned}
          reduced={reduced}
          height={226}
          front={
            <View style={[face, { backgroundColor: CREAM }]}>
              <ILText role="label" color={G.meta} maxFontSizeMultiplier={1.1} style={{ fontSize: 14, lineHeight: 19 }}>
                We often say
              </ILText>
              <ILText role="title" color={G.ink} maxFontSizeMultiplier={1.1} style={{ marginTop: 8, fontFamily: IL_FONTS.displayItalic, fontSize: 25, lineHeight: 34 }}>
                {`“${p.weak}”`}
              </ILText>
            </View>
          }
          back={
            <View style={[face, { backgroundColor: RED }]}>
              <ILText role="title" color="#FFFFFF" maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 24, lineHeight: 32 }}>
                {`“${p.strong}”`}
              </ILText>
              <ILText role="body" color="#FFFFFF" maxFontSizeMultiplier={1.1} style={{ marginTop: 10, fontSize: 15, lineHeight: 22 }}>
                {p.why}
              </ILText>
            </View>
          }
        />
      </Pressable>

      <Button
        label={turned ? (last ? 'Start again' : 'Next line') : 'Show me'}
        icon={turned ? (last ? 'replay' : 'arrow-forward') : null}
        onPress={turned ? next : () => setTurned(true)}
        bg={G.ink}
        style={{ marginTop: 14 }}
      />
    </View>
  );
}

// ---------------------------------------------------------------- Pick a brave card

const BRAVE_KEY = 'il.lep.braveCard.v1';
const BACKS = [
  { bg: G.teal, icon: 'bolt', tilt: '-4deg' },
  { bg: RED, icon: 'local-fire-department', tilt: '0deg' },
  { bg: G.tealMid, icon: 'star', tilt: '4deg' },
];

/** Three cards face down. She turns one over and it is hers for the day. Kept on the phone only. */
export function BraveMomentCard({ round, todayIso }) {
  const cards = momentSet(BRAVE_CARDS, round);
  const [mine, setMine] = useState(null); // { date, id, did }
  const reduced = useReducedMotion();

  useEffect(() => {
    let off = false;
    AsyncStorage.getItem(BRAVE_KEY)
      .then((v) => {
        const saved = JSON.parse(v || 'null');
        // A card she has just turned over stays, even if the saved one arrives late.
        if (!off && saved?.date === todayIso) setMine((now) => now || saved);
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [todayIso]);

  const keep = (value) => {
    setMine(value);
    AsyncStorage.setItem(BRAVE_KEY, JSON.stringify(value)).catch(() => {});
  };
  const card = mine ? cards.find((c) => c.id === mine.id) : null;

  return (
    <View style={[shell, { backgroundColor: CREAM, borderWidth: 1, borderColor: G.line }]}>
      <Title color={G.ink}>{card ? (mine.did ? 'You did it' : 'Your brave move today') : 'Pick a brave card'}</Title>
      <ILText role="body" color={G.body} style={{ marginTop: 4, fontSize: 15, lineHeight: 22 }}>
        {card ? (mine.did ? 'That took courage. Notice how it feels.' : 'One small step. Do it before the day ends.') : 'Three small dares, face down. Turn one over.'}
      </ILText>

      {card ? (
        <Reanimated.View entering={reduced ? undefined : FadeIn.duration(320)} style={{ marginTop: 16 }}>
          <View style={{ borderRadius: 20, padding: 20, backgroundColor: mine.did ? G.teal : RED }}>
            <MaterialIcons name={mine.did ? 'check-circle' : 'bolt'} size={30} color="#FFFFFF" />
            <ILText role="title" color="#FFFFFF" maxFontSizeMultiplier={1.2} style={{ marginTop: 10, fontFamily: IL_FONTS.displayBold, fontSize: 24, lineHeight: 33 }}>
              {card.do}
            </ILText>
            <ILText role="body" color="#FFFFFF" style={{ marginTop: 10, fontSize: 15, lineHeight: 22 }}>
              {card.why}
            </ILText>
          </View>
          {mine.did ? null : <Button label="I did it" icon="check" onPress={() => keep({ ...mine, did: true })} bg={G.ink} style={{ marginTop: 14 }} />}
        </Reanimated.View>
      ) : (
        <View style={{ flexDirection: 'row', marginTop: 20, marginBottom: 6, marginHorizontal: -4 }}>
          {cards.map((c, i) => (
            <View key={c.id} style={{ flex: 1, marginHorizontal: 5, transform: [{ rotate: BACKS[i].tilt }] }}>
              <Pressable
                onPress={() => keep({ date: todayIso, id: c.id, did: false })}
                accessibilityRole="button"
                accessibilityLabel={`Turn over card ${i + 1} of 3`}
                style={{ height: 136, borderRadius: 18, backgroundColor: BACKS[i].bg, padding: 7 }}
              >
                <View style={{ flex: 1, borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center' }}>
                  <MaterialIcons name={BACKS[i].icon} size={40} color="#FFFFFF" />
                </View>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
