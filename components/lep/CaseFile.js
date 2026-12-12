import React, { useEffect, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import Reanimated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { firstName } from '../../screens/guest/womenStories';
import { CASE_TRACKS, LEP_CASES } from './lepWomen';

const STEPS = ['The problem', 'Her move', 'The result'];
const ASK = ['What did she do?', 'What happened?'];
const TURN = { duration: 480, easing: Easing.bezier(0.3, 0, 0.1, 1) };

/**
 * LEP women's stories as case files. Three sheets lie on top of each other: her problem, her move,
 * her result. A tap turns the top sheet away, so she can think before she sees the answer.
 */
export default function CaseFile({ style }) {
  const { width: screen, height: tall } = useWindowDimensions();
  const W = Math.min(screen - 40, 480);
  const [track, setTrack] = useState(CASE_TRACKS[0][0]);
  const [at, setAt] = useState(0);
  const [step, setStep] = useState(0);
  const reduced = useReducedMotion();
  const turned = useSharedValue(0);
  const list = LEP_CASES.filter((c) => c.track === track);
  const who = list[at];

  useEffect(() => {
    turned.value = reduced ? step : withTiming(step, TURN);
  }, [step, reduced, turned]);

  const open = (t, i) => {
    setTrack(t);
    setAt(i);
    setStep(0);
  };
  const next = () => {
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    if (at + 1 < list.length) open(track, at + 1);
    else {
      const t = CASE_TRACKS.findIndex(([id]) => id === track);
      open(CASE_TRACKS[(t + 1) % CASE_TRACKS.length][0], 0);
    }
  };
  // On a short phone the card and its button fit between the two bars.
  const H = Math.round(Math.min(W * 1.12, Math.max(310, tall * 0.48)));

  return (
    <View style={style}>
      <View style={{ flexDirection: 'row', width: W, alignSelf: 'center' }}>
        {CASE_TRACKS.map(([id, name]) => {
          const on = id === track;
          return (
            <Pressable
              key={id}
              onPress={() => open(id, 0)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{ flex: 1, minHeight: 44, marginHorizontal: 3, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? G.dark : '#FFFDF7', borderWidth: 1, borderColor: on ? G.dark : G.line }}
            >
              <ILText role="label" color={on ? '#FFFFFF' : G.ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 18 }}>
                {name}
              </ILText>
            </Pressable>
          );
        })}
      </View>

      {/* The three tabs on the edge of the file */}
      <View style={{ flexDirection: 'row', width: W, alignSelf: 'center', marginTop: 16, paddingHorizontal: 14 }}>
        {STEPS.map((name, i) => {
          const on = i === step;
          return (
            <Pressable
              key={name}
              onPress={() => setStep(i)}
              pressFeedback={false}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{ flex: 1, minHeight: 46, marginHorizontal: 2, borderTopLeftRadius: 14, borderTopRightRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? LOOKS[i][0] : '#E7E2D3' }}
            >
              <ILText role="label" color={on ? LOOKS[i][1] : G.ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 18 }}>
                {name}
              </ILText>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={next}
        pressFeedback={false}
        accessibilityRole="button"
        accessibilityLabel={`${STEPS[step]}. ${[who.before, who.move, who.after][step]}. ${who.name}, ${who.role}`}
        accessibilityHint={ASK[step] || 'Next case'}
        style={{ width: W, height: H, alignSelf: 'center' }}
      >
        {[2, 1, 0].map((i) => (
          <Sheet key={i} i={i} turned={turned} on={i === step} W={W} H={H}>
            {i === 0 ? <Problem who={who} W={W} H={H} /> : i === 1 ? <Move who={who} /> : <Result who={who} W={W} H={H} />}
          </Sheet>
        ))}
      </Pressable>

      <Pressable
        onPress={next}
        accessibilityRole="button"
        style={{ width: W, alignSelf: 'center', marginTop: 14, minHeight: 54, borderRadius: 27, backgroundColor: '#D3151C', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
      >
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
          {ASK[step] || 'Next case'}
        </ILText>
        <MaterialIcons name="arrow-forward" size={20} color="#FFFFFF" style={{ marginLeft: 8 }} />
      </Pressable>

      {list.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 12 }}>
          {list.map((w, i) => (
            <Pressable
              key={w.id}
              onPress={() => open(track, i)}
              accessibilityRole="button"
              accessibilityState={{ selected: i === at }}
              accessibilityLabel={`Case of ${w.name}`}
              style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 }}
            >
              <Image source={w.photo} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: i === at ? '#D3151C' : '#D9D3C2' }} />
              <ILText role="label" color={G.ink} style={{ marginLeft: 8, fontSize: 14, lineHeight: 19, opacity: i === at ? 1 : 0.75 }}>
                {firstName(w.name)}
              </ILText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

// [sheet, words]
const LOOKS = [
  [G.teal, '#FFFFFF'],
  [G.pink, G.ink],
  ['#C8161D', '#FFFFFF'],
];

function Sheet({ i, turned, on, W, H, children }) {
  const st = useAnimatedStyle(() => {
    const d = i - turned.value; // below 0: already turned away; above 0: still underneath
    const away = Math.min(1, Math.max(0, -d));
    const under = Math.min(2, Math.max(0, d));
    return {
      opacity: interpolate(away, [0, 0.7, 1], [1, 1, 0]),
      transform: [{ translateX: -away * W * 1.15 }, { translateY: under * 9 }, { rotate: `${-away * 12}deg` }, { scale: 1 - under * 0.035 }],
    };
  });
  return (
    <Reanimated.View
      pointerEvents="none"
      accessibilityElementsHidden={!on}
      importantForAccessibility={on ? 'auto' : 'no-hide-descendants'}
      style={[{ position: 'absolute', top: 0, left: 0, width: W, height: H, borderRadius: 26, overflow: 'hidden', backgroundColor: LOOKS[i][0] }, st]}
    >
      {children}
    </Reanimated.View>
  );
}

function Name({ who, color }) {
  return (
    <ILText role="bodySm" color={color} numberOfLines={2} style={{ marginTop: 10, fontSize: 14, lineHeight: 20 }}>
      {who.name}, {who.role}
    </ILText>
  );
}

/** A face that sits low in its photo is moved up, clear of the words. */
const LIFT = { 145: 0.3 };

function Problem({ who, W, H }) {
  const art = Math.round(H * 0.74);
  return (
    <>
      <Image source={who.photo} style={{ position: 'absolute', top: -W * (LIFT[who.id] ?? (W - art) / (2 * W)), left: 0, width: W, height: W }} resizeMode="cover" />
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: art, backgroundColor: 'rgba(17,55,68,0.28)' }} />
      <LinearGradient colors={[`${G.teal}00`, G.teal]} style={{ position: 'absolute', left: 0, right: 0, top: art * 0.42, height: art * 0.58 + 1 }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: art, bottom: 0, backgroundColor: G.teal }} />
      <View style={{ position: 'absolute', left: 22, right: 22, bottom: 24, maxHeight: H - 20 }}>
        <ILText role="title" color="#FFFFFF" maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 27, lineHeight: 36 }}>
          {who.before}
        </ILText>
        <Name who={who} color="#FFFFFF" />
      </View>
    </>
  );
}

function Move({ who }) {
  return (
    <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
      <View style={{ width: 84, height: 84, borderRadius: 42, borderWidth: 4, borderColor: '#FFFDF7', overflow: 'hidden' }}>
        <Image source={who.photo} style={{ width: 76, height: 76 }} />
      </View>
      <View>
        <ILText role="title" color={G.ink} maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 24, lineHeight: 34 }}>
          {who.move}
        </ILText>
        <ILText role="bodySm" color={G.ink} style={{ marginTop: 12, fontSize: 14, lineHeight: 20 }}>
          What {firstName(who.name)} did, from her own story
        </ILText>
      </View>
    </View>
  );
}

function Result({ who, W, H }) {
  // The number keeps to the left of her photo, so the two never meet on a short phone.
  const face = Math.round(Math.min(W * 0.36, H * 0.3));
  const size = who.big ? Math.round(Math.min(W * 0.34, H * 0.26, (W - 60 - face) / (0.62 * Math.max(2, who.big.length)))) : 0;
  return (
    <>
      <View style={{ position: 'absolute', right: -W * 0.2, top: -W * 0.2, width: W * 0.8, height: W * 0.8, borderRadius: W * 0.4, backgroundColor: '#AE1017' }} />
      <Image source={who.photo} style={{ position: 'absolute', right: 22, top: 22, width: face, height: face, borderRadius: face / 2, borderWidth: 4, borderColor: '#FFFDF7' }} />
      <View style={{ position: 'absolute', left: 22, right: 22, bottom: 24, maxHeight: H - 20 }}>
        {who.big ? (
          <ILText role="title" color={G.pink} numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: size, lineHeight: size * 1.32, letterSpacing: -2 }}>
            {who.big}
          </ILText>
        ) : null}
        <ILText role="title" color="#FFFFFF" maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 25, lineHeight: 34 }}>
          {who.after}
        </ILText>
        <Name who={who} color="#FFFFFF" />
      </View>
    </>
  );
}
