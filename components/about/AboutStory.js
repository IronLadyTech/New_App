import React, { useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  Extrapolation,
  FadeIn,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { useBlockEntered } from '../il/RevealScroll';
import SteadyHeight from '../guest/SteadyHeight';
import useAutoTurn from '../../hooks/useAutoTurn';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

/* The parts of About Iron Lady under the film. They move with her finger (UI thread) and stand
   still, complete, when she has asked for less motion. Words and photos: iamironlady.com. */

const CLAMP = Extrapolation.CLAMP;
const RED = '#C8161D';

export function Title({ children, color = G.ink, style }) {
  return (
    <ILText role="title" color={color} accessibilityRole="header" style={[{ fontFamily: IL_FONTS.displayBold, fontSize: 30, lineHeight: 39, letterSpacing: -0.6 }, style]}>
      {children}
    </ILText>
  );
}

/** A photo that slides slowly inside its frame as the page moves. */
export function MovingPhoto({ source, width, height, radius = 0, zoom = false, label, children }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const spare = zoom ? 0 : height * 0.16;
  const style = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    const p = interpolate(entered.value, [0, height + 560], [0, 1], CLAMP);
    return zoom
      ? { transform: [{ scale: interpolate(entered.value, [0, height + 160], [1.4, 1], CLAMP) }] }
      : { transform: [{ translateY: -spare * p }] };
  });
  return (
    <View style={{ width, height, borderRadius: radius, overflow: 'hidden', backgroundColor: G.dark }}>
      <Reanimated.Image source={source} accessibilityLabel={label} resizeMode="cover" style={[{ width, height: height + spare }, style]} />
      {children}
    </View>
  );
}

function Word({ children, from, to, style, color }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const lit = useAnimatedStyle(() => ({
    opacity: reduced || !entered ? 1 : interpolate(entered.value, [from, to], [0.22, 1], CLAMP),
  }));
  return (
    <Reanimated.View style={lit}>
      <ILText role="title" color={color} style={style}>
        {children}
      </ILText>
    </Reanimated.View>
  );
}

/** A sentence that lights up word by word as it comes up the screen. */
export function LitWords({ text, size, color, start = 110, span = 210 }) {
  const words = text.split(' ');
  const each = span / words.length;
  return (
    <View accessible accessibilityLabel={text} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {words.map((w, i) => (
        <Word
          key={i}
          from={start + i * each}
          to={start + i * each + each * 1.6}
          color={color}
          style={{ marginRight: size * 0.24, fontFamily: IL_FONTS.displayBold, fontSize: size, lineHeight: Math.round(size * 1.34), letterSpacing: -size * 0.02 }}
        >
          {w}
        </Word>
      ))}
    </View>
  );
}

const ROOMS = [
  [
    [require('../../assets/il/about/room-13.webp'), 'Women holding up their Iron Lady certificates'],
    [require('../../assets/il/about/room-6.webp'), 'Rajesh Bhat speaking to a full room'],
    [require('../../assets/il/about/room-25.webp'), 'Crore Club members on stage'],
    [require('../../assets/il/about/room-4.webp'), 'Iron Lady participants at an event'],
    [require('../../assets/il/about/room-19.webp'), 'Dancing at the Shakti Summit 2023'],
  ],
  [
    [require('../../assets/il/about/room-14.webp'), 'A hall full of Iron Lady participants'],
    [require('../../assets/il/about/room-10.webp'), 'Three women with their certificates of honour'],
    [require('../../assets/il/about/room-15.webp'), 'Participants listening at a session'],
    [require('../../assets/il/about/room-11.webp'), 'Award winners with Simon Newman'],
    [require('../../assets/il/about/room-1.webp'), 'A conference hall full of women'],
  ],
];

/** Two rows of event photos that pass each other as the page moves. */
export function Rooms() {
  return (
    <View style={{ overflow: 'hidden', paddingVertical: 10 }}>
      <View style={{ transform: [{ rotateZ: '-3deg' }] }}>
        <RoomRow pics={ROOMS[0]} dir={-1} />
        <RoomRow pics={ROOMS[1]} dir={1} />
      </View>
    </View>
  );
}

function RoomRow({ pics, dir }) {
  const { width: screen, height } = useWindowDimensions();
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const w = Math.min(screen * 0.62, 300);
  const spare = Math.max(0, pics.length * (w + 10) - screen);
  const style = useAnimatedStyle(() => {
    const p = reduced || !entered ? 0.5 : interpolate(entered.value, [0, height + 420], [0, 1], CLAMP);
    return { transform: [{ translateX: -spare * (dir < 0 ? p : 1 - p) }] };
  });
  return (
    <Reanimated.View style={[{ flexDirection: 'row', marginTop: 10 }, style]}>
      {pics.map(([source, label]) => (
        <Image key={label} source={source} accessibilityLabel={label} style={{ width: w, height: w * 0.667, marginRight: 10, borderRadius: 18 }} />
      ))}
    </Reanimated.View>
  );
}

/** One of the two who lead it: a tall photo that comes in from her side, name across it. */
export function LeaderPoster({ leader, side, width }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const style = useAnimatedStyle(() => {
    const p = reduced || !entered ? 1 : interpolate(entered.value, [20, 260], [0, 1], CLAMP);
    const away = (1 - p) * (1 - p);
    return { transform: [{ translateX: away * side * 180 }, { rotateZ: `${away * side * 7}deg` }] };
  });
  const height = Math.round(width * 1.14);
  return (
    <Reanimated.View style={style}>
      <MovingPhoto source={leader.photo} width={width} height={height} radius={28} label={`${leader.name}, ${leader.role}`}>
        <LinearGradient pointerEvents="none" colors={['rgba(7,29,38,0)', 'rgba(7,29,38,0.92)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.5 }} />
        <View style={{ position: 'absolute', left: 22, right: 22, bottom: 18 }}>
          <Title color="#FFFFFF" style={{ fontSize: 34, lineHeight: 43 }}>
            {leader.name}
          </Title>
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 22 }}>
            {leader.role}
          </ILText>
        </View>
      </MovingPhoto>
      <Title style={{ marginTop: 16, fontSize: 24, lineHeight: 33 }}>{leader.line}</Title>
      <ILText role="body" color={G.body} style={{ marginTop: 6, fontSize: 16, lineHeight: 24 }}>
        {leader.about}
      </ILText>
    </Reanimated.View>
  );
}

const STEPS = [
  { when: '2016', size: 0.16, big: '5 Founders', words: 'Simon, Sridhar, Chitra, Suvarna and Rajesh come together and create the Iron Lady Way.' },
  { when: '2020', size: 0.36, big: '20,000+ Women', words: 'We go online, and women join from across India. The 100 Board Members program is created.' },
  { when: '2023', size: 0.68, big: '78,000+ Women', words: 'Master of Business Warfare begins, for women going after ₹1 crore and beyond.' },
  { when: 'Today', size: 1, big: '1,00,000+ Women', words: '7,000+ promotions, a C-Suite League, and Shakti 2.0 on the world stage.' },
];
const FLOOR = 150;

/** The years as steps, with the queen climbing them. Touch a step to send her there. */
export function Climb({ width }) {
  const [on, setOn] = useState(0);
  const reduced = useReducedMotion();
  const touch = useAutoTurn({ step: on, wait: 4200, hold: 9000, turn: () => setOn((i) => (i + 1) % STEPS.length) });
  const pos = useSharedValue(0);
  const hop = useSharedValue(0);
  const go = (i) => {
    touch();
    setOn(i);
  };
  React.useEffect(() => {
    if (reduced) {
      pos.value = on;
      return;
    }
    pos.value = withTiming(on, { duration: 520 });
    hop.value = withSequence(withTiming(1, { duration: 260 }), withSpring(0, { damping: 11, stiffness: 190 }));
  }, [on, reduced, pos, hop]);
  const gap = 6;
  const col = (width - gap * 3) / 4;
  const qh = 96;
  const qw = qh * (320 / 692);
  const queen = useAnimatedStyle(() => ({
    transform: [
      { translateX: pos.value * (col + gap) + (col - qw) / 2 },
      { translateY: -interpolate(pos.value, [0, 1, 2, 3], STEPS.map((s) => s.size * FLOOR)) - hop.value * 26 },
    ],
  }));
  const words = (s) => (
    <View>
      <Title style={{ fontSize: 32, lineHeight: 41 }}>{s.big}</Title>
      <ILText role="body" color={G.body} style={{ marginTop: 4, fontSize: 16, lineHeight: 24 }}>
        {s.words}
      </ILText>
    </View>
  );
  return (
    <View>
      <Title>Our Climb So Far</Title>
      <View style={{ height: FLOOR + qh + 12, marginTop: 8, flexDirection: 'row', alignItems: 'flex-end' }}>
        {STEPS.map((s, i) => (
          <Pressable
            key={s.when}
            onPress={() => go(i)}
            pressFeedback={false}
            accessibilityRole="button"
            accessibilityState={{ selected: on === i }}
            accessibilityLabel={`${s.when}. ${s.big}. ${s.words}`}
            style={{ width: col, height: FLOOR + qh, marginRight: i < 3 ? gap : 0, justifyContent: 'flex-end' }}
          >
            <Step s={s} i={i} on={on === i} />
          </Pressable>
        ))}
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, bottom: -3, width: qw, height: qh }, queen]}>
          <Image source={require('../../assets/il/stories/chess/queen.webp')} accessible={false} resizeMode="contain" style={{ width: qw, height: qh }} />
        </Reanimated.View>
      </View>
      <SteadyHeight items={STEPS} render={words} style={{ marginTop: 18 }}>
        <Reanimated.View key={on} entering={reduced ? undefined : FadeIn.duration(280)}>
          {words(STEPS[on])}
        </Reanimated.View>
      </SteadyHeight>
    </View>
  );
}

function Step({ s, i, on }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const h = s.size * FLOOR;
  const rise = useAnimatedStyle(() => ({
    transform: [{ scaleY: reduced || !entered ? 1 : interpolate(entered.value, [110 + i * 50, 250 + i * 50], [0.05, 1], CLAMP) }],
  }));
  const bg = on ? RED : '#E9C9C5';
  return (
    <View style={{ height: h }}>
      <Reanimated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: bg, transformOrigin: '50% 100%' }, rise]} />
      <ILText role="label" color={on ? '#FFFFFF' : G.ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ position: 'absolute', left: 0, right: 0, bottom: 3, textAlign: 'center', fontSize: 15, lineHeight: 21 }}>
        {s.when}
      </ILText>
    </View>
  );
}
