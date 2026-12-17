import React, { useEffect } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from '@react-navigation/native';
import Reanimated, {
  Easing,
  Extrapolation,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import ILLogoMark from './ILLogoMark';
import ILText from './ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';

const CLAMP = Extrapolation.CLAMP;
const ROUND = 4800; // one full turn of everything below
const SIZE = 34;

/**
 * The Iron Lady logo in the top bar, alive so she sees it can be opened: it floats, a red ring
 * spreads from it and a light crosses it. One clock on the UI thread, only while its page is on screen; still when she has asked for less motion.
 */
export default function LivingLogo() {
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduced || !focused) return undefined;
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: ROUND, easing: Easing.linear }), -1);
    return () => {
      cancelAnimation(t);
      t.value = 0;
    };
  }, [focused, reduced, t]);

  const float = useAnimatedStyle(() => ({
    transform: [
      { translateY: -3 * Math.sin(t.value * Math.PI * 4) },
      { rotateZ: `${4 * Math.sin(t.value * Math.PI * 2)}deg` },
      { scale: interpolate(t.value, [0, 0.05, 0.14, 0.2], [1, 1.12, 0.98, 1], CLAMP) },
    ],
  }));
  const ring = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.04, 0.05, 0.3], [0, 0, 1, 0], CLAMP),
    transform: [{ scale: interpolate(t.value, [0.04, 0.3], [0.95, 1.5], CLAMP) }],
  }));
  const shine = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(t.value, [0.42, 0.6], [-SIZE * 1.3, SIZE * 1.3], CLAMP) }, { rotateZ: '20deg' }],
  }));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width: SIZE, height: SIZE }}>
        <Reanimated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 10, borderWidth: 2, borderColor: '#FF5A60', opacity: 0 }, ring]} />
        <Reanimated.View style={[{ borderRadius: 8, overflow: 'hidden' }, float]}>
          <ILLogoMark size={SIZE} />
          <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', top: -10, left: 8, width: 16, height: SIZE + 20 }, { transform: [{ translateX: -SIZE * 1.3 }] }, shine]}>
            <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
          </Reanimated.View>
        </Reanimated.View>
      </View>
      <ILText role="title" color="#F5F2E8" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ marginLeft: 11, flexShrink: 0, fontFamily: IL_FONTS.display, fontSize: 16, lineHeight: 20 }}>
        {'Iron\u00A0Lady'}
      </ILText>
    </View>
  );
}
