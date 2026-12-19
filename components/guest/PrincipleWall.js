import React, { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Reanimated, { Extrapolation, interpolate, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { useBlockEntered } from '../il/RevealScroll';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { LEP_PRINCIPLE_TITLES } from '../../constants/lepPrincipleWatch';

/** The ones she already practises in the Masterclass (its fourth theme is negotiation). */
const IN_MC = {
  1: 'Name the goal that scares you. Everything else lines up behind it. You do this in the Masterclass.',
  9: 'The picture of you in other people’s minds, built on your strengths. You start it in the Masterclass.',
  21: 'Ask for what you deserve, clearly and without apology. You practice it in the Masterclass.',
};
const FREE = 21; // the 60-second pitch drill is open to every guest

/**
 * All 27 principles on one wall, by their real names. The red ones are lit for
 * the Masterclass. She taps any of them to read it.
 */
export default function PrincipleWall({ onTry, onLep, lepPage, light, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 480);
  const cell = Math.floor((W - (light ? 0 : 24) - 8 * 4) / 9);
  const [at, setAt] = useState(FREE);
  const free = at === FREE && onTry;

  return (
    <View style={style}>
      <ILText
        role="title"
        color={light ? '#FFFFFF' : G.ink}
        accessibilityRole="header"
        style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 35, letterSpacing: -0.5 }}
      >
        {lepPage ? 'All 27 Principles, by Name' : '27 Principles Behind Every Result'}
      </ILText>
      <ILText role="bodySm" color={light ? '#FFFFFF' : G.body} style={{ marginTop: 6, fontSize: 16, lineHeight: 22 }}>
        The red ones open in the Masterclass. All 27 open in the Leadership Essentials Program. Tap any one.
      </ILText>
      <View style={{ width: W, alignSelf: 'center', marginTop: 16, backgroundColor: light ? 'transparent' : G.ink, borderRadius: 24, padding: light ? 0 : 12 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginRight: -4 }}>
          {Array.from({ length: 27 }, (_, i) => (
            <Window key={i} n={i + 1} w={cell} on={at === i + 1} lit={Boolean(IN_MC[i + 1])} onPress={() => setAt(i + 1)} />
          ))}
        </View>
        <View style={{ padding: light ? 0 : 8, paddingTop: 14, minHeight: free || !lepPage ? 196 : 130 }}>
          <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 31 }}>
            {LEP_PRINCIPLE_TITLES[at]}
          </ILText>
          <ILText role="body" color="rgba(255,255,255,0.86)" style={{ marginTop: 6, fontSize: 16, lineHeight: 22 }}>
            {IN_MC[at] || `Principle ${at} of 27. You learn it live in the Leadership Essentials Program, then practice it for four weeks.`}
          </ILText>
          {free || !lepPage ? (
            <Pressable
              onPress={free ? onTry : onLep}
              accessibilityRole="button"
              style={{
                alignSelf: 'flex-start',
                marginTop: 14,
                minHeight: 46,
                paddingHorizontal: 18,
                borderRadius: 23,
                backgroundColor: free ? '#D3151C' : 'transparent',
                borderWidth: free ? 0 : 1.5,
                borderColor: '#FFFFFF',
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <ILText role="label" color="#FFFFFF" style={{ flexShrink: 1, fontSize: 16, lineHeight: 20 }}>
                {free ? 'Try it free, 60 seconds' : 'See the Leadership Essentials Program'}
              </ILText>
              <MaterialIcons name="arrow-forward" size={17} color="#FFFFFF" style={{ marginLeft: 7 }} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function Window({ n, w, on, lit, onPress }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const at = 150 + ((n * 7) % 27) * 9; // the lights come on in no particular order
  const light = useAnimatedStyle(() =>
    reduced || !entered ? {} : { opacity: interpolate(entered.value, [at, at + 50], [0.12, 1], Extrapolation.CLAMP) }
  );
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`Principle ${n}, ${LEP_PRINCIPLE_TITLES[n]}`}
      style={{ width: w, height: Math.max(46, w * 1.4), marginRight: 4, marginBottom: 4 }}
    >
      <Reanimated.View
        style={[
          { flex: 1, borderRadius: 7, backgroundColor: on ? '#FFFFFF' : lit ? '#D3151C' : '#2A5B69', borderWidth: on && lit ? 4 : 0, borderColor: '#D3151C', alignItems: 'center', justifyContent: 'center' },
          light,
        ]}
      >
        <ILText role="label" color={on ? G.ink : '#FFFFFF'} maxFontSizeMultiplier={1} style={{ fontSize: 14, lineHeight: 19 }}>
          {n}
        </ILText>
      </Reanimated.View>
    </Pressable>
  );
}
