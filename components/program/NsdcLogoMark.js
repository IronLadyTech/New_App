import React from 'react';
import { Image } from 'react-native';

const SIZES = {
  sm: { width: 104, height: 40 },
  md: { width: 132, height: 48 },
};

/** Skill India Digital mark — shown on the NSDC partner strip (white background). */
export default function NsdcLogoMark({ size = 'md' }) {
  const dim = SIZES[size] || SIZES.md;
  return (
    <Image
      source={require('../../assets/il/nsdc-logo.png')}
      style={{ ...dim, resizeMode: 'contain' }}
      accessible
      accessibilityLabel="Skill India Digital, National Skill Development Corporation"
    />
  );
}