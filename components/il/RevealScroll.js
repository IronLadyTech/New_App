import React, { createContext, useContext, useMemo } from 'react';
import BrandBackdrop from '../guest/BrandBackdrop';
import { View, useWindowDimensions } from 'react-native';
import Reanimated, {
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

/**
 * Scroll-driven reveal for whole screens (the MBW page's motion, everywhere): as she scrolls,
 * each block of the page rises and fades into place, tied to her finger — it plays back on the
 * way up. Runs on the UI thread (Reanimated); reduced motion shows a normal page.
 *
 *   <RevealScrollView …same props as ScrollView…>{blocks}</RevealScrollView>
 *
 * Each direct child is a block. If the content is wrapped in one plain View, that View's
 * children are the blocks instead (two levels deep), so screens need no restructuring.
 * Screens that already own their scroll (e.g. an RN Animated header) use
 * <RevealProvider scrollY={sharedValue}><RevealBlocks>{…}</RevealBlocks></RevealProvider>.
 */
const Fx = createContext(null);
const Offset = createContext(null);
const Entered = createContext(null);

/**
 * How many pixels of the surrounding block have come up past the bottom of the screen, as a
 * shared value: what a block's own parts read to move with her finger. Null outside a page.
 */
export function useBlockEntered() {
  return useContext(Entered);
}

export function RevealProvider({ scrollY, children }) {
  const { height } = useWindowDimensions();
  const value = useMemo(() => ({ scrollY, viewportH: height }), [scrollY, height]);
  return <Fx.Provider value={value}>{children}</Fx.Provider>;
}

function Reveal({ children }) {
  const fx = useContext(Fx);
  const base = useContext(Offset);
  const reduced = useReducedMotion();
  const y = useSharedValue(-1);
  const viewport = fx?.viewportH || 800;
  const entered = useDerivedValue(() =>
    fx && y.value >= 0 ? fx.scrollY.value + viewport - (base ? base.value : 0) - y.value : 0
  );
  const style = useAnimatedStyle(() => {
    if (!fx || reduced || y.value < 0) return {};
    const top = (base ? base.value : 0) + y.value;
    // What the first screen already shows is simply there. It used to wait for a scroll: on a
    // short phone the lines under the welcome card stayed faint or unseen until she moved the page.
    if (top < viewport) return { opacity: 1, transform: [{ translateY: 0 }] };
    // Every later block is solid again by the time it has come up past the tab bar, so nothing she
    // is reading looks washed out.
    const p = Math.min(1, Math.max(0, (fx.scrollY.value + viewport - top) / 130));
    const e = 1 - (1 - p) * (1 - p); // ease out
    return { opacity: e, transform: [{ translateY: (1 - e) * 36 }] };
  });
  return (
    <Reanimated.View
      onLayout={(e) => {
        y.value = e.nativeEvent.layout.y;
      }}
      style={style}
    >
      <Entered.Provider value={entered}>{children}</Entered.Provider>
    </Reanimated.View>
  );
}

/** A plain wrapper View whose children become blocks; it reports where it sits in the page. */
function OffsetView({ element, depth }) {
  const parent = useContext(Offset);
  const own = useSharedValue(0);
  const at = useSharedValue(0);
  const { onLayout, children, ...rest } = element.props;
  return (
    <View
      {...rest}
      onLayout={(e) => {
        own.value = e.nativeEvent.layout.y;
        at.value = (parent ? parent.value : 0) + e.nativeEvent.layout.y;
        onLayout?.(e);
      }}
    >
      <Offset.Provider value={at}>{wrapBlocks(children, depth + 1)}</Offset.Provider>
    </View>
  );
}

function wrapBlocks(children, depth = 0) {
  const list = React.Children.toArray(children).filter(Boolean);
  if (list.length === 1 && depth < 2 && React.isValidElement(list[0]) && list[0].type === View) {
    return <OffsetView element={list[0]} depth={depth} />;
  }
  // A colour band holds still (its edges must keep touching); the things on it rise instead.
  return list.map((child, i) =>
    child.type?.isBand ? React.cloneElement(child, { key: child.key ?? i }) : <Reveal key={child.key ?? i}>{child}</Reveal>
  );
}

/**
 * One section of a page. The page is one clean surface, so sections are set apart by space; only a
 * full-width picture brings its own `color`. A few sections stand on a brand background instead:
 * `look` is dark, pink or red; `gap` keeps it clear of the screen's sides. Each child is a block.
 */
export function Band({ color, look, inset = 20, gap = 0, first = false, last = false, style, children }) {
  const parent = useContext(Offset);
  const at = useSharedValue(0);
  return (
    <View
      onLayout={(e) => {
        at.value = (parent ? parent.value : 0) + e.nativeEvent.layout.y;
      }}
      style={[
        {
          backgroundColor: color,
          paddingHorizontal: inset,
          paddingTop: first || color ? 0 : 18,
          paddingBottom: 18,
          marginVertical: color ? 18 : 0,
        },
        look ? { paddingTop: 34, paddingBottom: 36, marginVertical: 16, marginHorizontal: gap } : null,
        style,
      ]}
    >
      {look ? <BrandBackdrop look={look} radius={gap ? 28 : 36} /> : null}
      <Offset.Provider value={at}>
        {React.Children.toArray(children)
          .filter(Boolean)
          .map((child, i) => (
            <Reveal key={child.key ?? i}>{child}</Reveal>
          ))}
      </Offset.Provider>
    </View>
  );
}
Band.isBand = true;

/** The blocks of a page; use inside RevealProvider (RevealScrollView does this for you). */
export function RevealBlocks({ children }) {
  return wrapBlocks(children, 0);
}

/** Drop-in ScrollView with the scroll reveal. `onScroll` (a plain function) still gets events. */
export function RevealScrollView({ children, onScroll, scrollEventThrottle, ...props }) {
  const scrollY = useSharedValue(0);
  const forward = onScroll;
  const handler = useAnimatedScrollHandler((e) => {
    // A page hidden behind another one reports 0 with no height; its place has not changed.
    if (e.layoutMeasurement?.height === 0) return;
    scrollY.value = e.contentOffset.y;
    if (forward) runOnJS(forward)({ nativeEvent: { contentOffset: { x: e.contentOffset.x, y: e.contentOffset.y } } });
  });
  return (
    <RevealProvider scrollY={scrollY}>
      <Reanimated.ScrollView {...props} onScroll={handler} scrollEventThrottle={scrollEventThrottle || 16}>
        <RevealBlocks>{children}</RevealBlocks>
      </Reanimated.ScrollView>
    </RevealProvider>
  );
}
