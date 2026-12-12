import React from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { videoLength } from '../../constants/videoDurations';
import { SEATS } from './TopTable';

// [paper, words]
const PAPERS = [
  ['#C8161D', '#FFFFFF'],
  [G.teal, '#FFFFFF'],
  [G.pink, G.ink],
  [G.tealMid, '#FFFFFF'],
  ['#FFFDF7', G.ink],
];

/** The C-suite talks as posters on a wall: her idea in big type, and her standing under it. */
export default function SpeakerPosters({ items, onOpen, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 520);
  const w = (W - 12) / 2;
  const h = Math.round(Math.max(300, w * 1.86));
  const column = (from) => items.map((item, i) => ({ item, i })).filter(({ i }) => i % 2 === from);
  return (
    <View style={[{ flexDirection: 'row', width: W, alignSelf: 'center' }, style]}>
      {[0, 1].map((c) => (
        <View key={c} style={{ width: w, marginLeft: c ? 12 : 0, marginTop: c ? 34 : 0 }}>
          {column(c).map(({ item, i }) => (
            <Poster key={item.assetKey} item={item} look={PAPERS[i % PAPERS.length]} w={w} h={h} onPress={() => onOpen(item)} />
          ))}
        </View>
      ))}
    </View>
  );
}

function Poster({ item, look, w, h, onPress }) {
  const [bg, ink] = look;
  const seat = SEATS[item.assetKey];
  const [name, field] = item.who.split(' · ');
  const min = videoLength(item.assetKey, '');
  // Long titles get smaller type, so the idea always fits above her head.
  const size = Math.floor((item.title.length > 44 ? 17 : item.title.length > 30 ? 19 : 22) * Math.min(1, w / 172));
  const line = Math.round(size * 1.28);
  const lines = Math.min(5, Math.ceil((item.title.length * size * 0.56) / (w - 28)) + 1);
  const cutH = Math.min(h * 0.5, (w * 0.92) / (seat?.[1] || 1), h - 52 - 14 - lines * line);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Play ${item.title}, ${name}${min ? `, ${min}` : ''}`}
      style={{ height: h, borderRadius: 22, overflow: 'hidden', backgroundColor: bg, marginBottom: 12 }}
    >
      <View style={{ padding: 14 }}>
        <ILText role="title" color={ink} numberOfLines={5} maxFontSizeMultiplier={1.05} style={{ fontFamily: IL_FONTS.displayBold, fontSize: size, lineHeight: line }}>
          {item.title}
        </ILText>
      </View>
      {seat ? (
        <Image source={seat[0]} style={{ position: 'absolute', bottom: 52, right: 0, height: cutH, width: cutH * seat[1] }} resizeMode="contain" />
      ) : (
        <Image source={item.img} style={{ position: 'absolute', bottom: 58, left: 10, right: 10, width: w - 20, height: ((w - 20) * 9) / 16, borderRadius: 12 }} resizeMode="cover" />
      )}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 56, backgroundColor: '#0A2028', flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 8 }}>
        <View style={{ flex: 1 }}>
          <ILText role="label" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ fontSize: 14, lineHeight: 19 }}>
            {name}
          </ILText>
          <ILText role="bodySm" color="rgba(255,255,255,0.85)" numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ fontSize: 14, lineHeight: 17 }}>
            {min ? `${min}, ${field}` : field}
          </ILText>
        </View>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#D3151C', alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name="play-arrow" size={20} color="#FFFFFF" />
        </View>
      </View>
    </Pressable>
  );
}
