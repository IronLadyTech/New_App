import React, { memo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Reanimated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { BrandArt } from './BrandBackdrop';

/** How far the lower half reaches up over her photo. */
export const EDGE = 54;

/** The lower half of a story: one soft curve over her photo, then her colour with the brand mark in it. */
function StoryScene({ tone, beat, width: w, height: h, style }) {
  const glow = useAnimatedStyle(() => ({ opacity: interpolate(beat.value, [0.2, 0.8], [0, 1], Extrapolation.CLAMP) }));
  const curve = `M0 ${h} V46 Q${w / 2} 2 ${w} 46 V${h} Z`;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', left: 0, width: w, height: h }, style]}>
      <Svg width={w} height={h} style={{ position: 'absolute' }}>
        <Path d={curve} fill={tone.bg} />
      </Svg>
      <Reanimated.View style={[{ position: 'absolute', top: 46, left: 0, right: 0, bottom: 0, overflow: 'hidden' }, glow]}>
        <BrandArt w={w} h={h - 46} from={tone.bg} to={tone.deep} line={tone.line} light={tone.bg} />
      </Reanimated.View>
    </View>
  );
}

export default memo(StoryScene);
