import React from 'react';
import { Image } from 'react-native';

const SIZES = {
  sm: { width: 72, height: 70 },
  md: { width: 96, height: 94 },
};

/** Skill India Digital mark — shown on the NSDC partner strip (white background). */
export default function NsdcLogoMark({ size = 'md' }) {
  const dim = SIZES[size] || SIZES.md;
  return (
    <Image
      source={require('../../assets/il/nsdc-logo.png')}
      style={dim}
      resizeMode="contain"
      accessible
      accessibilityLabel="Skill India Digital, National Skill Development Corporation"
    />
  );
}