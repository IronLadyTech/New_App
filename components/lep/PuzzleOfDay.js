import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Reanimated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import PuzzleArt from './PuzzleArt';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { puzzleIndexFor } from '../../constants/leadershipPuzzles';
import { GUEST_KINDS } from '../../constants/cms';
import { useGuestCms } from '../../hooks/useGuestCms';
import { puzzlesFromRows } from '../../utils/officePuzzles';
import { todayIsoIST } from '../../utils/lepDailyPractice';

const KEY = 'il.puzzles.v1';

/** "Why it matters, then how you do it, then what you do" */
const inWords = (steps) => steps.map((s, i) => (i ? s[0].toLowerCase() + s.slice(1) : s)).join(', then ');

/**
 * One office situation a day, built on an idea from a leadership book. A wrong pick says what it
 * costs; the right one shows the trick and one thing to try today. She can go on to the next.
 * The list comes from the CMS (Guest app > Office puzzles), or the built-in one.
 */
export default function PuzzleOfDay({ style }) {
  const rows = useGuestCms(GUEST_KINDS.OFFICE_PUZZLE, null);
  const list = useMemo(() => puzzlesFromRows(rows), [rows]);
  return <PuzzleCard list={list} style={style} />;
}

/** `preview` (CMS): shows the puzzle being written and saves nothing. */
export function PuzzleCard({ list, preview = false, style }) {
  // Hers from the first tap: the CMS list arriving late must not change the question under her.
  const [current, setCurrent] = useState(null);
  const [solved, setSolved] = useState([]);
  const [tried, setTried] = useState([]); // wrong picks, or the taps of an `order` puzzle
  const [note, setNote] = useState('');
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const shake = useSharedValue(0);
  const p = current || list[puzzleIndexFor(todayIsoIST(), list.length)];
  const inOrder = p.kind === 'order';

  useEffect(() => {
    if (preview) return;
    AsyncStorage.getItem(KEY)
      .then((v) => {
        const saved = JSON.parse(v || '[]');
        if (Array.isArray(saved)) setSolved((now) => [...new Set([...saved, ...now])]);
      })
      .catch(() => {});
  }, [preview]);

  const done = () => {
    setNote('');
    setOpen(true);
    if (preview || solved.includes(p.id)) return;
    const next = [...solved, p.id];
    setSolved(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  };
  const wrong = (why) => {
    setNote(why);
    if (!reduced) {
      shake.value = withSequence(
        withTiming(-7, { duration: 50 }),
        withTiming(6, { duration: 70 }),
        withTiming(-3, { duration: 60 }),
        withTiming(0, { duration: 60 })
      );
    }
  };
  const pick = (o) => {
    setCurrent(p);
    if (o.right) {
      done();
      return;
    }
    setTried((t) => (t.includes(o.t) ? t : [...t, o.t]));
    wrong(o.why);
  };
  const stuck = inOrder && tried.some((t, i) => t !== p.order[i]);
  const put = (name) => {
    if (tried.includes(name) || stuck) return;
    setCurrent(p);
    const next = [...tried, name];
    setTried(next);
    if (next.some((t, i) => t !== p.order[i])) wrong(p.oops);
    else if (next.length === p.order.length) done();
  };
  const clear = () => {
    setTried([]);
    setNote('');
  };
  const another = () => {
    // The next one she has not solved; once all are, simply the next in line.
    let n = (list.findIndex((x) => x.id === p.id) + 1) % list.length;
    for (let i = 0; i < list.length && solved.includes(list[n].id); i += 1) n = (n + 1) % list.length;
    setCurrent(list[n]);
    clear();
    setOpen(false);
  };
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const count = list.filter((x) => solved.includes(x.id)).length;

  return (
    <Reanimated.View style={[{ borderRadius: 28, backgroundColor: G.dark, padding: 20, overflow: 'hidden' }, style, move]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <ILText role="title" color={G.pink} accessibilityRole="header" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 26, lineHeight: 33 }}>
            One-minute office puzzle
          </ILText>
          <ILText role="bodySm" color="#DCE6EA" style={{ marginTop: 4, fontSize: 14, lineHeight: 20 }}>
            {count ? `${count} of ${list.length} solved` : 'What would you do? Ideas from leadership books'}
          </ILText>
        </View>
        <PuzzleArt name={p.art} size={96} />
      </View>

      <ILText role="label" color={G.pink} style={{ marginTop: 14, fontSize: 14, lineHeight: 19 }}>
        {p.topic}
      </ILText>
      <ILText role="title" color="#FFFFFF" style={{ marginTop: 4, fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 29 }}>
        {p.ask}
      </ILText>

      {open ? (
        <Answer p={p} reduced={reduced} onNext={another} />
      ) : (
        <View style={{ marginTop: 14 }}>
          {(inOrder ? p.show.map((t) => ({ t })) : p.options).map((o) => {
            const used = tried.includes(o.t);
            return (
              <Pressable
                key={o.t}
                onPress={() => (inOrder ? put(o.t) : pick(o))}
                disabled={used || stuck}
                accessibilityRole="button"
                accessibilityState={{ disabled: used || stuck }}
                style={{
                  minHeight: 52,
                  marginTop: 8,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderRadius: 18,
                  backgroundColor: used ? 'rgba(255,253,247,0.14)' : '#FFFDF7',
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <ILText role="label" color={used ? '#DCE6EA' : G.ink} style={{ flex: 1, fontSize: 16, lineHeight: 22 }}>
                  {o.t}
                </ILText>
                {used && inOrder ? (
                  <ILText role="label" color={G.pink} style={{ fontSize: 16 }}>
                    {tried.indexOf(o.t) + 1}
                  </ILText>
                ) : null}
                {used && !inOrder ? <MaterialIcons name="close" size={20} color={G.pink} /> : null}
              </Pressable>
            );
          })}
          {note ? (
            <ILText role="body" color={G.pink} accessibilityLiveRegion="polite" style={{ marginTop: 14, fontSize: 15, lineHeight: 22 }}>
              {note}
            </ILText>
          ) : null}
          {stuck ? (
            <Pressable
              onPress={clear}
              accessibilityRole="button"
              style={{ marginTop: 12, minHeight: 50, borderRadius: 25, borderWidth: 1.5, borderColor: '#FFFDF7', alignItems: 'center', justifyContent: 'center' }}
            >
              <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
                Start again
              </ILText>
            </Pressable>
          ) : null}
        </View>
      )}
    </Reanimated.View>
  );
}

function Answer({ p, reduced, onNext }) {
  return (
    <Reanimated.View entering={reduced ? undefined : FadeIn.duration(260)} style={{ marginTop: 16 }}>
      <View style={{ borderRadius: 20, backgroundColor: '#FFFDF7', padding: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <MaterialIcons name="check-circle" size={22} color="#1B7A4A" />
          <ILText role="label" color={G.ink} style={{ flex: 1, marginLeft: 8, fontSize: 16, lineHeight: 22 }}>
            {p.order ? inWords(p.order) : p.options.find((o) => o.right).t}
          </ILText>
        </View>
        <ILText role="body" color={G.ink} style={{ marginTop: 10, fontSize: 16, lineHeight: 24 }}>
          {p.trick}
        </ILText>
        <View style={{ marginTop: 14, borderRadius: 14, backgroundColor: G.pink, padding: 14 }}>
          <ILText role="label" color={G.ink} style={{ fontSize: 14, lineHeight: 19 }}>
            Try it today
          </ILText>
          <ILText role="body" color={G.ink} style={{ marginTop: 3, fontSize: 16, lineHeight: 23 }}>
            {p.today}
          </ILText>
        </View>
        {p.book ? (
          <ILText role="bodySm" color={G.body} style={{ marginTop: 12, fontSize: 13, lineHeight: 19 }}>
            Idea from {p.book}
          </ILText>
        ) : null}
      </View>
      <Pressable
        onPress={onNext}
        accessibilityRole="button"
        style={{ marginTop: 12, minHeight: 52, borderRadius: 26, backgroundColor: '#D3151C', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
      >
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
          Give me another
        </ILText>
        <MaterialIcons name="arrow-forward" size={20} color="#FFFFFF" style={{ marginLeft: 8 }} />
      </Pressable>
    </Reanimated.View>
  );
}
