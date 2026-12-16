import React, { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Reanimated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { CHALLENGE_DAYS } from '../../screens/guest/guestData';
import { dayState, doneCount, nextDay, useGuestChallenge } from '../../services/guestChallenge';

const GAP = 8;
const RED = { bg: '#C8161D', ink: '#FFFFFF' };
const PINK = { bg: G.pink, ink: G.ink };
const TEAL = { bg: G.tealMid, ink: '#FFFFFF' };
const WHITE = { bg: '#FFFFFF', ink: G.ink };
/** Front and back of each day's card. None is the dark teal the whole card sits on. */
const SIDES = [
  { front: RED, back: WHITE },
  { front: PINK, back: RED },
  { front: TEAL, back: PINK },
  { front: WHITE, back: TEAL },
];

/** The four days as four cards. Tapping one turns it over to what that day is about. */
export function FourDays({ width, states }) {
  const size = Math.floor((width - GAP) / 2);
  return (
    <View style={{ width, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: GAP }}>
      {CHALLENGE_DAYS.map((d, i) => (
        <DayCard key={d.n} d={d} sides={SIDES[i]} size={size} done={states[i] === 'done'} />
      ))}
    </View>
  );
}

function DayCard({ d, sides, size, done }) {
  const reduced = useReducedMotion();
  const turn = useSharedValue(0);
  const [open, setOpen] = useState(false);
  const flip = () => {
    const next = !open;
    setOpen(next);
    turn.value = reduced ? Number(next) : withSpring(Number(next), { damping: 15, stiffness: 90 });
  };
  const front = useAnimatedStyle(() => ({
    opacity: turn.value < 0.5 ? 1 : 0,
    transform: [{ perspective: 900 }, { rotateY: `${turn.value * 180}deg` }],
  }));
  const back = useAnimatedStyle(() => ({
    opacity: turn.value < 0.5 ? 0 : 1,
    transform: [{ perspective: 900 }, { rotateY: `${turn.value * 180 - 180}deg` }],
  }));
  const face = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 18,
    padding: 14,
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
  };
  return (
    <Pressable
      onPress={flip}
      pressFeedback={false}
      accessibilityRole="button"
      accessibilityLabel={`Day ${d.n}. ${d.t}.${done ? ' Done.' : ''} ${open ? d.d : 'Turn over'}`}
      style={{ width: size, height: size }}
    >
      <Reanimated.View style={[face, { backgroundColor: sides.front.bg }, front]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <ILText
            role="display"
            color={sides.front.ink}
            maxFontSizeMultiplier={1}
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: size * 0.32, lineHeight: size * 0.42, letterSpacing: -1 }}
          >
            {d.n}
          </ILText>
          <MaterialIcons name={done ? 'check-circle' : 'flip'} size={done ? 24 : 20} color={sides.front.ink} />
        </View>
        <ILText role="label" color={sides.front.ink} maxFontSizeMultiplier={1.1} style={{ fontSize: 16, lineHeight: 22 }}>
          {d.t}
        </ILText>
      </Reanimated.View>
      <Reanimated.View style={[face, { backgroundColor: sides.back.bg }, back]}>
        <ILText role="label" color={sides.back.ink} maxFontSizeMultiplier={1.1} style={{ fontSize: 14, lineHeight: 18 }}>
          {done ? `Day ${d.n}, done` : `Day ${d.n}`}
        </ILText>
        <ILText
          role="title"
          color={sides.back.ink}
          maxFontSizeMultiplier={1.1}
          style={{ fontFamily: IL_FONTS.displayBold, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 }}
        >
          {d.d}
        </ILText>
      </Reanimated.View>
    </Pressable>
  );
}

/** The whole card, for Home and Programs. It always opens the challenge where she left it. */
export default function ChallengeCard({ onOpen, bare, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 460);
  const { progress, now } = useGuestChallenge();
  const edge = bare ? 0 : 10;
  const states = CHALLENGE_DAYS.map((d) => dayState(progress, Number(d.n), now));
  const done = doneCount(progress);
  const line = done >= 4 ? 'All 4 days done. Your Leadership Card is ready.' : done ? `${done} of 4 days done` : 'Tap a day to turn it over.';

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
      <FourDays width={bare ? W : W - 20} states={states} />
      <View style={{ paddingHorizontal: edge, paddingTop: 14, paddingBottom: bare ? 0 : 10 }}>
        <ILText role="body" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 22 }}>
          {line}
        </ILText>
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
