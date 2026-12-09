import { Platform } from 'react-native';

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
