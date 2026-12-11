import { Platform } from 'react-native';

/**
 * Whether screens she has left (a hidden tab, the screen under the one on top) are frozen.
 *
 * Android: yes. Frozen screens stop re-rendering on every data change, so the screen she is
 * on gets the JS thread, which weak Android phones need.
 *
 * iPhone: no. React hides a frozen screen with display:none, so going back to it lays out and
 * draws the whole screen again from scratch. The speed meter (11 Dec 2026) showed the tab bar on
 * Home ~50 ms after the tap while the old tab stayed on screen. iPhones have the JS headroom to
 * keep hidden screens live.
 */
export const FREEZE_HIDDEN_SCREENS = Platform.OS !== 'ios';
