import React, { useState } from 'react';
import { Image, View } from 'react-native';
import Reanimated, { FadeIn, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

// [spine, words on it]
const SPINES = [
  ['#C8161D', '#FFFFFF'],
  [G.teal, '#FFFFFF'],
  [G.pink, G.ink],
  [G.tealMid, '#FFFFFF'],
  ['#FFFDF7', G.ink],
  ['#8E0D13', '#FFFFFF'],
];

/** The podcast as a shelf of records lying on their sides: tap a spine and it slides out. */
export default function EpisodeShelf({ items, onOpen, style }) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(0);
  const slide = reduced ? undefined : LinearTransition.duration(280);
  return (
    <View style={style}>
      {items.map((e, i) => {
        const on = i === open;
        const [bg, ink] = SPINES[i % SPINES.length];
        const [name, field] = e.person.split(' · ');
        return (
          <Reanimated.View
            key={e.assetKey}
            layout={slide}
            style={{
              marginTop: i ? 5 : 0,
              // Records are never stacked perfectly straight.
              marginLeft: on ? 0 : [0, 10, 3, 14, 6, 0][i % 6],
              marginRight: on ? 0 : [12, 0, 9, 2, 0, 8][i % 6],
              borderRadius: on ? 24 : 12,
              overflow: 'hidden',
              backgroundColor: bg,
            }}
          >
            <Pressable
              onPress={() => setOpen(on ? -1 : i)}
              accessibilityRole="button"
              accessibilityState={{ expanded: on }}
              accessibilityLabel={`${name}. ${e.title}. ${e.min}`}
              style={{ minHeight: 62, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 9 }}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <ILText role="title" color={ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 18, lineHeight: 26 }}>
                  {name}
                </ILText>
                <ILText role="bodySm" color={ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 14, lineHeight: 18 }}>
                  {field ? field[0].toUpperCase() + field.slice(1) : 'Iron Lady Speaks'}
                </ILText>
              </View>
              <ILText role="label" color={ink} style={{ fontSize: 14, lineHeight: 19 }}>
                {e.min}
              </ILText>
            </Pressable>
            {on ? (
              <Reanimated.View entering={reduced ? undefined : FadeIn.duration(260)} style={{ paddingHorizontal: 8, paddingBottom: 8 }}>
                <View style={{ borderRadius: 16, overflow: 'hidden', aspectRatio: 16 / 9, backgroundColor: '#000000' }}>
                  <Image source={e.img} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" />
                </View>
                <ILText role="label" color={ink} style={{ marginTop: 12, marginHorizontal: 10, fontSize: 16, lineHeight: 24 }}>
                  {e.title}
                </ILText>
                {e.host ? (
                  <ILText role="bodySm" color={ink} style={{ marginTop: 4, marginHorizontal: 10, fontSize: 14, lineHeight: 19, opacity: 0.85 }}>
                    With {e.host}
                  </ILText>
                ) : null}
                <Pressable
                  onPress={() => onOpen(e)}
                  accessibilityRole="button"
                  style={{
                    margin: 8,
                    marginTop: 14,
                    minHeight: 52,
                    borderRadius: 26,
                    backgroundColor: ink === '#FFFFFF' ? '#FFFFFF' : '#D3151C',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons name="play-arrow" size={22} color={ink === '#FFFFFF' ? G.ink : '#FFFFFF'} />
                  <ILText role="label" color={ink === '#FFFFFF' ? G.ink : '#FFFFFF'} style={{ marginLeft: 5, fontSize: 16, lineHeight: 20 }}>
                    Play the episode
                  </ILText>
                </Pressable>
              </Reanimated.View>
            ) : null}
          </Reanimated.View>
        );
      })}
    </View>
  );
}
