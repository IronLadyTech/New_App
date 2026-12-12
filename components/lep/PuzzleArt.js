import React from 'react';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';

const R = '#C8161D';
const P = '#F8D6D4';
const C = '#FFFDF7';
const T = '#113744';
const M = '#3D8F9A';

/** One small drawing per puzzle, in brand colours. */
const ART = {
  orange: (
    <>
      <Circle cx={60} cy={66} r={42} fill="#F08A24" />
      <Path d="M60 24 C62 12 74 8 86 12 C82 24 72 28 60 24z" fill={M} />
      <Path d="M60 24 L60 108" stroke={C} strokeWidth={4} strokeDasharray="7 7" />
    </>
  ),
  pen: (
    <>
      <Rect x={18} y={22} width={58} height={78} rx={7} fill={R} />
      <Rect x={18} y={22} width={12} height={78} rx={5} fill="#8E0D13" />
      <Rect x={40} y={38} width={26} height={14} rx={3} fill={C} />
      <Path d="M92 18 L106 26 L72 92 L58 102 L60 85z" fill={P} />
      <Path d="M60 85 L72 92 L58 102z" fill={C} />
    </>
  ),
  march: (
    <>
      <Path d="M8 102 L46 42 L66 70 L84 30 L114 102z" fill={M} />
      <Path d="M46 42 L56 56 L46 62 L37 56z M84 30 L94 52 L84 48 L76 48z" fill={C} />
      {[14, 32, 50, 68, 86, 104].map((x) => (
        <Circle key={x} cx={x} cy={102} r={5} fill={R} />
      ))}
    </>
  ),
  clock: (
    <>
      <Circle cx={60} cy={62} r={46} fill={C} />
      <Path d="M60 62 V16 A46 46 0 0 1 60 108z" fill={R} />
      <Path d="M60 62 V30 M60 62 L84 74" stroke={T} strokeWidth={6} strokeLinecap="round" />
      <Circle cx={60} cy={62} r={6} fill={T} />
    </>
  ),
  ladder: (
    <>
      <Path d="M36 110 L48 14 M84 110 L72 14" stroke={P} strokeWidth={7} strokeLinecap="round" />
      {[34, 56, 78, 100].map((y, i) => (
        <Line key={y} x1={45 - i * 3} x2={75 + i * 3} y1={y} y2={y} stroke={P} strokeWidth={7} />
      ))}
      <Circle cx={60} cy={18} r={13} fill={R} />
      <Circle cx={60} cy={103} r={9} fill={R} />
    </>
  ),
  page: (
    <>
      <Rect x={14} y={24} width={92} height={62} rx={8} fill={C} />
      <Path d="M28 72 V58 M46 72 V46 M64 72 V52" stroke={M} strokeWidth={10} />
      <Circle cx={88} cy={44} r={15} fill={R} />
      <Path d="M82 38 L94 50 M94 38 L82 50" stroke={C} strokeWidth={4} strokeLinecap="round" />
      <Path d="M60 86 V106 M42 108 H78" stroke={P} strokeWidth={6} strokeLinecap="round" />
    </>
  ),
  candle: (
    <>
      <Rect x={28} y={84} width={64} height={24} rx={4} fill={R} />
      <Rect x={48} y={38} width={24} height={48} rx={4} fill={C} />
      <Path d="M60 8 C74 24 70 36 60 36 C50 36 46 24 60 8z" fill="#F5B83D" />
      <Circle cx={38} cy={96} r={3.5} fill={C} />
      <Circle cx={82} cy={96} r={3.5} fill={C} />
    </>
  ),
  circle: (
    <>
      <Circle cx={60} cy={62} r={48} fill="none" stroke={P} strokeWidth={4} strokeDasharray="8 8" />
      <Circle cx={60} cy={62} r={26} fill={R} />
      <Path d="M50 62 L58 70 L72 54" stroke={C} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  rings: (
    <>
      <Circle cx={60} cy={62} r={48} fill={M} />
      <Circle cx={60} cy={62} r={32} fill={P} />
      <Circle cx={60} cy={62} r={16} fill={R} />
    </>
  ),
  talk: (
    <>
      <Path d="M12 22 h62 a10 10 0 0 1 10 10 v26 a10 10 0 0 1 -10 10 H38 L22 82 V68 h-10 a8 8 0 0 1 -8 -8 V32 a10 10 0 0 1 8 -10z" fill={C} />
      <Path d="M112 52 v34 a8 8 0 0 1 -8 8 h-4 v14 L84 94 H56 a8 8 0 0 1 -8 -8 V76 h30 a14 14 0 0 0 14 -14 V44 h12 a8 8 0 0 1 8 8z" fill={R} />
      <Circle cx={26} cy={45} r={5} fill={T} />
      <Circle cx={44} cy={45} r={5} fill={T} />
      <Circle cx={62} cy={45} r={5} fill={T} />
    </>
  ),
};

export default function PuzzleArt({ name, size = 104 }) {
  if (!ART[name]) return null;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      {ART[name]}
    </Svg>
  );
}

const PEBBLES_OVER = [[34, 72], [84, 66], [60, 104], [38, 50], [82, 50], [59, 82]];
const PEBBLES_ALONE = [[36, 100], [52, 101], [68, 100], [84, 101], [44, 87], [76, 87]];

/** The jar fills as she taps: rocks, then pebbles, then sand. */
export function Jar({ layers, size = 104 }) {
  const has = (n) => layers.includes(n);
  const rocks = has('Rocks');
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      {has('Sand') ? (
        <Path
          d={rocks ? 'M25 44 h70 v56 a9 9 0 0 1 -9 9 h-52 a9 9 0 0 1 -9 -9z' : 'M25 76 h70 v24 a9 9 0 0 1 -9 9 h-52 a9 9 0 0 1 -9 -9z'}
          fill="#E9C583"
        />
      ) : null}
      {rocks ? (
        <>
          <Ellipse cx={43} cy={92} rx={16} ry={14} fill={R} />
          <Ellipse cx={76} cy={90} rx={17} ry={16} fill="#8E0D13" />
          <Ellipse cx={58} cy={64} rx={18} ry={14} fill={R} />
        </>
      ) : null}
      {has('Pebbles')
        ? (rocks ? PEBBLES_OVER : PEBBLES_ALONE).map(([cx, cy]) => <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={7} fill={M} />)
        : null}
      <Rect x={34} y={6} width={52} height={12} rx={5} fill={P} />
      <Path
        d="M36 18 h48 c4 8 14 10 14 24 v58 a12 12 0 0 1 -12 12 h-52 a12 12 0 0 1 -12 -12 v-58 c0 -14 10 -16 14 -24z"
        fill="none"
        stroke={P}
        strokeWidth={3.5}
      />
    </Svg>
  );
}
