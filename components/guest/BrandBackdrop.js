import React, { memo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

/** Iron Lady's own mark, as an outline: a square with two opposite corners cut. `s` is its side. */
const mark = (x, y, s) => {
  const c = s * 0.3;
  return `M${x + c} ${y} H${x + s} V${y + s - c} L${x + s - c} ${y + s} H${x} V${y + c} Z`;
};

let made = 0; // gradients need their own ids when several are on one page

/** One colour deepening to another, soft light from a corner, and the brand mark in fine lines. */
export const BrandArt = memo(function BrandArt({ w, h, from, to, line = '#FFFFFF', light = '#FFFFFF' }) {
  const [id] = useState(() => `bb${(made += 1)}`);
  const s = Math.min(w * 0.92, 420);
  const x = w - s * 0.66;
  const y = h - s * 0.74;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id={`${id}a`} x1="0" y1="0" x2="0.35" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
        <RadialGradient id={`${id}b`} cx="0.9" cy="0.05" rx="0.95" ry="0.6" fx="0.9" fy="0.05">
          <Stop offset="0" stopColor={light} stopOpacity="0.16" />
          <Stop offset="1" stopColor={light} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width={w} height={h} fill={`url(#${id}a)`} />
      <Rect width={w} height={h} fill={`url(#${id}b)`} />
      {[0, 1, 2, 3].map((i) => {
        const d = i * s * 0.11;
        return <Path key={i} d={mark(x + d, y + d, s - d * 2)} fill={i === 3 ? line : 'none'} fillOpacity={0.05} stroke={line} strokeOpacity={0.1 + i * 0.03} strokeWidth={1.2} />;
      })}
    </Svg>
  );
});

const LOOKS = {
  dark: { from: '#174858', to: '#0B2A35' },
  pink: { from: '#FBE4E1', to: '#F3C9C6', line: '#C8161D', light: '#FFFFFF' },
  red: { from: '#D3151C', to: '#A20C13' },
};

/** Fills the section it is placed in (`Band look="dark"`). */
export default function BrandBackdrop({ look, radius = 36 }) {
  const [box, setBox] = useState(null);
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setBox((b) => (b && b.w === width && Math.abs(b.h - height) < 1 ? b : { w: width, h: height }));
      }}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', borderRadius: radius, backgroundColor: LOOKS[look].to }}
    >
      {box ? <BrandArt w={box.w} h={box.h} {...LOOKS[look]} /> : null}
    </View>
  );
}
