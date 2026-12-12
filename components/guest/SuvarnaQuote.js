import React from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, { Extrapolation, interpolate, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import ILText from '../il/ILText';
import { Band, useBlockEntered } from '../il/RevealScroll';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

const FLOOR = '#14100E'; // the dark of the hall she is speaking in

/** Suvarna on stage, and the line she is known for. */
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
  const H = Math.round(W * 0.98);
  const full = Math.round((W * 1024) / 764);
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const drift = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    return { transform: [{ translateY: interpolate(entered.value, [0, 900], [-18, 18], Extrapolation.CLAMP) }, { scale: 1.06 }] };
  });
  return (
    <View style={{ width: W, alignSelf: 'center', borderRadius: 28, overflow: 'hidden', backgroundColor: FLOOR, paddingBottom: 24 }}>
      <View style={{ width: W, height: H, overflow: 'hidden' }}>
        <Reanimated.View style={[{ position: 'absolute', top: -full * 0.17, width: W, height: full }, drift]}>
          <Image source={require('../../assets/il/suvarna-hero.jpg')} style={{ width: W, height: full }} resizeMode="cover" accessibilityLabel="Suvarna Hegde speaking on stage" />
        </Reanimated.View>
        <LinearGradient colors={['rgba(20,16,14,0)', FLOOR]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: H * 0.4 }} />
      </View>
      <View style={{ width: W, paddingHorizontal: 22, marginTop: -26 }}>
        <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 37 }}>
          “Leadership is not defined by the position you hold but by the courage to take the next bold step.”
        </ILText>
        <ILText role="label" color={G.pink} style={{ marginTop: 14, fontSize: 16, lineHeight: 22 }}>
          Suvarna Hegde
        </ILText>
        <ILText role="bodySm" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 20 }}>
          Co-Founder and CEO, Iron Lady
        </ILText>
      </View>
    </View>
  );
}
