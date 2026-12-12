import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import ILText from './ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

const BOARD = {
  board: require('../../assets/il/stories/chess/board.webp'),
  pawn: require('../../assets/il/stories/chess/board-pawn.webp'),
  queen: require('../../assets/il/stories/chess/board-queen.webp'),
  king: require('../../assets/il/stories/chess/board-king.webp'),
};
const PIECE = {
  rook: require('../../assets/il/stories/chess/rook.webp'),
  bishop: require('../../assets/il/stories/chess/bishop.webp'),
  knight: require('../../assets/il/stories/chess/knight.webp'),
  queen: require('../../assets/il/stories/chess/queen.webp'),
};

// The three far squares of the middle file, nearest first, then the king's (parts of the width).
const MID = [0.4923, 0.4095, 0.3394, 0.2792];
const NEAR = [0.5395, 0.4491, 0.373, 0.3082];
const FILE = [0.1913, 0.1755, 0.1621, 0.1506];
const edge = (k) => (FILE[k] + (k ? FILE[k - 1] : 0.2103)) / 2;
const FOOT = 0.84;
const STEPS = [0, 1, 2];

/**
 * The chessboard from the MBW page as a low strip, for three steps. The red piece stands on her
 * step. `pos` (a shared value) moves her with something else on the page; otherwise `step` does.
 */
export function ChessPath({ pos, step = 0, piece = 'pawn', style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen, 620);
  const reduced = useReducedMotion();
  const here = Math.max(0, Math.min(2, step));
  const own = useSharedValue(reduced ? here : 0);
  useEffect(() => {
    if (pos) return;
    own.value = reduced ? here : withDelay(500, withTiming(here, { duration: 620, easing: Easing.inOut(Easing.cubic) }));
  }, [pos, here, reduced, own]);
  const at = pos || own;

  const TOP = 8;
  const size = (k) => (FILE[k] * W * 1.125) / 0.481;
  const h = size(0);
  const w = h * (320 / 720);
  const kh = size(3);
  const kw = kh * (320 / 720);
  const ys = STEPS.map((k) => TOP + MID[k] * W - h * FOOT);
  const ss = STEPS.map((k) => FILE[k] / FILE[0]);
  const move = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(at.value, STEPS, ys, Extrapolation.CLAMP) - Math.abs(Math.sin(at.value * Math.PI)) * 10 },
      { scale: interpolate(at.value, STEPS, ss, Extrapolation.CLAMP) },
    ],
  }));
  const origin = `50% ${FOOT * 100}%`;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: W, height: TOP + NEAR[0] * W, alignSelf: 'center', overflow: 'hidden' }, style]}
    >
      <Image source={BOARD.board} style={{ position: 'absolute', top: TOP, left: 0, width: W, height: (W * 884) / 1080 }} />
      <Svg width={W} height={NEAR[0] * W} style={{ position: 'absolute', top: TOP }}>
        {STEPS.map((k) => {
          const a = (edge(k) * W) / 2;
          const b = (edge(k + 1) * W) / 2;
          return (
            <Polygon
              key={k}
              points={`${W / 2 - a},${NEAR[k] * W} ${W / 2 + a},${NEAR[k] * W} ${W / 2 + b},${NEAR[k + 1] * W} ${W / 2 - b},${NEAR[k + 1] * W}`}
              fill={k === here ? '#ED1D24' : '#A30E16'}
              opacity={k === here ? 0.95 : 0.62}
            />
          );
        })}
      </Svg>
      <Image source={BOARD.king} style={{ position: 'absolute', left: W / 2 - kw / 2, top: TOP + MID[3] * W - kh * FOOT, width: kw, height: kh }} />
      <Reanimated.View style={[{ position: 'absolute', left: W / 2 - w / 2, top: 0, width: w, height: h, transformOrigin: origin }, move]}>
        <Image source={BOARD[piece]} style={{ width: w, height: h }} />
      </Reanimated.View>
    </View>
  );
}

/** One red piece standing on the bottom edge of a dark hero, at the right. */
export function HeroPiece({ piece = 'knight', height = 132, right = 16 }) {
  return (
    <Image
      source={PIECE[piece]}
      accessible={false}
      resizeMode="contain"
      style={{ position: 'absolute', right, bottom: -height * 0.05, width: height * (320 / 692), height }}
    />
  );
}

/** Teal above a hero, so an iPhone pull-down never shows the page colour over it. */
function Above({ color }) {
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -1200, height: 1201, backgroundColor: color }} />;
}

/** The dark opening of an LEP tab. Its colour runs up behind the top bar. */
export function PieceHero({ topPad, piece, kicker, title, sub, onLayout, bleed = 20 }) {
  return (
    <View onLayout={onLayout} style={{ marginHorizontal: -bleed }}>
      <Above color={G.dark} />
      <View style={{ backgroundColor: G.dark, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden', paddingTop: topPad + 14, paddingBottom: 24, paddingLeft: 20, paddingRight: 92, minHeight: topPad + 136 }}>
        <HeroPiece piece={piece} />
        {kicker ? (
          <ILText role="label" color={G.pink} style={{ marginBottom: 6, fontSize: 14, lineHeight: 19 }}>
            {kicker}
          </ILText>
        ) : null}
        <ILText role="display" color="#FFFFFF" accessibilityRole="header" maxFontSizeMultiplier={1.2} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 36, letterSpacing: -0.5 }}>
          {title}
        </ILText>
        {sub ? (
          <ILText role="body" color="#DCE6EA" style={{ marginTop: 6, fontSize: 14, lineHeight: 20 }}>
            {sub}
          </ILText>
        ) : null}
      </View>
    </View>
  );
}

/**
 * For a page whose hero runs behind the floating bar: `past` turns true once the hero has scrolled
 * away, when the clock must turn dark and the page colour must fade in behind the bar.
 */
export function useHeroBar(pad) {
  const [past, setPast] = useState(false);
  const end = useRef(0);
  const now = useRef(0);
  const check = useCallback(() => {
    const next = end.current > 0 && now.current > end.current - pad * 0.6;
    setPast((p) => (p === next ? p : next));
  }, [pad]);
  const onHero = useCallback(
    (e) => {
      end.current = e.nativeEvent.layout.height;
      check();
    },
    [check]
  );
  const onScroll = useCallback(
    (e) => {
      now.current = e.nativeEvent.contentOffset.y;
      check();
    },
    [check]
  );
  return { past, onHero, onScroll };
}

const Hero = createContext({ pad: 0, onHero: undefined });

/** Where the floating back bar ends. */
export function useBackBarPad() {
  return Math.max(useSafeAreaInsets().top, 8) + 72;
}

export function HeroProvider({ pad, onHero, children }) {
  const value = useMemo(() => ({ pad, onHero }), [pad, onHero]);
  return <Hero.Provider value={value}>{children}</Hero.Provider>;
}

/** The opening of a program page: its own colour from the very top of the screen. */
export function HeroTop({ color, children }) {
  const { pad, onHero } = useContext(Hero);
  return (
    <View onLayout={onHero} style={{ backgroundColor: color, paddingTop: pad }}>
      <Above color={color} />
      {children}
    </View>
  );
}

/** The back bar laid over the page. */
export function FloatingBar({ past, children }) {
  const insets = useSafeAreaInsets();
  const top = Math.max(insets.top, 8);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30, paddingTop: top }}>
      {past ? (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(245,242,232,0.96)', 'rgba(245,242,232,0.7)', 'rgba(245,242,232,0)']}
          locations={[0, 0.55, 1]}
          style={{ position: 'absolute', left: 0, right: 0, top: 0, height: top + 34 }}
        />
      ) : null}
      {children}
    </View>
  );
}
