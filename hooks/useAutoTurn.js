import { useEffect, useRef } from 'react';
import { useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useReducedMotion } from 'react-native-reanimated';
import { useBlockEntered } from '../components/il/RevealScroll';

/**
 * Calls `turn` after `wait` ms, again and again as `step` changes. It rests while the page is not
 * on screen, while the block is scrolled out of sight, for a while after her own touch (call the
 * returned function), and always when she has asked for less motion.
 */
export default function useAutoTurn({ step, wait, turn, hold = 9000, on = true }) {
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const entered = useBlockEntered();
  const { height } = useWindowDimensions();
  const touched = useRef(0);
  const fn = useRef(turn);
  fn.current = turn;
  useEffect(() => {
    if (!on || !focused || reduced) return undefined;
    let due = Date.now() + wait;
    const t = setInterval(() => {
      const seen = !entered || (entered.value > 160 && entered.value < height + 420);
      // Out of sight: she gets the full time again when she comes back to it.
      if (!seen) due = Date.now() + wait;
      if (Date.now() < Math.max(due, touched.current + hold)) return;
      due = Date.now() + wait;
      fn.current();
    }, 400);
    return () => clearInterval(t);
  }, [step, wait, hold, on, focused, reduced, entered, height]);
  return () => {
    touched.current = Date.now();
  };
}
