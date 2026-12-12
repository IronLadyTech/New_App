import React, { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Reanimated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Pressable from './Press';
import ILText from './ILText';
import { G, af } from '../../constants/guestTheme';

export const STRETCH_FAB = 54;
const SIDE = 16;

// One play: rest → stretch into a bar → hold → the leader glides across, wiping the words →
// shrink back to the circle. All of it runs on the UI thread.
const START_MS = 700;
const GROW_MS = 650;
const HOLD_MS = 3600;
const WIPE_MS = 600;
const SHRINK_MS = 650;
const GAP_MS = 3800;
const PLAY_MS = START_MS + GROW_MS + HOLD_MS + WIPE_MS + SHRINK_MS + GAP_MS;
const EASE = Easing.bezier(0.3, 0.8, 0.3, 1);

/** When each bar last played, by title. */
const lastPlay = {};

/**
 * A round floating button that, a couple of times per visit, stretches into a bar with a line
 * of text and a small action chip, then folds back. Tapping it at any moment does the same thing.
 *
 * `leader` is what sits in the circle (and rides the bar's left end while it is open); it may be
 * taller than the button — it is not clipped, so a cut-out figure can stand above the circle.
 *
 * @param {number} plays how many times it plays each time the screen comes into view
 * @param {boolean} paused true while something else is open over it (a menu, a sheet)
 * @param {number} restMs after a play, how long before it may play again (kept across visits)
 * @param {string} playOnceKey when set, it plays only the first time ever on this phone (saved
 *   under this key); after that it rests as the round button until tapped
 */
export default function StretchBarFab({
  title,
  sub,
  chip,
  leader,
  onPress,
  bottom,
  accessibilityLabel,
  accessibilityState,
  plays = 2,
  playOnceKey = null,
  startMs = START_MS,
  restMs = 0,
  paused = false,
  // Red with a white ring: it has to read on the cream page, on the teal hero and next to the
  // teal tab bar. Teal on teal (and a pale disc on cream) all but disappeared.
  barColor = G.cta,
  zIndex = 20,
}) {
  const { width: screenW } = useWindowDimensions();
  const fullW = Math.max(STRETCH_FAB, screenW - SIDE * 2);
  const focused = useIsFocused();
  const reduceMotion = useReducedMotion();
  const open = useSharedValue(0);
  const wipe = useSharedValue(0);
  const timer = useRef(null);
  // null = still reading whether it already played on this phone.
  const [playedBefore, setPlayedBefore] = useState(playOnceKey ? null : false);
  useEffect(() => {
    if (!playOnceKey) return;
    AsyncStorage.getItem(playOnceKey)
      .then((v) => setPlayedBefore(v === '1'))
      .catch(() => setPlayedBefore(true));
  }, [playOnceKey]);
  const playsNow = playedBefore === false ? plays : 0;
  // Played once already in this visit to the app (the key is saved): not again on refocus.
  const playedOnce = useRef(false);

  useEffect(() => {
    const stop = () => {
      clearInterval(timer.current);
      timer.current = null;
      cancelAnimation(open);
      cancelAnimation(wipe);
      open.value = withTiming(0, { duration: 180 });
      wipe.value = 0;
    };
    if (!focused || paused || reduceMotion || playsNow < 1 || (playOnceKey && playedOnce.current)) {
      stop();
      return undefined;
    }
    if (restMs && Date.now() - (lastPlay[title] || 0) < restMs) {
      stop();
      return undefined;
    }
    let left = playsNow;
    if (playOnceKey) {
      playedOnce.current = true;
      AsyncStorage.setItem(playOnceKey, '1').catch(() => {});
    }
    const playOnce = () => {
      left -= 1;
      if (restMs) marks.push(setTimeout(() => { lastPlay[title] = Date.now(); }, startMs));
      wipe.value = 0;
      open.value = withDelay(
        startMs,
        withSequence(
          withTiming(1, { duration: GROW_MS, easing: EASE }),
          withDelay(HOLD_MS + WIPE_MS, withTiming(0, { duration: SHRINK_MS, easing: EASE }))
        )
      );
      wipe.value = withDelay(
        startMs + GROW_MS + HOLD_MS,
        withSequence(
          withTiming(1, { duration: WIPE_MS, easing: Easing.inOut(Easing.cubic) }),
          // Back at the circle the leader's place is the same for 0 and 1: reset unseen.
          withDelay(SHRINK_MS, withTiming(0, { duration: 0 }))
        )
      );
      if (left <= 0) {
        clearInterval(timer.current);
        timer.current = null;
      }
    };
    const marks = [];
    playOnce();
    if (left > 0) timer.current = setInterval(playOnce, PLAY_MS);
    return () => {
      marks.forEach(clearTimeout);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, paused, reduceMotion, playsNow]);

  const boxStyle = useAnimatedStyle(() => ({
    width: STRETCH_FAB + (fullW - STRETCH_FAB) * open.value,
  }));
  const leaderStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: wipe.value * (fullW - STRETCH_FAB) * open.value }],
  }));
  const wordsStyle = useAnimatedStyle(() => {
    const shown = interpolate(open.value, [0.55, 1], [0, 1], 'clamp') * interpolate(wipe.value, [0, 0.35], [1, 0], 'clamp');
    return { opacity: shown, transform: [{ translateX: (1 - shown) * 12 }] };
  });

  return (
    <Reanimated.View
      pointerEvents="box-none"
      style={[styles.anchor, { bottom, right: SIDE, zIndex, elevation: zIndex }, boxStyle]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || [title, sub].filter(Boolean).join('. ')}
        accessibilityState={accessibilityState}
        hitSlop={6}
        style={styles.press}
      >
        <View style={[styles.bar, { backgroundColor: barColor }]}>
          <Reanimated.View style={[styles.words, wordsStyle]} pointerEvents="none">
            <View style={{ flex: 1, marginRight: 8 }}>
              <ILText role="label" color="#FFFFFF" numberOfLines={1} style={[af, { fontSize: 14, lineHeight: 18 }]}>
                {title}
              </ILText>
              {sub ? (
                <ILText role="bodySm" color="#FFE3E4" numberOfLines={1} style={[af, { fontSize: 11.5, lineHeight: 15 }]}>
                  {sub}
                </ILText>
              ) : null}
            </View>
            {chip ? (
              <View style={styles.chip}>
                <ILText role="label" color={G.cta} numberOfLines={1} style={[af, { fontSize: 13 }]}>
                  {chip}
                </ILText>
              </View>
            ) : null}
          </Reanimated.View>
        </View>
        <Reanimated.View pointerEvents="none" style={[styles.leader, leaderStyle]}>
          {leader}
        </Reanimated.View>
      </Pressable>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    height: STRETCH_FAB,
  },
  press: {
    flex: 1,
  },
  bar: {
    // Spelled out: StyleSheet.absoluteFillObject no longer exists in this React Native, and
    // spreading undefined left this view with no size at all.
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderRadius: STRETCH_FAB / 2,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 10,
  },
  words: {
    position: 'absolute',
    left: STRETCH_FAB + 8,
    right: 8,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leader: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: STRETCH_FAB,
    // Taller than the button: whatever the leader draws above the circle stays visible.
    alignItems: 'center',
    justifyContent: 'flex-end',
    elevation: 11,
  },
});
