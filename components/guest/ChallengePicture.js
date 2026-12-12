import React, { useEffect, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Reanimated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { CHALLENGE_DAYS } from '../../screens/guest/guestData';
import { dayState, doneCount, nextDay, useGuestChallenge } from '../../services/guestChallenge';

const PORTRAIT = require('../../assets/il/stories/suvarna-square.webp');
const GAP = 5;
// She can always see who is behind the panes; finishing a day takes its colour away.
const VEIL = 0.58;
const VEIL_ON = 0.45;
const TINT = [
  { bg: '#C8161D', ink: '#FFFFFF' },
  { bg: '#1A5C66', ink: '#FFFFFF' },
  { bg: '#113744', ink: '#FFFFFF' },
  { bg: '#8E0D13', ink: '#FFFFFF' },
];

/**
 * The 4-Day Challenge as one portrait behind four panes. Each day she finishes, its pane opens
 * and a quarter of the picture is hers. Touching a pane lets her look behind it.
 */
export function FourPanes({ width, looking, onLook, states }) {
  return (
    <View style={{ width, height: width, borderRadius: 22, overflow: 'hidden' }}>
      {CHALLENGE_DAYS.map((d, i) => (
        <Pane key={d.n} i={i} d={d} width={width} open={states[i] === 'done'} on={looking === i} onPress={() => onLook(i)} />
      ))}
    </View>
  );
}

function Pane({ i, d, width, open, on, onPress }) {
  const s = (width - GAP) / 2;
  const x = (i % 2) * (s + GAP);
  const y = Math.floor(i / 2) * (s + GAP);
  const tint = TINT[i];
  const reduced = useReducedMotion();
  const rest = open ? 0 : VEIL;
  const cover = useSharedValue(rest);
  // She touches a pane: it clears for a moment, then closes again until the day is done.
  useEffect(() => {
    if (open || reduced) {
      cover.value = withTiming(open ? 0 : on ? VEIL_ON : VEIL, { duration: reduced ? 0 : 500 });
      return;
    }
    cover.value = on ? withSequence(withTiming(0, { duration: 320 }), withDelay(1100, withTiming(VEIL_ON, { duration: 700 }))) : withTiming(rest, { duration: 400 });
  }, [on, open, reduced, rest, cover]);
  const veil = useAnimatedStyle(() => ({ opacity: cover.value }));
  return (
    <Pressable
      onPress={onPress}
      pressFeedback={false}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`Day ${d.n}. ${d.t}. ${d.d}.${open ? ' Done' : ''}`}
      style={{ position: 'absolute', left: x, top: y, width: s, height: s, overflow: 'hidden', backgroundColor: G.ink }}
    >
      <Image source={PORTRAIT} style={{ position: 'absolute', left: -x, top: -y, width, height: width }} resizeMode="cover" />
      <Reanimated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: tint.bg }, veil]} />
      {open ? (
        <View style={{ position: 'absolute', left: 10, bottom: 10, width: 32, height: 32, borderRadius: 16, backgroundColor: '#D3151C', alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name="check" size={20} color="#FFFFFF" />
        </View>
      ) : (
        <Words tint={tint} d={d} cover={cover} size={s} />
      )}
    </Pressable>
  );
}

function Words({ tint, d, cover, size }) {
  // The words step aside while she looks behind the pane, so they never sit on a face.
  const style = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (cover.value - 0.1) / 0.35)) }));
  return (
    <Reanimated.View style={[{ flex: 1, padding: 14, justifyContent: 'flex-end' }, style]}>
      <ILText
        role="display"
        color={tint.ink}
        maxFontSizeMultiplier={1}
        style={{ fontFamily: IL_FONTS.displayBold, fontSize: size * 0.3, lineHeight: size * 0.38, letterSpacing: -1 }}
      >
        {d.n}
      </ILText>
      <ILText role="label" color={tint.ink} maxFontSizeMultiplier={1.1} style={{ fontSize: 16, lineHeight: 22 }}>
        {d.t}
      </ILText>
    </Reanimated.View>
  );
}

/** The whole card, for Home and Programs. It always opens the challenge where she left it. */
export default function ChallengePicture({ onOpen, bare, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 460);
  const { progress, now } = useGuestChallenge();
  const edge = bare ? 0 : 10;
  const reduced = useReducedMotion();
  const [looking, setLooking] = useState(null);
  const states = CHALLENGE_DAYS.map((d) => dayState(progress, Number(d.n), now));
  const done = doneCount(progress);
  const day = looking === null ? null : CHALLENGE_DAYS[looking];
  const line = day
    ? [`Day ${day.n}: ${day.t}`, `${day.d}.`]
    : done >= 4
      ? ['The picture is complete.', 'Your Leadership Card is ready.']
      : done
        ? [`${done} of 4 days done`, 'Each day you finish opens one more part of the picture.']
        : ['One short lesson and one task a day', 'Each day you finish opens one part of the picture.'];

  return (
    <View style={[{ width: W, alignSelf: 'center' }, bare ? null : { backgroundColor: G.dark, borderRadius: 30, padding: 10 }, style]}>
      <View style={{ paddingHorizontal: edge, paddingTop: bare ? 0 : 12, paddingBottom: 16 }}>
        <ILText
          role="title"
          color="#FFFFFF"
          accessibilityRole="header"
          style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 37, letterSpacing: -0.6 }}
        >
          The 4-Day Challenge
        </ILText>
        <ILText role="body" color="#FFFFFF" style={{ marginTop: 4, fontSize: 16, lineHeight: 22 }}>
          Free. 15 minutes a day, from the Masterclass.
        </ILText>
      </View>
      <FourPanes width={bare ? W : W - 20} looking={looking} onLook={setLooking} states={states} />
      <View style={{ paddingHorizontal: edge, paddingTop: 14, paddingBottom: bare ? 0 : 10 }}>
        <Reanimated.View key={line[0]} entering={reduced || !day ? undefined : FadeIn.duration(260)} style={{ minHeight: 66 }}>
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 23 }}>
            {line[0]}
          </ILText>
          <ILText role="body" color="#FFFFFF" style={{ marginTop: 1, fontSize: 16, lineHeight: 21 }}>
            {line[1]}
          </ILText>
        </Reanimated.View>
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          style={{
            marginTop: 12,
            minHeight: 54,
            borderRadius: 27,
            backgroundColor: '#D3151C',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
            {done >= 4 ? 'See my Leadership Card' : progress.startedAt ? `Continue with Day ${nextDay(progress, now) || 4}` : 'Start the challenge'}
          </ILText>
          <MaterialIcons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
        </Pressable>
      </View>
    </View>
  );
}
