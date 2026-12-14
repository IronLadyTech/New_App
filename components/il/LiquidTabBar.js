import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  runOnJS,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { TourTarget } from './Tour';

/*
 * The bead, the socket it sits in and the drag all run on the UI thread (Reanimated +
 * Gesture Handler). A busy JS thread — a screen mounting, a Firestore snapshot — can no
 * longer stall or desync them. The bead's icon and the labels cross-fade from the bead's
 * position too, so they change in the same frame the bead moves.
 */

const BEAD = 48;
const BOWL = BEAD / 2 + 7;
const SHOULDER = 10;
const MIN_CORNER = 8;
const PILL_H = 62;
const BAR_TOP = 30;
const SIDE = 16;
const ACCENT = G.cta;
// iPhone blurs what is behind the bar. Android cannot, so there the bar is solid: page text used to
// show through it, on top of its own labels.
const GLASS = Platform.OS === 'ios' ? 'rgba(17,55,68,0.86)' : '#17414E';
const GLASS_EDGE = 'rgba(248,214,212,0.45)';
const NAME = '#F5F2E8';
const ICON_DIM = 'rgba(245,242,232,0.78)';
const SPRING = { damping: 15, stiffness: 220, mass: 0.6 };

export const LIQUID_TAB_PILL_STACK = BAR_TOP + PILL_H;
export const LIQUID_TAB_PAD = LIQUID_TAB_PILL_STACK + 24;

const AnimatedPath = Reanimated.createAnimatedComponent(Path);
const IS_WEB = Platform.OS === 'web';

function clamp(n, min, max) {
  'worklet';
  return Math.min(max, Math.max(min, n));
}

function slotCenter(index, slot) {
  'worklet';
  return SIDE + (index + 0.5) * slot;
}

function nearestIndex(x, slot, count) {
  'worklet';
  if (slot <= 0) return 0;
  return clamp(Math.round((x - SIDE) / slot - 0.5), 0, count - 1);
}

function smoothstep(a, b, t) {
  'worklet';
  const k = clamp((t - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
}

/** 0 at rest, 1 at a fast flick (velocity in px/ms). */
function speedOf(v) {
  'worklet';
  return clamp(Math.abs(v) / 1.2, 0, 1);
}

function arc(rad, x, y, sweep) {
  'worklet';
  return rad < 0.5 ? `L ${x} ${y}` : `A ${rad} ${rad} 0 0 ${sweep} ${x} ${y}`;
}

/**
 * Largest shoulder radius (up to `want`) whose tangent point on the flat edge stays
 * `room` px from the notch centre. Tangency: d² = BOWL² + 2·BOWL·s.
 */
function fitShoulder(want, room) {
  'worklet';
  return clamp((room * room - BOWL * BOWL) / (2 * BOWL), 0, want);
}

/**
 * Bar outline with a socket under the bead, solved for tangency: a convex shoulder
 * turns the flat edge down, a concave bowl concentric with the bead wraps it, and a
 * second shoulder brings it back up. While moving, the trailing shoulder draws out
 * long and the leading one tightens.
 */
function dockPath(width, cx, v) {
  'worklet';
  const w = Math.max(width, 1);
  const top = BAR_TOP;
  const bot = top + PILL_H;
  const left = SIDE;
  const right = w - SIDE;
  const r = PILL_H / 2;
  const x = clamp(cx, left + BOWL, right - BOWL);

  const speed = speedOf(v);
  const trail = SHOULDER + 26 * speed;
  const lead = SHOULDER * (1 - 0.6 * speed);
  const sL = fitShoulder(v > 0 ? trail : lead, x - left - MIN_CORNER);
  const sR = fitShoulder(v > 0 ? lead : trail, right - x - MIN_CORNER);
  const dL = Math.sqrt(BOWL * BOWL + 2 * BOWL * sL);
  const dR = Math.sqrt(BOWL * BOWL + 2 * BOWL * sR);
  const kL = BOWL / (BOWL + sL);
  const kR = BOWL / (BOWL + sR);
  // Top corners give way when the socket sits near an end of the bar.
  const rl = clamp(x - dL - left, 0, r);
  const rr = clamp(right - x - dR, 0, r);

  return [
    `M ${left} ${top + rl}`,
    arc(rl, left + rl, top, 1),
    `L ${x - dL} ${top}`,
    arc(sL, x - dL * kL, top + sL * kL, 1),
    `A ${BOWL} ${BOWL} 0 0 0 ${x + dR * kR} ${top + sR * kR}`,
    arc(sR, x + dR, top, 1),
    `L ${right - rr} ${top}`,
    arc(rr, right, top + rr, 1),
    `L ${right} ${bot - r}`,
    arc(r, right - r, bot, 1),
    `L ${left + r} ${bot}`,
    arc(r, left, bot - r, 1),
    'Z',
  ].join(' ');
}

const GlassBlur = React.memo(function GlassBlur() {
  // Android: the fill on top is near-opaque, so the blur is invisible but costs a pass every frame.
  if (Platform.OS !== 'ios') return null;
  return (
    <BlurView
      intensity={48}
      tint="dark"
      style={{
        position: 'absolute',
        left: SIDE,
        right: SIDE,
        top: BAR_TOP,
        height: PILL_H,
        borderRadius: PILL_H / 2,
        overflow: 'hidden',
        backgroundColor: GLASS,
      }}
    />
  );
});

const GlassDock = React.memo(function GlassDock({ width, height, x, v }) {
  const pathProps = useAnimatedProps(() => ({ d: dockPath(width, x.value, v.value) }));
  // Web blurs what is behind the bar, clipped to the same outline.
  const webClip = useAnimatedStyle(() =>
    IS_WEB ? { clipPath: `path('${dockPath(width, x.value, v.value)}')` } : {}
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height }}>
      {Platform.OS === 'web' ? (
        <Reanimated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              top: 0,
              width,
              height,
              backgroundColor: GLASS,
              backdropFilter: 'blur(28px) saturate(180%)',
              WebkitBackdropFilter: 'blur(28px) saturate(180%)',
              boxShadow: '0 10px 24px rgba(17,55,68,0.18)',
            },
            webClip,
          ]}
        />
      ) : (
        <GlassBlur />
      )}
      <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
        <AnimatedPath
          animatedProps={pathProps}
          fill={GLASS}
          stroke={GLASS_EDGE}
          strokeWidth={1}
        />
      </Svg>
    </View>
  );
});

/** 1 with the bead centred on this tab, 0 half a tab away — drives the cross-fades. */
function nearness(x, index, slot) {
  'worklet';
  return clamp(1 - Math.abs(x - slotCenter(index, slot)) / (slot * 0.5), 0, 1);
}

/** The bead's white icon: every tab's glyph stacked, cross-faded by where the bead is. */
const BeadGlyph = React.memo(function BeadGlyph({ item, index, slot, x }) {
  const show = useAnimatedStyle(() => {
    const p = nearness(x.value, index, slot);
    return { opacity: p, transform: [{ scale: 0.7 + 0.3 * p }] };
  });
  return (
    <Reanimated.View pointerEvents="none" style={[{ position: 'absolute' }, show]}>
      <TabGlyph name={item.icon} pack={item.pack} size={22} color="#FFFFFF" />
    </Reanimated.View>
  );
});

/** Label: the bright weight fades in over the dim one as the bead arrives. */
const TabLabel = React.memo(function TabLabel({ label, index, slot, x }) {
  const bright = useAnimatedStyle(() => ({ opacity: nearness(x.value, index, slot) }));
  const dim = useAnimatedStyle(() => ({ opacity: 1 - nearness(x.value, index, slot) }));
  const base = { fontSize: 11, lineHeight: 13, textAlign: 'center' };
  return (
    <View style={{ marginTop: 3, alignSelf: 'stretch' }}>
      <Reanimated.Text numberOfLines={1} style={[base, { color: ICON_DIM, fontFamily: IL_FONTS.medium }, dim]}>
        {label}
      </Reanimated.Text>
      <Reanimated.Text
        numberOfLines={1}
        style={[base, { position: 'absolute', left: 0, right: 0, color: NAME, fontFamily: IL_FONTS.semibold }, bright]}
      >
        {label}
      </Reanimated.Text>
    </View>
  );
});

/** Each icon rises on its own proximity curve as the bead nears, then dips into it. */
const TabIcon = React.memo(function TabIcon({ item, index, slot, x }) {
  const lift = useAnimatedStyle(() => {
    const p = clamp(1 - Math.abs(x.value - slotCenter(index, slot)) / (slot * 0.8), 0, 1);
    return {
      opacity: 1 - smoothstep(0.6, 0.92, p),
      transform: [{ translateY: -8 * Math.sin(Math.PI * p) }],
    };
  });
  return (
    <Reanimated.View style={lift}>
      <TabGlyph name={item.outline} pack={item.pack} size={20} color={ICON_DIM} />
    </Reanimated.View>
  );
});

export default function LiquidTabBar({ items, activeIndex, onPress }) {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 8);
  const [width, setWidth] = useState(0);
  const count = items.length || 1;
  const slot = Math.max(width - SIDE * 2, 1) / count;
  const safeIndex = clamp(activeIndex, 0, count - 1);

  const x = useSharedValue(slotCenter(safeIndex, slot));
  const v = useSharedValue(0); // smoothed velocity, px/ms — stretches the socket
  const dragging = useSharedValue(false);

  const placed = useRef(false);
  // Where the bead is already springing to, so the focus change that follows a tap doesn't restart it.
  const aim = useRef({ index: -1, slot: 0 });
  const itemsRef = useRef(items);
  const onPressRef = useRef(onPress);
  itemsRef.current = items;
  onPressRef.current = onPress;

  // Velocity from the bead's own motion; it settles back to 0 when a spring ends.
  useAnimatedReaction(
    () => x.value,
    (cur, prev) => {
      if (prev == null) return;
      v.value += ((cur - prev) / 16 - v.value) * 0.35;
    }
  );

  const settle = () => {
    'worklet';
    v.value = withTiming(0, { duration: 160 });
  };

  const springTo = (target) => {
    'worklet';
    x.value = withSpring(target, SPRING, (finished) => {
      if (finished) settle();
    });
  };

  const navigate = (index, tapAt) => {
    const item = itemsRef.current[index];
    if (!item) return;
    // aim first: the focus change this causes must not restart the bead's spring.
    aim.current = { index, slot, tapAt: Date.now() };
    onPressRef.current(item, index, tapAt);
  };

  const minX = SIDE + slot * 0.5;
  const maxX = width - SIDE - slot * 0.5;

  const snapAt = (px) => {
    'worklet';
    const index = nearestIndex(px, slot, count);
    springTo(slotCenter(index, slot));
    // UI-thread time of the tap, so the timing can tell a busy JS thread from a slow screen.
    runOnJS(navigate)(index, Date.now());
  };

  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .minDistance(2)
      // Move only once it is a drag: a tap glides from where the bead is, never jumps to the finger.
      .onStart((e) => {
        dragging.value = true;
        x.value = clamp(e.x, minX, maxX);
      })
      .onUpdate((e) => {
        x.value = clamp(e.x, minX, maxX);
      })
      .onEnd(() => {
        snapAt(x.value);
      })
      .onFinalize(() => {
        dragging.value = false;
      });
    const tap = Gesture.Tap().onEnd((e, ok) => {
      if (ok) snapAt(e.x);
    });
    return Gesture.Race(pan, tap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot, count, minX, maxX]);

  // Focus changed from elsewhere (a deep link, a "Go to Learn" button): slide there.
  useEffect(() => {
    if (!width || dragging.value) return;
    const target = slotCenter(safeIndex, slot);
    if (!placed.current) {
      x.value = target;
      placed.current = true;
      aim.current = { index: safeIndex, slot };
      return;
    }
    if (aim.current.index === safeIndex && aim.current.slot === slot) {
      aim.current.tapAt = 0; // her last tap has arrived
      return;
    }
    // Quick taps (Learn, then Engage at once): Learn's screen arriving must not pull the bead back
    // from Engage. While her latest tap is on its way, in-between focus changes are ignored.
    if (aim.current.tapAt && Date.now() - aim.current.tapAt < 1500 && aim.current.slot === slot) return;
    aim.current = { index: safeIndex, slot };
    springTo(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeIndex, slot, width]);

  const beadStyle = useAnimatedStyle(() => {
    const speed = speedOf(v.value);
    return {
      transform: [{ translateX: x.value }, { scaleX: 1 + 0.14 * speed }, { scaleY: 1 - 0.1 * speed }],
    };
  });

  const svgH = BAR_TOP + PILL_H;

  return (
    <View
      pointerEvents="box-none"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingBottom: bottom,
        zIndex: 40,
        elevation: 40,
      }}
    >
      {/*
        Page colour under the floating dock: content no longer scrolls through
        the strip below it (the iPhone home-indicator area), and fades out
        upward behind the dock so the glass still reads as floating.
      */}
      {width > 0 ? (
        <Svg
          pointerEvents="none"
          width={width}
          height={bottom + PILL_H}
          style={{ position: 'absolute', left: 0, bottom: 0 }}
        >
          <Defs>
            <LinearGradient id="dockFloor" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={G.page} stopOpacity="0" />
              <Stop offset={String((PILL_H * 0.45) / (bottom + PILL_H))} stopColor={G.page} stopOpacity="0.96" />
              <Stop offset="1" stopColor={G.page} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={width} height={bottom + PILL_H} fill="url(#dockFloor)" />
        </Svg>
      ) : null}
      <GestureDetector gesture={gesture}>
        <View style={{ height: svgH, overflow: 'visible' }}>
          {width > 0 ? <GlassDock width={width} height={svgH} x={x} v={v} /> : null}

          <View
            accessibilityRole="tablist"
            style={{
              position: 'absolute',
              left: SIDE,
              right: SIDE,
              top: BAR_TOP,
              height: PILL_H,
              flexDirection: 'row',
            }}
          >
            {items.map((item, index) => (
              <TourTarget
                key={item.key}
                name={`tab.${item.name}`}
                accessible
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: index === safeIndex }}
                accessibilityActions={[{ name: 'activate' }]}
                onAccessibilityAction={() => {
                  springTo(slotCenter(index, slot));
                  navigate(index);
                }}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 9 }}
              >
                {width > 0 ? <TabIcon item={item} index={index} slot={slot} x={x} /> : null}
                {width > 0 ? (
                  <TabLabel label={item.label} index={index} slot={slot} x={x} />
                ) : (
                  <Text numberOfLines={1} style={{ marginTop: 3, fontSize: 11, lineHeight: 13, color: ICON_DIM }}>
                    {item.label}
                  </Text>
                )}
              </TourTarget>
            ))}
          </View>

          {width > 0 ? (
            <Reanimated.View
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  top: BAR_TOP - BEAD / 2,
                  width: BEAD,
                  height: BEAD,
                  marginLeft: -BEAD / 2,
                  borderRadius: BEAD / 2,
                  backgroundColor: ACCENT,
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 3,
                  ...(Platform.OS === 'web'
                    ? { boxShadow: '0 8px 16px rgba(237,29,36,0.28)' }
                    : {
                        shadowColor: ACCENT,
                        shadowOffset: { width: 0, height: 6 },
                        shadowOpacity: 0.28,
                        shadowRadius: 8,
                        elevation: 14,
                      }),
                },
                beadStyle,
              ]}
            >
              {items.map((item, index) => (
                <BeadGlyph key={`bead-${item.key}`} item={item} index={index} slot={slot} x={x} />
              ))}
            </Reanimated.View>
          ) : null}
        </View>
      </GestureDetector>
    </View>
  );
}

function TabGlyph({ name, pack, size, color }) {
  if (pack === 'material') return <MaterialIcons name={name} size={size} color={color} />;
  return <Ionicons name={name} size={size} color={color} />;
}

function isHiddenTab(options) {
  if (options.tabBarButton === null || options.href === null) return true;
  if (options.tabBarItemStyle?.display === 'none') return true;
  return false;
}

export function useLiquidItems(state, descriptors, iconFor) {
  const made = useMemo(
    () =>
      state.routes
        .map((route) => {
          const options = descriptors[route.key]?.options || {};
          if (isHiddenTab(options)) return null;
          const icons = iconFor(route.name);
          return {
            key: route.key,
            name: route.name,
            label: String(options.tabBarLabel || options.title || route.name),
            icon: icons.icon,
            outline: icons.outline,
            pack: icons.pack,
          };
        })
        .filter(Boolean),
    [state.routes, descriptors, iconFor]
  );
  // Same tabs as before: hand back the same list, so a tab change does not redraw the icons and labels.
  const kept = useRef(made);
  if (JSON.stringify(kept.current) !== JSON.stringify(made)) kept.current = made;
  return kept.current;
}
