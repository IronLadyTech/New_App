import { useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const WAIT_MS = 3000;
const key = (uid) => `@il_today_three_${uid || 'me'}`;

/**
 * Home's three for today. Each slot offers its options in order; the first still open is shown.
 * One-off work leaves its list once it is done, so what was offered today is remembered: a
 * finished one stays on Home with its tick until tomorrow instead of being replaced by more work.
 *
 * slots: [{ id, options: [{ key, title, meta, icon, label, daily, done, onPress }] }]
 * isDoneKey(key): whether a remembered one-off was finished today.
 */
export default function useTodayThree({ uid, today, slots, isDoneKey }) {
  const [log, setLog] = useState(null); // { day, shown: { slotId: [option without onPress] } }

  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(key(uid))
      .then((raw) => {
        const saved = raw ? JSON.parse(raw) : null;
        if (live) setLog(saved?.day === today ? saved : { day: today, shown: {} });
      })
      .catch(() => live && setLog({ day: today, shown: {} }));
    return () => {
      live = false;
    };
  }, [uid, today]);

  const picks = useMemo(() => {
    const used = new Set();
    const out = [];
    // What she finished today keeps its place before anything new is offered.
    const kept = slots.map((s) => {
      const past = (log?.shown?.[s.id] || []).find((p) => isDoneKey(p.key) && !used.has(p.key));
      if (past) used.add(past.key);
      return past ? { ...past, done: true } : null;
    });
    slots.forEach((s, i) => {
      let pick = kept[i];
      if (!pick) pick = s.options.find((o) => !used.has(o.key) && (o.daily || !o.done)) || null;
      if (!pick) return;
      used.add(pick.key);
      const live = s.options.find((o) => o.key === pick.key);
      out.push({ ...pick, slot: s.id, onPress: live?.onPress || pick.onPress });
    });
    return out;
  }, [slots, log, isDoneKey]);

  // Only what stayed on screen a moment counts as offered: while her saved work is still
  // loading, Home can briefly show something she finished days ago.
  const offered = picks.filter((p) => !p.daily && !p.done);
  const sign = offered.map((p) => `${p.slot}:${p.key}`).join('|');
  useEffect(() => {
    if (!log || !sign) return undefined;
    const t = setTimeout(() => {
      const shown = { ...log.shown };
      let changed = false;
      offered.forEach(({ slot, onPress, ...p }) => {
        const list = shown[slot] || [];
        if (list.some((x) => x.key === p.key)) return;
        shown[slot] = [...list, p].slice(-6);
        changed = true;
      });
      if (!changed) return;
      const next = { day: today, shown };
      setLog(next);
      AsyncStorage.setItem(key(uid), JSON.stringify(next)).catch(() => {});
    }, WAIT_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sign, log, today, uid]);

  return { picks, done: picks.filter((p) => p.done).length, total: picks.length };
}
