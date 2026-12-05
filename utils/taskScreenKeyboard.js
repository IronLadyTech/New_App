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
  };
}

export function taskScrollBottomPad(insets, keyboardPad, tabPad) {
  return (
    tabPad +
    Math.max(insets?.bottom ?? 0, 8) +
    keyboardPad +
    (Platform.OS === 'android' ? 48 : 24)
  );
}