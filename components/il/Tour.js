import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { BackHandler, Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import Reanimated, {
  Easing,
  FadeInDown,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Pressable from './Press';
import ILText from './ILText';
import { G } from '../../constants/guestTheme';
import { IL_FONTS } from '../../constants/ironLadyBrand';

/*
 * A guided tour: the page dims, a light moves from one part of the screen to the next, and the
 * IL Guide says what each part is for. Screens name their parts with useTourTarget('home.step')
 * and offer their tour with useTour(); the one TourHost in App.js draws it over everything.
 */
const FACE = require('../../assets/il/il-guide-face.jpg');
const APath = Reanimated.createAnimatedComponent(Path);
const seenKey = (id) => `il_tour_v1_${id}`;

const targets = new Map(); // name -> view
let scroller = null; // the page being toured: { by(dy), top() }
let tour = null; // { id, steps }
const listeners = new Set();
const setTour = (next) => {
  tour = next;
  listeners.forEach((fn) => fn());
};
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Ref for a part of the screen the tour can point at. Put it on a plain View (collapsable={false}). */
export function useTourTarget(name) {
  const mine = useRef(null);
  return useCallback(
    (view) => {
      if (view) {
        mine.current = view;
        targets.set(name, view);
      } else if (targets.get(name) === mine.current) {
        targets.delete(name);
      }
    },
    [name]
  );
}

/** A wrapper the tour can point at. */
export function TourTarget({ name, children, ...rest }) {
  return (
    <View ref={useTourTarget(name)} collapsable={false} {...rest}>
      {children}
    </View>
  );
}

/** Lets the tour bring a part of this page into view. api: { by(dy), top() } */
export function useTourScroller(api) {
  const focused = useIsFocused();
  const latest = useRef(api);
  latest.current = api;
  useEffect(() => {
    if (!focused) return undefined;
    const own = { by: (dy) => latest.current.by(dy), top: () => latest.current.top() };
    scroller = own;
    return () => {
      if (scroller === own) scroller = null;
    };
  }, [focused]);
}

/**
 * Offer a tour on this screen. It starts by itself the first time on this phone; the returned
 * function plays it again. steps: [{ target, title, body }]; no target = a word in the middle.
 */
export function useTour({ id, steps, ready = true }) {
  const focused = useIsFocused();
  const latest = useRef(steps);
  latest.current = steps;
  const start = useCallback(() => setTour({ id, steps: latest.current }), [id]);
  useEffect(() => {
    if (!focused || !ready) return undefined;
    let timer = null;
    let live = true;
    AsyncStorage.getItem(seenKey(id))
      .then((v) => {
        // After the opening animation of the page itself.
        if (live && v !== '1') timer = setTimeout(start, 2600);
      })
      .catch(() => {});
    return () => {
      live = false;
      clearTimeout(timer);
      if (tour?.id === id) setTour(null); // she left this screen (a notification, a link)
    };
  }, [focused, ready, id, start]);
  return start;
}

/** Play the tour of the screen in view again (from the help sheet or the profile). */
let replayHome = null;
export function useTourReplay(start) {
  useEffect(() => {
    replayHome = start;
    return () => {
      if (replayHome === start) replayHome = null;
    };
  }, [start]);
}
export function replayTour() {
  replayHome?.();
}

const measure = (view) =>
  new Promise((resolve) => {
    if (!view?.measureInWindow) return resolve(null);
    const t = setTimeout(() => resolve(null), 400);
    view.measureInWindow((x, y, w, h) => {
      clearTimeout(t);
      resolve(w > 0 && h > 0 ? { x, y, w, h } : null);
    });
    return undefined;
  });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function TourHost({ blocked }) {
  const now = useSyncExternalStore(subscribe, () => tour, () => null);
  if (!now || blocked) return null;
  return <Tour key={now.id} tour={now} />;
}

function Tour({ tour: { id, steps } }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const root = useRef(null);
  // Its own measured height: on some Android phones the window's leaves out the bar at the bottom.
  const [tall, setTall] = useState(height);
  const [at, setAt] = useState(0);
  const [place, setPlace] = useState(null); // { i, hole }
  const way = useRef(1);
  const x = useSharedValue(width / 2);
  const y = useSharedValue(height / 2);
  const w = useSharedValue(0);
  const h = useSharedValue(0);
  const pulse = useSharedValue(0);

  const close = useCallback(() => {
    AsyncStorage.setItem(seenKey(id), '1').catch(() => {});
    scroller?.top();
    setTour(null);
  }, [id]);
  const go = useCallback(
    (dir) => {
      way.current = dir;
      setAt((i) => {
        const next = i + dir;
        if (next < 0) return i;
        if (next >= steps.length) {
          setTimeout(close, 0);
          return i;
        }
        return next;
      });
    },
    [steps.length, close]
  );

  useEffect(() => {
    let live = true;
    const step = steps[at];
    (async () => {
      if (!step.target) {
        if (live) setPlace({ i: at, hole: null });
        return;
      }
      const fixed = /^(tab|fab)\./.test(step.target);
      if (/^header\./.test(step.target)) {
        scroller?.top();
        await wait(reduced ? 60 : 380);
      }
      let r = await measure(targets.get(step.target));
      if (r && !fixed && scroller) {
        const floor = height - insets.bottom - 110;
        const roof = insets.top + 70;
        const dy = r.y + r.h > floor ? r.y + r.h - floor : r.y < roof && !/^header\./.test(step.target) ? r.y - roof : 0;
        if (Math.abs(dy) > 4) {
          scroller.by(dy);
          await wait(460);
          r = await measure(targets.get(step.target));
        }
      }
      const base = (await measure(root.current)) || { x: 0, y: 0 };
      if (!live) return;
      // This part is not on her screen: on to the next one.
      if (!r) {
        go(way.current);
        return;
      }
      const pad = step.pad ?? 8;
      const left = Math.max(6, r.x - base.x - pad);
      const top = Math.max(6, r.y - base.y - pad);
      setPlace({
        i: at,
        hole: {
          x: left,
          y: top,
          w: Math.min(width - 6, r.x - base.x + r.w + pad) - left,
          h: Math.min(tall - 6, r.y - base.y + r.h + pad) - top,
        },
      });
    })();
    return () => {
      live = false;
    };
  }, [at, steps, width, height, tall, insets.top, insets.bottom, go, reduced]);

  useEffect(() => {
    if (!place) return;
    const hole = place.hole || { x: width / 2, y: height * 0.42, w: 0, h: 0 };
    const move = (v) => (reduced ? v : withTiming(v, { duration: 480, easing: Easing.inOut(Easing.cubic) }));
    x.value = move(hole.x);
    y.value = move(hole.y);
    w.value = move(hole.w);
    h.value = move(hole.h);
  }, [place, reduced, width, height, x, y, w, h]);
  useEffect(() => {
    if (reduced) return;
    pulse.value = withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0, { duration: 900 })), -1);
  }, [reduced, pulse]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (at > 0) go(-1);
      else close();
      return true;
    });
    return () => sub.remove();
  }, [at, go, close]);

  const dim = useAnimatedProps(() => ({ d: `M0 0H${width}V${tall}H0Z${box(x.value, y.value, w.value, h.value, 0)}` }));
  const ring = useAnimatedProps(() => ({
    d: w.value > 4 ? box(x.value, y.value, w.value, h.value, 2 + pulse.value * 5) : 'M0 0',
    strokeOpacity: 0.95 - pulse.value * 0.6,
  }));

  const shown = place ? steps[place.i] : null;
  const hole = place?.hole;
  // The words go where there is more room: under the light or over it.
  const below = hole ? height - (hole.y + hole.h) > hole.y : true;
  const spot = !hole
    ? { top: height * 0.3 }
    : below
      ? { top: Math.min(hole.y + hole.h + 18, height - 250 - insets.bottom) }
      : { bottom: Math.min(Math.max(tall - hole.y + 18, insets.bottom + 16), height - 260 - insets.top) };
  const last = place?.i === steps.length - 1;

  return (
    <View ref={root} onLayout={(e) => setTall(e.nativeEvent.layout.height || height)} collapsable={false} accessibilityViewIsModal style={styles.root}>
      <Svg width={width} height={tall} style={StyleSheet.absoluteFill}>
        <APath animatedProps={dim} fill="#04161D" fillOpacity={0.78} fillRule="evenodd" />
        <APath animatedProps={ring} fill="none" stroke="#FFFDF7" strokeWidth={2.5} />
      </Svg>
      {/* Taps outside the card do nothing, so a stray touch cannot open something mid-tour. */}
      <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} />
      {shown ? (
        <Reanimated.View key={place.i} entering={reduced ? undefined : FadeInDown.delay(180).duration(320)} style={[styles.card, spot]} accessibilityLiveRegion="polite">
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <Image source={FACE} style={styles.face} accessible={false} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26 }}>
                {shown.title}
              </ILText>
              <ILText role="body" color={G.body} style={{ marginTop: 4, fontSize: 15, lineHeight: 22 }}>
                {shown.body}
              </ILText>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            {last ? (
              <View style={{ flex: 1 }} />
            ) : (
              <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Skip the tour" style={styles.quiet}>
                <ILText role="label" color={G.meta} style={{ fontSize: 15, lineHeight: 20 }}>
                  Skip
                </ILText>
              </Pressable>
            )}
            <ILText role="bodySm" color={G.meta} align="center" style={{ flex: last ? 0 : 1, fontSize: 13, lineHeight: 18 }}>
              {last ? '' : `${place.i + 1} of ${steps.length}`}
            </ILText>
            {place.i > 0 ? (
              <Pressable onPress={() => go(-1)} accessibilityRole="button" accessibilityLabel="Back one step" style={styles.quiet}>
                <ILText role="label" color={G.ink} style={{ fontSize: 15, lineHeight: 20 }}>
                  Back
                </ILText>
              </Pressable>
            ) : null}
            <Pressable onPress={() => go(1)} accessibilityRole="button" style={styles.next}>
              <ILText role="label" color="#FFFFFF" style={{ fontSize: 15, lineHeight: 20 }}>
                {last ? 'Let’s begin' : place.i === 0 ? 'Show me' : 'Next'}
              </ILText>
            </Pressable>
          </View>
        </Reanimated.View>
      ) : null}
    </View>
  );
}

/** A rounded box as a path, grown by `g` on every side. */
function box(x, y, w, h, g) {
  'worklet';
  if (w < 1 || h < 1) return '';
  const l = x - g;
  const t = y - g;
  const r = x + w + g;
  const b = y + h + g;
  const k = Math.min(22 + g, (r - l) / 2, (b - t) / 2);
  return `M${l + k} ${t}H${r - k}A${k} ${k} 0 0 1 ${r} ${t + k}V${b - k}A${k} ${k} 0 0 1 ${r - k} ${b}H${l + k}A${k} ${k} 0 0 1 ${l} ${b - k}V${t + k}A${k} ${k} 0 0 1 ${l + k} ${t}Z`;
}

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 100, elevation: 100, overflow: 'hidden' },
  card: { position: 'absolute', left: 16, right: 16, maxWidth: 460, alignSelf: 'center', backgroundColor: '#FFFDF7', borderRadius: 24, padding: 18 },
  face: { width: 46, height: 46, borderRadius: 23 },
  quiet: { minHeight: 44, minWidth: 52, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  next: { minHeight: 44, marginLeft: 6, paddingHorizontal: 22, borderRadius: 22, backgroundColor: '#E52A2A', alignItems: 'center', justifyContent: 'center' },
});
