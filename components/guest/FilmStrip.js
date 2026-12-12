import React from 'react';
import { Image, ScrollView, View, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { G } from '../../constants/guestTheme';

const Holes = ({ n, color = G.page }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 7 }}>
    {Array.from({ length: n }, (_, k) => (
      <View key={k} style={{ width: 13, height: 9, borderRadius: 2.5, backgroundColor: color }} />
    ))}
  </View>
);

/** Community videos as frames on one strip of film, laid a little crooked across the page. */
export default function FilmStrip({ items, onOpen, inset = 20, holes, style }) {
  const { width: screen } = useWindowDimensions();
  const w = Math.min(Math.round(screen * 0.78), 440);
  const h = Math.round((w * 9) / 16);
  return (
    <View style={[{ marginHorizontal: -inset - 12, paddingVertical: 16, transform: [{ rotate: '-2.2deg' }] }, style]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18 }} style={{ backgroundColor: G.ink }}>
        {items.map((v) => (
          <Pressable
            key={v.assetKey}
            onPress={() => onOpen(v)}
            pressFeedback={false}
            accessibilityRole="button"
            accessibilityLabel={`Play ${v.title}`}
            style={{ width: w + 14 }}
          >
            <Holes n={12} color={holes} />
            <View style={{ marginHorizontal: 7, borderRadius: 14, overflow: 'hidden', height: h, backgroundColor: '#000' }}>
              <Image source={v.img} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              <View
                style={{
                  position: 'absolute',
                  right: 12,
                  bottom: 12,
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: G.cta,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="play-arrow" size={26} color="#FFFFFF" />
              </View>
            </View>
            <ILText role="label" color="#FFFFFF" numberOfLines={2} style={{ marginTop: 10, marginHorizontal: 12, fontSize: 16, lineHeight: 20, minHeight: 40 }}>
              {v.title}
            </ILText>
            <Holes n={12} color={holes} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
