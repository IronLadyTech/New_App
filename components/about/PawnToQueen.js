import React from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Svg, { Path, Polygon } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  Easing,
  Extrapolation,
  cancelAnimation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { useBlockEntered } from '../il/RevealScroll';
import { IL_FONTS } from '../../constants/ironLadyBrand';

const BOARD = require('../../assets/il/stories/chess/board.webp');
const PAWN = require('../../assets/il/stories/chess/board-pawn.webp');
const QUEEN = require('../../assets/il/stories/chess/board-queen.webp');

const CLAMP = Extrapolation.CLAMP;
const RED = '#ED1D24';
const GOLD = '#F6CF7A'; // her crown

/* The middle file of the board picture, nearest square first, last rank at the end. Sizes shrink
   evenly in 1 / width, as they do in perspective. All are parts of the board's width. */
const INV = 0.471;
const wide = (k) => 1 / (4.285 + INV * k);
const floor = (w) => 0.4923 + (w - 0.1913) * 5.235;
const RANKS = [0, 1, 2, 3, 4, 5];
const MID = RANKS.map((k) => floor(wide(k)));
const SIZE = RANKS.map((k) => wide(k) / wide(0));
const FOOT = 0.84; // where a piece stands in its own picture

/* One clock, in seconds. */
const GO = 0.8;
const HOP = 0.46;
const CROWN = GO + HOP * 5 + 0.15; // she reaches the last rank
const END = CROWN + 2.6;

/**
 * Why Iron Lady exists, in one chess move: a pawn crosses the whole board and becomes the queen,
 * and the page moves in on her. Plays when it comes up the screen; a touch plays it again.
 */
export default function PawnToQueen() {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 24, 480);
  const small = W < 310;
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? END : 0);

  useAnimatedReaction(
    () => (entered ? entered.value : 9999),
    (v, before) => {
      if (reduced) return;
      if (v > 440 && !(before > 440) && t.value === 0) t.value = withTiming(END, { duration: END * 1000, easing: Easing.linear });
      // Scrolled well out of sight below: ready to play from the start next time.
      if (v < 20 && before >= 20) {
        cancelAnimation(t);
        t.value = 0;
      }
    },
    [reduced, entered]
  );
  const again = () => {
    if (reduced) return;
    cancelAnimation(t);
    t.value = 0;
    t.value = withTiming(END, { duration: END * 1000, easing: Easing.linear });
  };

  const TOP = W * 0.1;
  const stage = Math.round(W * 0.93);
  const h = wide(0) * W * 2.339;
  const w = h * (320 / 720);
  const ys = MID.map((m) => TOP + m * W - h * FOOT);
  const crownY = TOP + MID[5] * W; // where she stands when crowned

  const step = useAnimatedStyle(() => {
    const s = Math.max(0, Math.min(5, (t.value - GO) / HOP));
    const i = Math.min(4, Math.floor(s));
    const f = Math.min(1, (s - i) / 0.68);
    const k = i + f * f * (3 - 2 * f);
    return {
      transform: [
        { translateY: interpolate(k, RANKS, ys, CLAMP) - Math.sin(f * Math.PI) * 16 * interpolate(k, RANKS, SIZE, CLAMP) },
        { scale: interpolate(k, RANKS, SIZE, CLAMP) },
      ],
    };
  });
  const pawn = useAnimatedStyle(() => ({ opacity: t.value < CROWN + 0.06 ? 1 : 0 }));
  const queen = useAnimatedStyle(() => ({
    opacity: t.value < CROWN + 0.06 ? 0 : 1,
    transform: [{ scale: 0.5 * interpolate(t.value, [CROWN + 0.06, CROWN + 0.24, CROWN + 0.4], [0.5, 1.16, 1], CLAMP) }],
  }));
  const burst = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [CROWN, CROWN + 0.08, CROWN + 0.7], [0, 0.95, 0], CLAMP),
    transform: [{ scale: interpolate(t.value, [CROWN, CROWN + 0.7], [0.1, 3.4], CLAMP) }],
  }));
  const camera = useAnimatedStyle(() => {
    const p = interpolate(t.value, [CROWN + 0.2, CROWN + 1.1], [0, 1], CLAMP);
    const e = p * p * (3 - 2 * p);
    return { transform: [{ translateY: e * (stage * 0.84 - crownY) }, { scale: 1 + e * 1.05 }] };
  });
  const dim = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [CROWN + 0.1, CROWN + 0.9], [0, 0.62], CLAMP) }));
  const before = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [CROWN - 0.1, CROWN + 0.1], [1, 0], CLAMP),
    transform: [{ translateY: interpolate(t.value, [CROWN - 0.1, CROWN + 0.1], [0, -18], CLAMP) }],
  }));
  // The red part comes up from under the board, with its words.
  const words = useAnimatedStyle(() => {
    const p = interpolate(t.value, [CROWN + 1.5, CROWN + 2], [0, 1], CLAMP);
    return { transform: [{ translateY: (1 - p) * (1 - p) * 220 }] };
  });

  const size = Math.min(52, Math.floor((W - 44) / 7.65)); // each line fits on one row
  const big = { fontFamily: IL_FONTS.displayBold, fontSize: size, lineHeight: Math.round(size * 1.3), letterSpacing: -size * 0.025 };
  return (
    <Pressable
      onPress={again}
      pressFeedback={false}
      accessibilityRole="button"
      accessibilityLabel="They see a pawn. We see a queen. In chess, a pawn that crosses the whole board becomes a queen. Iron Lady helps you cross."
      accessibilityHint="Plays the move again"
      style={{ width: W, alignSelf: 'center', borderRadius: 28, overflow: 'hidden', backgroundColor: '#0B2A35' }}
    >
      <View style={{ height: stage + (small ? 74 : 84), overflow: 'hidden' }}>
        <Reanimated.View style={[{ position: 'absolute', left: 0, bottom: 0, width: W, height: stage, transformOrigin: [W / 2, crownY, 0] }, camera]}>
          <Image source={BOARD} style={{ position: 'absolute', top: TOP, left: 0, width: W, height: (W * 884) / 1080 }} />
          {RANKS.map((k) => (
            <Square key={k} k={k} t={t} W={W} top={TOP} />
          ))}
          <Reanimated.View style={[{ position: 'absolute', left: -W, right: -W, top: -W, bottom: -W, backgroundColor: '#071D26' }, dim]} />
          <Reanimated.View style={[{ position: 'absolute', left: W / 2 - 40, top: crownY - 80, width: 80, height: 80, borderRadius: 40, borderWidth: 5, borderColor: '#FFFFFF', backgroundColor: 'rgba(237,29,36,0.55)' }, burst]} />
          <Reanimated.View style={[{ position: 'absolute', left: W / 2 - w / 2, top: 0, width: w, height: h, transformOrigin: `50% ${FOOT * 100}%` }, step]}>
            <Reanimated.View style={pawn}>
              <Image source={PAWN} style={{ width: w, height: h }} />
            </Reanimated.View>
            {/* Drawn at twice her size and shown at half, so she stays sharp when the page moves in. */}
            <Reanimated.View style={[{ position: 'absolute', left: -w / 2, top: h * FOOT - h * 2 * FOOT, width: w * 2, height: h * 2, transformOrigin: `50% ${FOOT * 100}%` }, queen]}>
              <Image source={QUEEN} style={{ width: w * 2, height: h * 2 }} />
            </Reanimated.View>
          </Reanimated.View>
        </Reanimated.View>
        <LinearGradient pointerEvents="none" colors={['#0B2A35', 'rgba(11,42,53,0.9)', 'rgba(11,42,53,0)']} locations={[0, 0.62, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: small ? 132 : 148 }} />
        <Reanimated.View style={[{ position: 'absolute', left: 22, top: 34 }, before]}>
          <ILText role="display" color="#FFFFFF" maxFontSizeMultiplier={1} style={big}>
            They See a Pawn.
          </ILText>
        </Reanimated.View>
        <QueenLine t={t} big={big} size={size} />
      </View>
      <Reanimated.View style={[{ backgroundColor: RED, paddingHorizontal: 22, paddingVertical: 20 }, words]}>
        <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 20, lineHeight: 29 }}>
          In chess, a pawn that crosses the board becomes a queen. Iron Lady helps you cross.
        </ILText>
      </Reanimated.View>
    </Pressable>
  );
}

/** “We See a Queen.” on one row: the last word lands letter by letter in gold, and is crowned. */
function QueenLine({ t, big, size }) {
  const gap = size * 0.24;
  const crown = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [CROWN + 1.1, CROWN + 1.16], [0, 1], CLAMP),
    transform: [
      { translateY: interpolate(t.value, [CROWN + 1.1, CROWN + 1.34, CROWN + 1.44, CROWN + 1.54], [-70, 0, -7, 0], CLAMP) },
      { rotateZ: `${interpolate(t.value, [CROWN + 1.1, CROWN + 1.34, CROWN + 1.54], [38, -20, -13], CLAMP)}deg` },
    ],
  }));
  const line = useAnimatedStyle(() => ({ transform: [{ scaleX: interpolate(t.value, [CROWN + 1.34, CROWN + 1.6], [0, 1], CLAMP) }] }));
  const cw = size * 0.62;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 22, top: 34, flexDirection: 'row' }}>
      {['We', 'See', 'a'].map((word, i) => (
        <Drop key={word} t={t} at={CROWN + 0.25 + i * 0.12} size={size} style={{ marginRight: gap }}>
          <ILText role="display" color="#FFFFFF" maxFontSizeMultiplier={1} style={big}>
            {word}
          </ILText>
        </Drop>
      ))}
      <View>
        <View style={{ flexDirection: 'row' }}>
          {'Queen.'.split('').map((c, i) => (
            <Drop key={i} t={t} at={CROWN + 0.62 + i * 0.07} size={size} hard>
              <ILText role="display" color={GOLD} maxFontSizeMultiplier={1} style={big}>
                {c}
              </ILText>
            </Drop>
          ))}
        </View>
        <Reanimated.View style={[{ position: 'absolute', left: 0, right: size * 0.1, bottom: -size * 0.12, height: 5, borderRadius: 3, backgroundColor: RED, transformOrigin: '0% 50%' }, line]} />
        <Reanimated.View style={[{ position: 'absolute', left: -size * 0.04, top: -size * 0.2, width: cw, height: cw * 0.72 }, crown]}>
          <Svg width={cw} height={cw * 0.72} viewBox="0 0 50 36">
            <Path d="M5 30 L2 9 L14 18 L25 3 L36 18 L48 9 L45 30 Z" fill={GOLD} stroke="#0B2A35" strokeWidth={2.4} strokeLinejoin="round" />
            <Path d="M8 25.5 H42" stroke={RED} strokeWidth={3.4} strokeLinecap="round" />
          </Svg>
        </Reanimated.View>
      </View>
    </View>
  );
}

/** A word that rises into place; `hard`: a letter that falls in big and lands. */
function Drop({ t, at, size, hard, style, children }) {
  const move = useAnimatedStyle(() => {
    const p = interpolate(t.value, [at, at + 0.2], [0, 1], CLAMP);
    return {
      opacity: p,
      transform: hard
        ? [
            { translateY: interpolate(t.value, [at, at + 0.2, at + 0.28, at + 0.36], [-size * 1.1, 0, -size * 0.12, 0], CLAMP) },
            { scale: interpolate(t.value, [at, at + 0.2, at + 0.3], [2, 0.94, 1], CLAMP) },
          ]
        : [{ translateY: (1 - p) * size * 0.6 }, { scale: 1 }],
    };
  });
  return <Reanimated.View style={[style, move]}>{children}</Reanimated.View>;
}

/** One square of her path: it turns red as she leaves it behind. */
function Square({ k, t, W, top }) {
  const a = 1 / (4.285 + INV * (k - 0.5));
  const b = 1 / (4.285 + INV * (k + 0.5));
  const y1 = top + floor(a) * W;
  const y2 = top + floor(b) * W;
  const style = useAnimatedStyle(() => {
    const at = GO + HOP * (k - 1) + HOP * 0.5;
    return { opacity: k ? interpolate(t.value, [at, at + 0.2], [0, 0.85], CLAMP) : 0.85 };
  });
  return (
    <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: y2, width: W, height: y1 - y2 }, style]}>
      <Svg width={W} height={y1 - y2}>
        <Polygon
          points={`${(W * (1 - a)) / 2},${y1 - y2} ${(W * (1 + a)) / 2},${y1 - y2} ${(W * (1 + b)) / 2},0 ${(W * (1 - b)) / 2},0`}
          fill={k === 5 ? RED : '#A30E16'}
        />
      </Svg>
    </Reanimated.View>
  );
}
