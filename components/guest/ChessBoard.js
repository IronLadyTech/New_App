import React, { memo, useEffect, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Polygon, Rect, Stop } from 'react-native-svg';
import { useIsFocused } from '@react-navigation/native';
import Reanimated, {
  Easing,
  Extrapolation,
  FadeIn,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { useBlockEntered } from '../il/RevealScroll';
import SteadyHeight from './SteadyHeight';
import useAutoTurn from '../../hooks/useAutoTurn';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

const RED_PAWN = require('../../assets/il/stories/chess/board-pawn.webp');
const RED_QUEEN = require('../../assets/il/stories/chess/board-queen.webp');
const KING = require('../../assets/il/stories/chess/board-king.webp');
export const PIECES = {
  pawn: require('../../assets/il/stories/chess/pawn.webp'),
  queen: require('../../assets/il/stories/chess/queen.webp'),
  king: require('../../assets/il/stories/chess/king.webp'),
  rook: require('../../assets/il/stories/chess/rook.webp'),
  bishop: require('../../assets/il/stories/chess/bishop.webp'),
  knight: require('../../assets/il/stories/chess/knight.webp'),
};

/*
 * The board is drawn, not a picture, so every piece stands on a real square. Files a to h are 0 to 7;
 * rows 0 to 5 are ranks 3 to 8. All sizes are parts of the screen's width.
 */
const FOOT = 0.84; // where a piece stands in its own picture
const EYE = 6; // the file in the middle of the screen
const TALL = 2.339; // a piece's height, in squares
const ROWS = 6;
function wide(row) {
  'worklet';
  return 1 / (4.348 + 0.4208 * row); // a square's width at a row (0 is the middle of rank 3)
}
const FAR = wide(ROWS - 0.5);
const ROOM = FOOT * TALL * wide(5) + 0.01; // above the far edge, for the king's height
function spot(file, row) {
  'worklet';
  const w = wide(row);
  return { x: 0.5 + (file - EYE) * w, y: ROOM + (w - FAR) * 5.2, w };
}
const HIGH = spot(0, -0.5).y + 0.035;

/*
 * The game, one move a quarter; it is a legal one. 1: the pawn steps up to f5. 2: it takes f6. 3: the
 * queen goes from h3 to g3, check, and the king on g8 steps into the corner, h8. 4: queen to g7, kept
 * there by the pawn. The king cannot take her and has no square left: checkmate.
 */
const T = [0, 1, 2, 3, 4];
const PAWN_ROW = [1, 2, 3, 3, 3];
const QUEEN_FILE = [7, 7, 7, 6, 6];
const QUEEN_ROW = [0, 0, 0, 0, 4];
const MOVES = [
  [[5, 1], [5, 2]],
  [[5, 2], [5, 3]],
  [[7, 0], [6, 0]],
  [[6, 0], [6, 1], [6, 2], [6, 3], [6, 4]],
];
// The king's own square and the two beside it: the queen holds them all.
const TRAP = [[7, 5], [6, 5], [7, 4]];

const square = (file, row, W) => {
  const a = row - 0.5;
  const b = row + 0.5;
  return [[file - 0.5, a], [file + 0.5, a], [file + 0.5, b], [file - 0.5, b]]
    .map(([f, r]) => {
      const p = spot(f, r);
      return `${p.x * W},${p.y * W}`;
    })
    .join(' ');
};

const Squares = memo(function Squares({ W, active }) {
  const lip = [spot(-0.5, -0.5), spot(7.5, -0.5)];
  return (
    <Svg width={W} height={HIGH * W} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
      <Defs>
        <LinearGradient id="far" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0B2A35" stopOpacity="0.5" />
          <Stop offset="0.75" stopColor="#0B2A35" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      {Array.from({ length: ROWS * 8 }, (_, k) => {
        const file = k % 8;
        const row = Math.floor(k / 8);
        // h1 is a light square, so h3 is too.
        return <Polygon key={k} points={square(file, row, W)} fill={(file + row) % 2 ? '#35808C' : '#26414B'} />;
      })}
      <Rect x={lip[0].x * W} y={lip[0].y * W} width={(lip[1].x - lip[0].x) * W} height={0.035 * W} fill="#0A2028" />
      <Polygon points={[[-0.5, -0.5], [7.5, -0.5], [7.5, 5.5], [-0.5, 5.5]].map(([f, r]) => `${spot(f, r).x * W},${spot(f, r).y * W}`).join(' ')} fill="url(#far)" />
      {MOVES[active].map(([f, r], i, all) => (
        <Polygon key={`m${f}${r}`} points={square(f, r, W)} fill="#ED1D24" opacity={i === all.length - 1 ? 0.95 : 0.55} />
      ))}
    </Svg>
  );
});

function Piece({ source, W, style }) {
  const h = TALL * wide(0) * W;
  const w = h * (320 / 720);
  return (
    <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', left: -w / 2, top: -h * FOOT, width: w, height: h, transformOrigin: `50% ${FOOT * 100}%` }, style]}>
      <Image source={source} style={{ width: w, height: h }} />
    </Reanimated.View>
  );
}

const QUARTER_MS = 6500;

/**
 * MBW's opening picture: a red queen and her pawn win the game in four moves, one for each quarter.
 * It plays by itself once, with time to read each quarter; her own tap stops that and goes there.
 * `active` (0 to 3) is the quarter.
 */
export default function ChessBoard({ quarters, active, onSelect }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen, 620);
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const [own, setOwn] = useState(false);
  const at = useSharedValue(reduced ? active + 1 : 0);
  const fall = useSharedValue(reduced && active === 3 ? 1 : 0);
  const won = useSharedValue(reduced && active === 3 ? 1 : 0); // the mate lands: squares light, the word stamps in
  useEffect(() => {
    const first = at.value === 0;
    if (reduced) at.value = active + 1;
    else at.value = withDelay(first ? 900 : 0, withTiming(active + 1, { duration: 900 + 500 * Math.abs(active + 1 - at.value), easing: Easing.inOut(Easing.cubic) }));
    const down = active === 3 ? 1 : 0;
    if (reduced) fall.value = down;
    else
      fall.value = down
        ? withDelay(2500, withSequence(withTiming(0.12, { duration: 220 }), withTiming(1, { duration: 620, easing: Easing.in(Easing.quad) }), withTiming(0.95, { duration: 90 }), withTiming(1, { duration: 90 })))
        : withTiming(0, { duration: 420 });
    if (reduced) won.value = down;
    else won.value = down ? withDelay(1500, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })) : withTiming(0, { duration: 200 });
  }, [active, reduced, at, fall, won]);
  useEffect(() => {
    if (own || reduced || !focused || active >= 3) return undefined;
    const t = setTimeout(() => onSelect(active + 1), QUARTER_MS);
    return () => clearTimeout(t);
  }, [own, reduced, focused, active, onSelect]);

  const pawn = useAnimatedStyle(() => {
    const row = interpolate(at.value, T, PAWN_ROW, Extrapolation.CLAMP);
    const p = spot(5, row);
    const hop = at.value < 2 ? Math.sin((at.value % 1) * Math.PI) * 10 : 0;
    return { zIndex: 10 - Math.round(row), transform: [{ translateX: p.x * W }, { translateY: p.y * W - hop }, { scale: p.w / wide(0) }] };
  });
  const queen = useAnimatedStyle(() => {
    const row = interpolate(at.value, T, QUEEN_ROW, Extrapolation.CLAMP);
    const p = spot(interpolate(at.value, T, QUEEN_FILE, Extrapolation.CLAMP), row);
    return { zIndex: 10 - Math.round(row), transform: [{ translateX: p.x * W }, { translateY: p.y * W }, { scale: p.w / wide(0) }] };
  });
  const king = useAnimatedStyle(() => {
    const p = spot(interpolate(at.value, [2.7, 3], [6, 7], Extrapolation.CLAMP), 5);
    return {
      zIndex: 1,
      // He goes down along the back row, behind the queen.
      transform: [{ translateX: p.x * W + fall.value * W * 0.08 }, { translateY: p.y * W + fall.value * 3 }, { scale: p.w / wide(0) }, { rotateZ: `${fall.value * -84}deg` }],
    };
  });
  const trap = useAnimatedStyle(() => ({ opacity: won.value * 0.9 }));
  const jolt = useAnimatedStyle(() => ({ transform: [{ translateX: Math.sin(won.value * Math.PI * 6) * (1 - won.value) * 7 }] }));
  const stamp = useAnimatedStyle(() => ({
    opacity: interpolate(won.value, [0.1, 0.45], [0, 1], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(won.value, [0, 0.75, 1], [2.1, 0.95, 1], Extrapolation.CLAMP) }, { rotateZ: '-4deg' }],
  }));
  const q = quarters[active];
  const words = (x) => (
    <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
      <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 35, letterSpacing: -0.4 }}>
        {x.title}
      </ILText>
      <ILText role="label" color={G.pink} style={{ marginTop: 2, fontSize: 16, lineHeight: 20 }}>
        {x.weeks}
      </ILText>
      <ILText role="body" color="#FFFFFF" style={{ marginTop: 8, fontSize: 16, lineHeight: 24 }}>
        {x.about}
      </ILText>
    </View>
  );

  return (
    <View>
      <View
        accessible
        accessibilityLabel="A chess board. A red queen and her pawn checkmate the king in four moves, one for each quarter."
        style={{ width: W, height: HIGH * W, marginTop: 10, alignSelf: 'center', overflow: 'hidden' }}
      >
        <Reanimated.View style={[{ width: W, height: HIGH * W }, jolt]}>
          <Squares W={W} active={active} />
          <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0 }, trap]}>
            <Svg width={W} height={HIGH * W}>
              {TRAP.map(([f, r]) => (
                <Polygon key={`t${f}${r}`} points={square(f, r, W)} fill="#ED1D24" opacity={r === 5 && f === 7 ? 1 : 0.6} />
              ))}
            </Svg>
          </Reanimated.View>
          <Piece source={KING} W={W} style={king} />
          <Piece source={RED_PAWN} W={W} style={pawn} />
          <Piece source={RED_QUEEN} W={W} style={queen} />
        </Reanimated.View>
        {active === 2 ? (
          <Reanimated.View entering={reduced ? undefined : FadeIn.delay(1300).duration(320)} style={{ position: 'absolute', left: 20, top: 4 }}>
            <ILText role="title" color={G.pink} maxFontSizeMultiplier={1.05} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 30, lineHeight: 40 }}>
              Check
            </ILText>
          </Reanimated.View>
        ) : null}
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, bottom: W * 0.085, alignItems: 'center', zIndex: 20 }, stamp]}>
          <View style={{ borderRadius: 18, backgroundColor: '#D3151C', paddingHorizontal: 24, paddingTop: 4, paddingBottom: 9 }}>
            <ILText role="title" color="#FFFFFF" maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: W < 350 ? 34 : 40, lineHeight: W < 350 ? 46 : 53, letterSpacing: -0.8 }}>
              Checkmate
            </ILText>
          </View>
        </Reanimated.View>
      </View>

      <View style={{ flexDirection: 'row', paddingHorizontal: 16, marginTop: 14 }}>
        {quarters.map((x, i) => {
          const on = i === active;
          return (
            <Pressable
              key={x.q}
              onPress={() => {
                setOwn(true);
                onSelect(i);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${x.q}, ${x.title}, ${x.weeks}`}
              style={{ flex: 1, marginHorizontal: 4, minHeight: 50, borderRadius: 25, backgroundColor: on ? '#D3151C' : 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}
            >
              <ILText role="label" color="#FFFFFF" maxFontSizeMultiplier={1.1} style={{ fontSize: 16, lineHeight: 22 }}>
                {x.q}
              </ILText>
            </Pressable>
          );
        })}
      </View>
      <SteadyHeight items={quarters} render={words}>
        <Reanimated.View key={q.q} entering={reduced ? undefined : FadeIn.duration(320)}>
          {words(q)}
        </Reanimated.View>
      </SteadyHeight>
    </View>
  );
}

/**
 * "What you walk out with" as her six chess pieces. They step forward one after another, each
 * for as long as its words take to read; the one she touches comes at once, and stays longer.
 */
const readMs = (x) => Math.min(14000, Math.max(8000, 2500 + `${x.title} ${x.line} ${x.how}`.split(/\s+/).length * 280));
export function ChessSet({ items, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 480) - 32;
  const [on, setOn] = useState(0);
  const reduced = useReducedMotion();
  const it = items[on];
  const touch = useAutoTurn({ step: on, wait: readMs(it), hold: 15000, turn: () => setOn((i) => (i + 1) % items.length) });
  const words = (x) => (
    <View style={{ paddingTop: 14 }}>
      <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 }}>
        {x.title}
      </ILText>
      <ILText role="label" color={G.ink} style={{ marginTop: 4, fontSize: 16, lineHeight: 23 }}>
        {x.line}
      </ILText>
      <ILText role="body" color={G.ink} style={{ marginTop: 6, fontSize: 16, lineHeight: 22 }}>
        {x.how}
      </ILText>
    </View>
  );
  const small = (W - 8) / items.length;
  return (
    <View style={[{ width: W + 32, alignSelf: 'center', borderRadius: 28, backgroundColor: G.pink, padding: 16, paddingBottom: 12 }, style]}>
      <View style={{ height: 268, alignItems: 'center', justifyContent: 'flex-end' }}>
        <View style={{ position: 'absolute', bottom: 0, width: W * 0.5, height: 40, borderRadius: 999, backgroundColor: 'rgba(142,13,19,0.18)', transform: [{ scaleY: 0.5 }, { translateY: 16 }] }} />
        <Reanimated.View key={it.piece} entering={reduced ? undefined : FadeIn.duration(260)}>
          <Image source={PIECES[it.piece]} style={{ width: 262 * (320 / 692), height: 262 }} resizeMode="contain" />
        </Reanimated.View>
      </View>
      <SteadyHeight items={items} render={words}>
        <Reanimated.View key={it.title} entering={reduced ? undefined : FadeIn.duration(320)}>
          {words(it)}
        </Reanimated.View>
      </SteadyHeight>
      <View style={{ flexDirection: 'row', marginTop: 12, marginHorizontal: 4 }}>
        {items.map((x, i) => (
          <Pressable
            key={x.piece}
            onPress={() => {
              touch();
              setOn(i);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: i === on }}
            accessibilityLabel={x.title}
            style={{ width: small, height: 92, borderRadius: 18, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8, backgroundColor: i === on ? '#FFFDF7' : 'transparent' }}
          >
            <Image source={PIECES[x.piece]} style={{ width: 76 * (320 / 692), height: 76, opacity: i === on ? 1 : 0.75 }} resizeMode="contain" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const STEP = 70; // one square
/**
 * "How you get in" as a knight's two moves: two squares on, one to the side, and she is at the
 * next step. The knight follows her scroll.
 */
export function KnightPath({ steps, style }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const spots = [[0, 0], [1, 2], [0, 4]];
  const knight = useAnimatedStyle(() => {
    const p = reduced || !entered ? 0 : interpolate(entered.value, [250, 620], [0, 2], Extrapolation.CLAMP);
    const m = Math.min(1, Math.floor(p));
    const t = p - m;
    // down the board first, then across, landing with a hop
    const down = interpolate(t, [0.08, 0.6], [0, 2], Extrapolation.CLAMP);
    const side = interpolate(t, [0.6, 0.86], [0, 1], Extrapolation.CLAMP);
    return {
      transform: [
        { translateX: STEP * (m ? 1 - side : side) },
        { translateY: STEP * (m * 2 + down) - Math.sin(Math.min(1, t / 0.86) * Math.PI) * 10 },
      ],
    };
  });
  return (
    <View style={[{ flexDirection: 'row' }, style]}>
      <View style={{ width: STEP * 2, height: STEP * 6, borderRadius: 18, overflow: 'hidden', backgroundColor: '#0A2830' }}>
        {Array.from({ length: 12 }, (_, k) => {
          const c = k % 2;
          const r = Math.floor(k / 2);
          const spot = spots.some(([a, b]) => a === c && b === r);
          const trail = (c === 0 && r < 3) || (c === 1 && r > 1 && r < 5);
          return (
            <View
              key={k}
              style={{ position: 'absolute', left: c * STEP, top: r * STEP, width: STEP, height: STEP, backgroundColor: spot ? '#D3151C' : trail ? '#7E1620' : (c + r) % 2 ? '#1F6470' : '#0A2830' }}
            />
          );
        })}
        <Reanimated.View style={[{ position: 'absolute', left: 0, top: 0, width: STEP, height: STEP, alignItems: 'center', justifyContent: 'center' }, knight]}>
          <Image source={require('../../assets/il/stories/chess/knight-ivory.webp')} style={{ width: 64 * (320 / 532), height: 64 }} resizeMode="contain" />
        </Reanimated.View>
      </View>
      <View style={{ flex: 1, marginLeft: 18 }}>
        {steps.map(([t, d], i) => (
          <View key={t} style={{ minHeight: STEP * 2, paddingTop: 4 }}>
            <ILText role="title" color={G.ink} maxFontSizeMultiplier={1.15} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 27 }}>
              {`${i + 1}. ${t}`}
            </ILText>
            <ILText role="body" color={G.ink} maxFontSizeMultiplier={1.15} style={{ marginTop: 3, fontSize: 16, lineHeight: 21 }}>
              {d}
            </ILText>
          </View>
        ))}
      </View>
    </View>
  );
}
