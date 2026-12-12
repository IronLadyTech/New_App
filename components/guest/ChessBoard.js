import React, { useEffect, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, Ellipse, Polygon, RadialGradient, Stop } from 'react-native-svg';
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
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

const dir = {
  board: require('../../assets/il/stories/chess/board.webp'),
  pawn: require('../../assets/il/stories/chess/board-pawn.webp'),
  queen: require('../../assets/il/stories/chess/board-queen.webp'),
  king: require('../../assets/il/stories/chess/board-king.webp'),
};
export const PIECES = {
  pawn: require('../../assets/il/stories/chess/pawn.webp'),
  queen: require('../../assets/il/stories/chess/queen.webp'),
  king: require('../../assets/il/stories/chess/king.webp'),
  rook: require('../../assets/il/stories/chess/rook.webp'),
  bishop: require('../../assets/il/stories/chess/bishop.webp'),
  knight: require('../../assets/il/stories/chess/knight.webp'),
};

// Where the middle row of squares lies in the board picture (1080 wide): measured when it was made.
const MID = [0.7125, 0.5915, 0.4923, 0.4095, 0.3394, 0.2792];
const NEAR = [0.7836, 0.6488, 0.5395, 0.4491, 0.373, 0.3082, 0.2522];
const FILE = [0.2335, 0.2103, 0.1913, 0.1755, 0.1621, 0.1506];
const edge = (k) => (k === 0 ? 0.247 : (FILE[k - 1] + (FILE[k] || 0.1403)) / 2); // a square's width on its near edge
const TALL = 884 / 1080;
const FOOT = 0.84; // where a piece stands in its own picture
const STOPS = [0, 1, 2, 3, 4];

/**
 * MBW's opening picture: a red pawn crosses the board, one square for each quarter. On the last
 * one she is a queen and the king in front of her falls. `active` (0 to 3) is where she stands.
 */
export default function ChessBoard({ quarters, active, onSelect }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen, 620);
  const reduced = useReducedMotion();
  const at = useSharedValue(reduced ? active + 1 : 0);
  const fall = useSharedValue(reduced && active === 3 ? 1 : 0);
  useEffect(() => {
    const first = at.value === 0;
    if (reduced) at.value = active + 1;
    else at.value = withDelay(first ? 800 : 0, withTiming(active + 1, { duration: first ? 900 : 560 + 260 * Math.abs(active + 1 - at.value), easing: Easing.inOut(Easing.cubic) }));
    const down = active === 3 ? 1 : 0;
    if (reduced) fall.value = down;
    else
      fall.value = down
        ? withDelay(1250, withSequence(withTiming(0.12, { duration: 220 }), withTiming(1, { duration: 620, easing: Easing.in(Easing.quad) }), withTiming(0.95, { duration: 90 }), withTiming(1, { duration: 90 })))
        : withTiming(0, { duration: 420 });
  }, [active, reduced, at, fall]);

  const TOP = 8;
  // Every piece is drawn at the size it has on the first square, then scaled with distance.
  const ph = ((FILE[0] * W) / 0.481) * 1.125;
  const pw = ph * (320 / 720);
  const ys = STOPS.map((k) => TOP + MID[k] * W - ph * FOOT);
  const ss = STOPS.map((k) => FILE[k] / FILE[0]);
  const move = useAnimatedStyle(() => {
    const part = at.value % 1;
    return {
      transform: [
        { translateY: interpolate(at.value, STOPS, ys, Extrapolation.CLAMP) - Math.sin(part * Math.PI) * 16 },
        { scale: interpolate(at.value, STOPS, ss, Extrapolation.CLAMP) },
      ],
    };
  });
  const pawn = useAnimatedStyle(() => ({ opacity: interpolate(at.value, [3.6, 3.85], [1, 0], Extrapolation.CLAMP) }));
  const queen = useAnimatedStyle(() => ({
    opacity: interpolate(at.value, [3.6, 3.85], [0, 1], Extrapolation.CLAMP),
    transform: [{ scaleY: interpolate(at.value, [3.6, 4], [0.7, 1], Extrapolation.CLAMP) }],
  }));
  const glow = useAnimatedStyle(() => ({ opacity: interpolate(at.value, [3.5, 4], [0, 1], Extrapolation.CLAMP) }));
  const king = useAnimatedStyle(() => ({
    transform: [{ translateX: fall.value * W * 0.045 }, { translateY: fall.value * 4 }, { rotateZ: `${fall.value * 84}deg` }],
  }));
  const kh = ph * (FILE[5] / FILE[0]);
  const kw = kh * (320 / 720);
  const q = quarters[active];
  const origin = `50% ${FOOT * 100}%`;

  return (
    <View>
      <View style={{ width: W, height: TOP + W * TALL - 2, alignSelf: 'center', overflow: 'hidden' }}>
        <Image source={dir.board} style={{ position: 'absolute', top: TOP, left: 0, width: W, height: W * TALL }} />
        <Svg width={W} height={W * TALL} style={{ position: 'absolute', top: TOP }} pointerEvents="none">
          <Defs>
            <RadialGradient id="win" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFD58A" stopOpacity="0.75" />
              <Stop offset="1" stopColor="#FFD58A" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          {[1, 2, 3, 4].map((k) => {
            const a = (edge(k) * W) / 2;
            const b = (edge(k + 1) * W) / 2;
            return (
              <Polygon
                key={k}
                points={`${W / 2 - a},${NEAR[k] * W} ${W / 2 + a},${NEAR[k] * W} ${W / 2 + b},${NEAR[k + 1] * W} ${W / 2 - b},${NEAR[k + 1] * W}`}
                fill={k === active + 1 ? '#ED1D24' : '#A30E16'}
                opacity={k === active + 1 ? 0.95 : 0.62}
              />
            );
          })}
        </Svg>
        {/* The king she is heading for */}
        <Reanimated.View
          pointerEvents="none"
          style={[{ position: 'absolute', left: W / 2 - kw / 2, top: TOP + MID[5] * W - kh * FOOT, width: kw, height: kh, transformOrigin: origin }, king]}
        >
          <Image source={dir.king} style={{ width: kw, height: kh }} />
        </Reanimated.View>
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: TOP + W * 0.02 }, glow]}>
          <Svg width={W} height={W * 0.5}>
            <Ellipse cx={W / 2} cy={W * 0.22} rx={W * 0.3} ry={W * 0.22} fill="url(#win)" />
          </Svg>
        </Reanimated.View>
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', left: W / 2 - pw / 2, top: 0, width: pw, height: ph, transformOrigin: origin }, move]}>
          <Reanimated.View style={[{ position: 'absolute' }, pawn]}>
            <Image source={dir.pawn} style={{ width: pw, height: ph }} />
          </Reanimated.View>
          <Reanimated.View style={[{ position: 'absolute', transformOrigin: origin }, queen]}>
            <Image source={dir.queen} style={{ width: pw, height: ph }} />
          </Reanimated.View>
        </Reanimated.View>
      </View>

      <View style={{ flexDirection: 'row', paddingHorizontal: 16, marginTop: 14 }}>
        {quarters.map((x, i) => {
          const on = i === active;
          return (
            <Pressable
              key={x.q}
              onPress={() => onSelect(i)}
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
      <Reanimated.View key={q.q} entering={reduced ? undefined : FadeIn.duration(320)} style={{ paddingHorizontal: 20, paddingTop: 18, minHeight: 178 }}>
        <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 35, letterSpacing: -0.4 }}>
          {q.title}
        </ILText>
        <ILText role="label" color={G.pink} style={{ marginTop: 2, fontSize: 16, lineHeight: 20 }}>
          {q.weeks}
        </ILText>
        <ILText role="body" color="#FFFFFF" style={{ marginTop: 8, fontSize: 16, lineHeight: 24 }}>
          {q.about}
        </ILText>
      </Reanimated.View>
    </View>
  );
}

/**
 * "What you walk out with" as her six chess pieces. The one she touches steps forward and says
 * what it gives her.
 */
export function ChessSet({ items, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 480) - 32;
  const [on, setOn] = useState(0);
  const reduced = useReducedMotion();
  const it = items[on];
  const small = (W - 8) / items.length;
  return (
    <View style={[{ width: W + 32, alignSelf: 'center', borderRadius: 28, backgroundColor: G.pink, padding: 16, paddingBottom: 12 }, style]}>
      <View style={{ height: 268, alignItems: 'center', justifyContent: 'flex-end' }}>
        <View style={{ position: 'absolute', bottom: 0, width: W * 0.5, height: 40, borderRadius: 999, backgroundColor: 'rgba(142,13,19,0.18)', transform: [{ scaleY: 0.5 }, { translateY: 16 }] }} />
        <Reanimated.View key={it.piece} entering={reduced ? undefined : FadeIn.duration(260)}>
          <Image source={PIECES[it.piece]} style={{ width: 262 * (320 / 692), height: 262 }} resizeMode="contain" />
        </Reanimated.View>
      </View>
      <Reanimated.View key={it.title} entering={reduced ? undefined : FadeIn.duration(320)} style={{ marginTop: 14, minHeight: 168 }}>
        <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 }}>
          {it.title}
        </ILText>
        <ILText role="label" color={G.ink} style={{ marginTop: 4, fontSize: 16, lineHeight: 23 }}>
          {it.line}
        </ILText>
        <ILText role="body" color={G.ink} style={{ marginTop: 6, fontSize: 16, lineHeight: 22 }}>
          {it.how}
        </ILText>
      </Reanimated.View>
      <View style={{ flexDirection: 'row', marginTop: 12, marginHorizontal: 4 }}>
        {items.map((x, i) => (
          <Pressable
            key={x.piece}
            onPress={() => setOn(i)}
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
