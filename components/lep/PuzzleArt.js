import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

const R = '#C8161D';
const P = '#F8D6D4';
const C = '#FFFDF7';
const T = '#113744';
const M = '#3D8F9A';

/** One small drawing per puzzle, in brand colours. */
const ART = {
  bulb: (
    <>
      <Path d="M60 12 a34 34 0 0 1 20 61 c-5 4 -6 8 -6 13 H46 c0 -5 -1 -9 -6 -13 a34 34 0 0 1 20 -61z" fill="#F5B83D" />
      <Path d="M52 82 V58 L60 64 L68 58 V82" stroke={C} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Rect x={46} y={90} width={28} height={8} rx={4} fill={P} />
      <Rect x={50} y={101} width={20} height={8} rx={4} fill={R} />
    </>
  ),
  people: (
    <>
      <Circle cx={30} cy={48} r={13} fill={M} />
      <Path d="M8 100 V84 a18 18 0 0 1 18 -18 h14 v34z" fill={M} />
      <Circle cx={90} cy={48} r={13} fill={P} />
      <Path d="M112 100 V84 a18 18 0 0 0 -18 -18 H80 v34z" fill={P} />
      <Circle cx={60} cy={34} r={16} fill={R} />
      <Path d="M34 106 V80 a22 22 0 0 1 22 -22 h8 a22 22 0 0 1 22 22 v26z" fill={R} />
    </>
  ),
  table: (
    <>
      {[[30, 24], [60, 18], [90, 24], [30, 100], [60, 106], [90, 100]].map(([x, y], i) => (
        <Circle key={x + y} cx={x} cy={y} r={10} fill={i === 1 ? R : P} />
      ))}
      <Rect x={10} y={40} width={100} height={44} rx={22} fill={C} />
      <Rect x={50} y={50} width={20} height={25} rx={3} fill={M} />
    </>
  ),
  bridge: (
    <>
      <Rect x={6} y={58} width={22} height={50} rx={3} fill={M} />
      <Rect x={92} y={58} width={22} height={50} rx={3} fill={M} />
      <Path d="M20 62 Q60 6 100 62" stroke={P} strokeWidth={6} fill="none" />
      <Path d="M40 60 V41 M60 60 V35 M80 60 V41" stroke={P} strokeWidth={4} />
      <Rect x={4} y={58} width={112} height={11} rx={4} fill={R} />
    </>
  ),
  umbrella: (
    <>
      <Path d="M60 22 V92 a11 11 0 0 1 -22 0" stroke={P} strokeWidth={6} fill="none" strokeLinecap="round" />
      <Path d="M10 66 a50 48 0 0 1 100 0 q-8 -9 -17 0 q-8 -9 -16 0 q-9 -9 -17 0 q-8 -9 -17 0 q-8 -9 -16 0 q-9 -9 -17 0z" fill={R} />
      <Path d="M82 84 l-5 13 M100 80 l-5 13" stroke={M} strokeWidth={5} strokeLinecap="round" />
    </>
  ),
  steps: (
    <>
      <Path d="M10 108 V88 H35 V68 H60 V48 H85 V28 H110 V108z" fill={M} />
      <Path d="M14 66 L64 22" stroke={P} strokeWidth={6} strokeLinecap="round" />
      <Path d="M46 18 H68 V40" stroke={P} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={97} cy={15} r={10} fill={R} />
    </>
  ),
  star: (
    <>
      <Path d="M60 10 L75 43 L111 47 L84 71 L92 107 L60 89 L28 107 L36 71 L9 47 L45 43z" fill="#F5B83D" />
      <Path d="M60 10 L54 38 L66 52 L54 68 L60 89" stroke={T} strokeWidth={5} fill="none" strokeLinejoin="round" />
    </>
  ),
  bars: (
    <>
      <Path d="M22 104 V74 M46 104 V50 M70 104 V62 M94 104 V30" stroke={P} strokeWidth={15} />
      <Circle cx={68} cy={58} r={24} fill="rgba(255,253,247,0.35)" stroke={R} strokeWidth={7} />
      <Path d="M86 76 L106 98" stroke={R} strokeWidth={10} strokeLinecap="round" />
    </>
  ),
  calendar: (
    <>
      <Rect x={14} y={22} width={92} height={86} rx={10} fill={C} />
      <Path d="M14 46 V32 a10 10 0 0 1 10 -10 H96 a10 10 0 0 1 10 10 V46z" fill={R} />
      <Path d="M38 12 V30 M82 12 V30" stroke={P} strokeWidth={7} strokeLinecap="round" />
      <Rect x={26} y={56} width={42} height={40} rx={5} fill={R} />
      <Rect x={74} y={56} width={21} height={18} rx={4} fill={M} />
      <Rect x={74} y={78} width={21} height={18} rx={4} fill={P} />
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

/** The drawings CX can pick from in the CMS. */
export const PUZZLE_ART = [
  { value: 'table', label: 'Meeting table' },
  { value: 'people', label: 'Team' },
  { value: 'talk', label: 'Conversation' },
  { value: 'bulb', label: 'Idea' },
  { value: 'ladder', label: 'Career ladder' },
  { value: 'steps', label: 'Steps up' },
  { value: 'bars', label: 'Numbers under a magnifier' },
  { value: 'page', label: 'Slide with a mistake' },
  { value: 'clock', label: 'Deadline clock' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'bridge', label: 'Bridge between teams' },
  { value: 'umbrella', label: 'Safe umbrella' },
  { value: 'star', label: 'Cracked star' },
  { value: 'circle', label: 'Focus circle' },
  { value: 'rings', label: 'Target' },
];

export default function PuzzleArt({ name, size = 104 }) {
  if (!ART[name]) return null;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      {ART[name]}
    </Svg>
  );
}
