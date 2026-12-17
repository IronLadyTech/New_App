import React from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, { Extrapolation, interpolate, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import ILText from '../il/ILText';
import { Band, useBlockEntered } from '../il/RevealScroll';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

const SUVARNA = require('../../assets/il/suvarna-quote.webp');
const SHAPE = 874 / 1007; // its width over its height

/** Suvarna with the mic, and the line she is known for. Photo: the Masterclass banner of iamironlady.com. */
export default function SuvarnaQuote() {
  return (
    <Band>
      <Stage />
    </Band>
  );
}
SuvarnaQuote.isBand = true;

function Stage() {
  const { width } = useWindowDimensions();
  const W = Math.min(width - 40, 480);
  const H = Math.round(W * 0.94);
  const h = H * 0.95;
  const C = W * 0.86;
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  // She rises into the card while the circle opens behind her.
  const rise = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    const p = interpolate(entered.value, [40, 320], [0, 1], Extrapolation.CLAMP);
    return { transform: [{ translateY: (1 - p) * (1 - p) * 90 }] };
  });
  const open = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    return { transform: [{ scale: interpolate(entered.value, [40, 300], [0.5, 1], Extrapolation.CLAMP) }] };
  });
  return (
    <View style={{ width: W, alignSelf: 'center', borderRadius: 28, overflow: 'hidden', backgroundColor: G.dark, paddingBottom: 24 }}>
      <View style={{ width: W, height: H, overflow: 'hidden' }}>
        <Reanimated.View style={[{ position: 'absolute', left: (W - C) / 2, top: H * 0.1, width: C, height: C, borderRadius: C / 2, backgroundColor: G.pink }, open]} />
        <Reanimated.View style={[{ position: 'absolute', left: (W - h * SHAPE) / 2 + W * 0.02, bottom: 0, width: h * SHAPE, height: h }, rise]}>
          <Image source={SUVARNA} style={{ width: h * SHAPE, height: h }} accessibilityLabel="Suvarna Hegde speaking with a mic" />
        </Reanimated.View>
        <LinearGradient pointerEvents="none" colors={['rgba(17,55,68,0)', G.dark]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: H * 0.34 }} />
      </View>
      <View style={{ width: W, paddingHorizontal: 22, marginTop: -14 }}>
        <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 37 }}>
          “Leadership is not defined by the position you hold but by the courage to take the next bold step.”
        </ILText>
        <ILText role="label" color={G.pink} style={{ marginTop: 14, fontSize: 16, lineHeight: 22 }}>
          Suvarna Hegde
        </ILText>
        <ILText role="bodySm" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 20 }}>
          Founder & CEO, Iron Lady
        </ILText>
      </View>
    </View>
  );
}
