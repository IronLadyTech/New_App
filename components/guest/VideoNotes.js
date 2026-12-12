import React from 'react';
import { Image, ScrollView, View, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { G } from '../../constants/guestTheme';

const yt = (id) => `https://www.youtube.com/watch?v=${id}`;

/** Iron Lady's own YouTube videos, each under the program its title or description names. */
export const NOTES = {
  mc: [
    { videoUrl: yt('1FMbmOqs9i8'), who: 'Sneha and Vinayshree', line: 'A promotion and a better salary', time: '2 min', img: require('../../assets/il/stories/notes/sneha-vinayshree.webp') },
    { videoUrl: yt('iAspeT9Kjrg'), who: 'RimJim, Malini and Arti', line: 'What the Masterclass did for us', time: '2 min', img: require('../../assets/il/stories/notes/rimjim-malini-arti.webp') },
    { videoUrl: yt('6qwKKtQa5sA'), who: 'Rekha, Roshini and Minal', line: 'Our Masterclass, in our own words', time: '3 min', img: require('../../assets/il/stories/notes/rekha-roshini-minal.webp') },
  ],
  lep: [
    { videoUrl: yt('mKm2fZIZEwU'), who: 'Dr. Reshma', line: 'A 360-degree turn after LEP', time: '1 min', img: require('../../assets/il/stories/notes/reshma.webp') },
    { videoUrl: yt('Dj8nr-_RmcM'), who: 'Monica', line: 'It got me back in the game', time: '1 min', img: require('../../assets/il/stories/notes/monica.webp') },
    { videoUrl: yt('ftqLSk_BYBY'), who: 'Nivedita', line: 'From staying silent to standing strong', time: '2 min', img: require('../../assets/il/stories/notes/nivedita.webp') },
  ],
};

/** Women's clips as tall phone videos, hung at slightly different heights. */
export default function VideoNotes({ items, onWatch, style }) {
  const { width: screen } = useWindowDimensions();
  const w = Math.min(190, Math.round(screen * 0.44));
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ marginHorizontal: -20 }, style]}
      contentContainerStyle={{ paddingLeft: 20, paddingRight: 6, paddingBottom: 4 }}
    >
      {items.map((v, i) => (
        <Pressable
          key={v.videoUrl}
          onPress={() => onWatch({ videoUrl: v.videoUrl, title: v.line, sub: v.who, autoPlay: true })}
          accessibilityRole="button"
          accessibilityLabel={`Play ${v.who}. ${v.line}. ${v.time}`}
          style={{ width: w, marginRight: 14, marginTop: i % 2 ? 24 : 0 }}
        >
          <View style={{ height: Math.round(w * 1.42), borderRadius: 20, borderWidth: 4, borderColor: G.ink, overflow: 'hidden', backgroundColor: G.ink }}>
            <Image source={v.img} style={{ width: '100%', height: '100%', borderRadius: 15 }} resizeMode="cover" />
            <View
              style={{
                position: 'absolute',
                left: 10,
                bottom: 10,
                minHeight: 34,
                paddingLeft: 8,
                paddingRight: 12,
                borderRadius: 17,
                backgroundColor: '#D3151C',
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <MaterialIcons name="play-arrow" size={18} color="#FFFFFF" />
              <ILText role="label" color="#FFFFFF" style={{ marginLeft: 3, fontSize: 14, lineHeight: 18 }}>
                {v.time}
              </ILText>
            </View>
          </View>
          <ILText role="label" color={G.ink} style={{ marginTop: 10, fontSize: 16, lineHeight: 20 }}>
            {v.line}
          </ILText>
          <ILText role="bodySm" color={G.body} style={{ marginTop: 1, fontSize: 14, lineHeight: 18 }}>
            {v.who}
          </ILText>
        </Pressable>
      ))}
    </ScrollView>
  );
}
