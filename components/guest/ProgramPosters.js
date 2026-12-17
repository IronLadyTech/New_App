import React from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Ellipse, G as Group, Path, Rect } from 'react-native-svg';
import Reanimated, { Extrapolation, interpolate, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { useBlockEntered } from '../il/RevealScroll';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { REGISTRATION_FEE } from '../../constants/programs';
import { womenFor } from '../../screens/guest/womenStories';

/**
 * The Masterclass and the three programs. `word` is written huge behind
 * the picture; `em` is how wide that word is, so it fills the poster on every phone.
 */
export const PROGRAM_LIST = [
  { id: 'mc', word: 'MC', em: 1.85, name: 'Masterclass', time: 'Two evenings, live and online', bg: '#1A5C66', art: '#134A53', wordColor: '#FFE9D2', ink: '#FFFFFF', cta: 'Explore the Masterclass', women: 'Meet the women who began here' },
  { id: 'lep', word: 'LEP', em: 1.98, name: 'Leadership Essentials Program', time: 'One month, starts every Saturday', bg: '#C8161D', art: '#AE1017', wordColor: G.pink, ink: '#FFFFFF', cta: 'Explore LEP', women: 'Meet the women it transformed' },
  { id: '100bm', word: '100BM', em: 3.5, name: '100 Board Members', time: 'Six months, online', bg: G.pink, art: '#F0BDBA', wordColor: '#C8161D', ink: G.ink, cta: 'Explore 100BM', women: 'Meet the women at the table' },
  { id: 'mbw', word: 'MBW', em: 2.85, name: 'Master of Business Warfare', time: 'One year, by application', bg: G.teal, art: '#1A4F5E', wordColor: G.page, ink: '#FFFFFF', cta: 'Explore MBW', women: 'Meet the women who made the leap' },
];

/** "₹2,999": what she pays to register. Null for the Masterclass, which has its own offer. */
export function registrationFee(id) {
  const n = REGISTRATION_FEE[id];
  return n ? `₹${String(n).replace(/\B(?=(\d{3})+$)/g, ',')}` : null;
}

/**
 * One program as a poster: its name huge, the picture of what it is in front, and what
 * it costs to register. The name slides and the picture rises as the poster scrolls in (UI
 * thread; reduced motion shows it still).
 */
export default function ProgramPoster({ p, price, priceLabel = 'Book Your Seat', onOpen, onWomen, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 460);
  const artH = Math.round(W * 1.3);
  const count = womenFor(`p:${p.id}`).length;
  const size = Math.min((W - 30) / p.em, 176);
  const wordTop = 46 + (176 - size) * 0.42;
  const under = wordTop + size * 1.12; // where the name ends: the picture starts below it
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const word = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    return { transform: [{ translateX: interpolate(entered.value, [80, 460], [90, 0], Extrapolation.CLAMP) }] };
  });
  const rise = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    return { transform: [{ translateY: interpolate(entered.value, [140, 520], [70, 0], Extrapolation.CLAMP) }] };
  });

  return (
    <View style={[{ width: W, alignSelf: 'center', borderRadius: 28, overflow: 'hidden', backgroundColor: p.bg }, style]}>
      <Pressable
        onPress={() => onOpen(p.id)}
        pressFeedback={false}
        accessibilityRole="button"
        accessibilityLabel={`${p.name}. ${p.time}. ${price ? `${priceLabel} ${price}. ` : ''}${p.cta}`}
        style={{ width: W, height: artH, overflow: 'hidden' }}
      >
        {p.id === 'lep' ? (
          // Her voice, going out from the microphone
          <Svg width={W} height={artH} style={{ position: 'absolute', top: 0, left: 0 }}>
            {[0.62, 0.46, 0.31].map((r, i) => (
              <Circle key={r} cx={W * 0.56} cy={artH * 0.68} r={W * r} fill={i % 2 ? p.bg : p.art} />
            ))}
          </Svg>
        ) : null}
        <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
          <ILText role="label" color={p.ink} maxFontSizeMultiplier={1.1} style={{ fontSize: W < 310 ? 15 : 18, lineHeight: W < 310 ? 21 : 25 }}>
            {p.name}
          </ILText>
          <ILText role="bodySm" color={p.ink} maxFontSizeMultiplier={1.1} style={{ marginTop: 1, fontSize: W < 310 ? 14 : 16, lineHeight: W < 310 ? 19 : 21 }}>
            {p.time}
          </ILText>
        </View>
        <Reanimated.View style={[{ position: 'absolute', top: wordTop, left: 0, right: -60, paddingLeft: 16 }, word]}>
          <ILText
            role="display"
            color={p.wordColor}
            numberOfLines={1}
            maxFontSizeMultiplier={1}
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: size, lineHeight: size * 1.3, letterSpacing: -size * 0.035 }}
          >
            {p.word}
          </ILText>
        </Reanimated.View>
        <Scene id={p.id} w={W} h={artH} color={p.art} rise={rise} room={artH * 0.965 - under - 6} />
      </Pressable>

      <View style={{ backgroundColor: '#FFFDF7', paddingHorizontal: 18, paddingTop: 14, paddingBottom: count > 1 ? 6 : 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <ILText role="bodySm" color={G.ink} maxFontSizeMultiplier={1.1} style={{ fontSize: 16, lineHeight: 20 }}>
              {priceLabel}
            </ILText>
            {price ? (
              <ILText role="title" color={G.ink} numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 40, letterSpacing: -0.8 }}>
                {price}
              </ILText>
            ) : null}
          </View>
          <Pressable
            onPress={() => onOpen(p.id)}
            accessibilityRole="button"
            accessibilityLabel={p.cta}
            style={{ minHeight: 54, paddingLeft: 22, paddingRight: 18, borderRadius: 27, backgroundColor: '#D3151C', flexDirection: 'row', alignItems: 'center' }}
          >
            <ILText role="label" color="#FFFFFF" maxFontSizeMultiplier={1.1} style={{ fontSize: 16, lineHeight: 21 }}>
              Explore
            </ILText>
            <MaterialIcons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
          </Pressable>
        </View>
        {count > 1 ? (
          <Pressable onPress={() => onWomen(p.id)} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
            <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 20, textDecorationLine: 'underline' }}>
              {p.women}
            </ILText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

// x and width out of 100 across, height out of 100 up
const ROOFS = [[0, 12, 20], [12, 9, 31], [21, 13, 15], [34, 10, 37], [44, 12, 24], [56, 9, 42], [65, 12, 18], [77, 10, 33], [87, 13, 23]];

/** What each program is, in one picture: an evening, her voice, a chair at the board, a queen. */
function Scene({ id, w, h, color, rise, room }) {
  const box = { position: 'absolute', top: 0, left: 0 };
  const low = { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' };
  if (id === 'mc') {
    return (
      <>
        <Reanimated.View style={[low, { bottom: h * 0.07 }, rise]}>
          <View style={{ width: w * 0.46, height: w * 0.46, borderRadius: w * 0.23, backgroundColor: '#F2A65A' }} />
        </Reanimated.View>
        <Svg width={w} height={h} style={box}>
          {ROOFS.map(([x, rw, rh]) => (
            <Rect key={x} x={(w * x) / 100} y={h - (h * rh) / 100} width={(w * rw) / 100 + 1} height={(h * rh) / 100} fill="#0B2C36" />
          ))}
          {ROOFS.flatMap(([x, rw, rh], b) =>
            Array.from({ length: Math.floor(rh / 5.4) }, (_, r) =>
              [0.2, 0.58].map((c, k) =>
                (b * 3 + r * 5 + k * 2) % 4 ? (
                  <Rect key={`${b}-${r}-${k}`} x={(w * (x + rw * c)) / 100} y={h - (h * rh) / 100 + 10 + r * 19} width={(w * rw * 0.2) / 100} height={9} rx={1.5} fill="#FFD28C" />
                ) : null
              )
            )
          )}
        </Svg>
      </>
    );
  }
  if (id === 'lep') {
    const micH = Math.min(h * 0.6, room);
    return (
      <>
        <Reanimated.View style={[low, { bottom: h * 0.035 }, rise]}>
          <Image source={require('../../assets/il/stories/table/mic.webp')} style={{ height: micH, width: micH * 0.463 }} resizeMode="contain" />
        </Reanimated.View>
      </>
    );
  }
  if (id === '100bm') {
    const chairH = Math.min(h * 0.6, room);
    return (
      <>
        <Svg width={w} height={h} style={box}>
          <Ellipse cx={w / 2} cy={h * 1.04} rx={w * 0.8} ry={h * 0.24} fill={color} />
        </Svg>
        <Reanimated.View style={[low, { bottom: h * 0.035 }, rise]}>
          <Image source={require('../../assets/il/stories/table/chair-teal.webp')} style={{ height: chairH, width: chairH * 0.684 }} resizeMode="contain" />
        </Reanimated.View>
      </>
    );
  }
  const q = Math.min(h * 0.56, room);
  const rows = [0.8, 0.86, 0.925, 1];
  const at = (c, y) => w / 2 + (c - 4) * (w / 6.4) * (0.72 + ((y - 0.8) / 0.2) * 0.5);
  return (
    <>
      <Svg width={w} height={h} style={box}>
        {Array.from({ length: 24 }, (_, i) => {
          const r = Math.floor(i / 8);
          const c = i % 8;
          const a = rows[r];
          const b = rows[r + 1];
          return <Path key={i} d={`M${at(c, a)} ${a * h} L${at(c + 1, a)} ${a * h} L${at(c + 1, b)} ${b * h} L${at(c, b)} ${b * h} Z`} fill={(c + r) % 2 ? '#2A6673' : '#0B2730'} />;
        })}
      </Svg>
      <Reanimated.View style={[low, { bottom: h * 0.045, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' }, rise]}>
        <Image source={require('../../assets/il/stories/chess/knight.webp')} style={{ height: q * 0.74, width: q * 0.74 * (320 / 692), marginRight: -6 }} resizeMode="contain" />
        <Image source={require('../../assets/il/stories/chess/queen.webp')} style={{ height: q, width: q * (320 / 692) }} resizeMode="contain" />
        <Image source={require('../../assets/il/stories/chess/rook.webp')} style={{ height: q * 0.74, width: q * 0.74 * (320 / 692), marginLeft: -6 }} resizeMode="contain" />
      </Reanimated.View>
    </>
  );
}
