import React from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Reanimated, { Extrapolation, interpolate, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import ILText from '../il/ILText';
import { useBlockEntered } from '../il/RevealScroll';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { COURSE_FEE, REGISTRATION_FEE } from '../../constants/programs';

// Each program's own picture stands on its fee. `r` is the picture's width over its height.
const LOOK = {
  lep: { bg: '#C8161D', ink: '#FFFFFF', img: require('../../assets/il/stories/table/mic.webp'), r: 0.463, line: 'A month that stays with you.' },
  '100bm': { bg: G.pink, ink: G.ink, img: require('../../assets/il/stories/table/chair-teal.webp'), r: 0.684, line: 'Six months to your chair.' },
  mbw: { bg: G.teal, ink: '#FFFFFF', img: require('../../assets/il/stories/chess/queen.webp'), r: 320 / 692, line: 'One year to own the board.' },
};

/** 190000 → "₹1,90,000" (Indian grouping). */
function rupees(n) {
  const t = String(n);
  return `₹${t.length > 3 ? `${t.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${t.slice(-3)}` : t}`;
}

/**
 * The whole course fee as a pass, with the program's own picture standing on it. The stub is the
 * part that books her seat; it tears off a little as she scrolls, and the picture rises.
 */
export default function CourseFee({ id }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width - 40, 480);
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const look = LOOK[id];
  const seat = rupees(REGISTRATION_FEE[id]);
  const fee = rupees(COURSE_FEE[id]);
  const small = W < 310;
  const tall = small ? 150 : 182;
  const rise = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    const p = interpolate(entered.value, [120, 380], [0, 1], Extrapolation.CLAMP);
    return { transform: [{ translateY: (1 - p) * 90 }, { rotateZ: `${(1 - p) * 10}deg` }] };
  });
  const tear = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    const p = interpolate(entered.value, [300, 520], [0, 1], Extrapolation.CLAMP);
    return { transform: [{ translateY: p * 7 }, { rotateZ: `${p * -1.6}deg` }] };
  });
  const dot = { position: 'absolute', top: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: G.page };
  return (
    <View
      accessible
      accessibilityLabel={`Course fee ${fee}. It includes the ${seat} registration that books your seat.`}
      style={{ width: W, alignSelf: 'center', paddingTop: 36, paddingBottom: 10 }}
    >
      <View>
        <View style={{ minHeight: 150, justifyContent: 'center', backgroundColor: look.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingLeft: 22, paddingRight: tall * look.r + 20, paddingVertical: 20 }}>
          <ILText role="label" color={look.ink} style={{ fontSize: 16, lineHeight: 22 }}>
            Course Fee
          </ILText>
          <ILText role="title" color={look.ink} numberOfLines={1} maxFontSizeMultiplier={1} style={{ marginTop: 2, marginRight: -30, fontFamily: IL_FONTS.displayBold, fontSize: small ? 32 : 40, lineHeight: small ? 43 : 53, letterSpacing: -1.2 }}>
            {fee}
          </ILText>
          <ILText role="body" color={look.ink} style={{ marginTop: 2, fontSize: 16, lineHeight: 22 }}>
            {look.line}
          </ILText>
        </View>
        {/* Its head stands clear above the pass; its foot is on the tear line. */}
        <View pointerEvents="none" style={{ position: 'absolute', right: 12, top: -36, bottom: 4, width: tall * look.r + 8, overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'center' }}>
          <Reanimated.View style={rise}>
            <Image source={look.img} style={{ height: tall, width: tall * look.r }} resizeMode="contain" />
          </Reanimated.View>
        </View>
      </View>
      <Reanimated.View style={[{ transformOrigin: 'left top' }, tear]}>
        <View style={{ backgroundColor: '#FFFDF7', borderBottomLeftRadius: 26, borderBottomRightRadius: 26, paddingHorizontal: 22, paddingTop: 20, paddingBottom: 20, flexDirection: 'row', alignItems: 'center' }}>
          <ILText role="title" color="#C8161D" maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 26, lineHeight: 35, letterSpacing: -0.6 }}>
            {seat}
          </ILText>
          <ILText role="label" color={G.ink} style={{ flex: 1, marginLeft: 14, fontSize: 15, lineHeight: 21 }}>
            registration, included. It books your seat.
          </ILText>
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 18, right: 18, borderTopWidth: 2, borderStyle: 'dashed', borderColor: G.dash }} />
          <View pointerEvents="none" style={[dot, { left: -11 }]} />
          <View pointerEvents="none" style={[dot, { right: -11 }]} />
        </View>
      </Reanimated.View>
    </View>
  );
}
