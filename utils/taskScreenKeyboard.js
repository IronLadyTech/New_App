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

export function taskScrollBottomPad(insets, keyboardPad, tabPad) {
  return (
    tabPad +
    Math.max(insets?.bottom ?? 0, 8) +
    keyboardPad +
    // Just enough air under the last button once it clears the tab bar. It was 48 on Android,
    // so even a short task scrolled into an empty band below "Edit and resubmit".
    16
  );
}