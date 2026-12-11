import { Dimensions, Keyboard, Platform, TextInput } from 'react-native';

/** Same keyboard shell on iPhone and Android for every course task screen. */
export function taskKeyboardAvoidingProps() {
  return {
    behavior: Platform.OS === 'ios' ? 'padding' : undefined,
    enabled: Platform.OS === 'ios',
  };
}

export function taskScrollKeyboardProps() {
  return {
    keyboardShouldPersistTaps: 'handled',
    keyboardDismissMode: 'on-drag',
    automaticallyAdjustKeyboardInsets: Platform.OS === 'android',
    // A task that fits on the screen must not move when she drags it: no rubber-band on
    // iPhone, no stretch on Android. A long task still scrolls normally.
    alwaysBounceVertical: false,
    overScrollMode: 'never',
  };
}

/**
 * Space under the last button on a task screen: the phone's own bottom inset, the keyboard
 * when it is open, and a little air. No room for the tab bar — CourseTask is a full-screen
 * route and the tab bar is not drawn there (components/il/ILTabBar.js, FULL_SCREEN), so the
 * ~116 points reserved for it showed as an empty band under every task.
 * `tabPad` is still accepted so callers don't change; it is ignored.
 */
// eslint-disable-next-line no-unused-vars
export function taskScrollBottomPad(insets, keyboardPad, tabPad) {
  return Math.max(insets?.bottom ?? 0, 8) + keyboardPad + 16;
}

/**
 * Scroll the task so the field she is typing in sits just above the keyboard (or, for a box
 * taller than the space left, so its top shows). Measured from the field itself: the old fixed
 * "+120" jump left fields low on the page under the iPhone keyboard and threw ones near the top
 * off screen. Call when the keyboard has finished opening, and on focus while it is already open.
 */
export function revealFocusedInput(scrollRef, scrollY, { topInset = 0, margin = 24 } = {}) {
  const input = TextInput.State?.currentlyFocusedInput?.();
  const scroll = scrollRef?.current;
  if (!input || !scroll || typeof input.measureInWindow !== 'function') return;
  input.measureInWindow((_x, y, _w, h) => {
    if (!Number.isFinite(y) || !Number.isFinite(h)) return;
    const kbTop = Keyboard.metrics?.()?.screenY ?? Dimensions.get('window').height;
    const bottom = kbTop - margin;
    const top = topInset + margin;
    let delta = 0;
    if (h > bottom - top) delta = y - top;
    else if (y + h > bottom) delta = y + h - bottom;
    else if (y < top) delta = y - top;
    if (Math.abs(delta) < 4) return;
    scroll.scrollTo({ y: Math.max(0, (scrollY?.current || 0) + delta), animated: true });
  });
}
