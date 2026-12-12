import React from 'react';
import { Image, ScrollView, View, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { G } from '../../constants/guestTheme';
import { getVideoPoster } from '../../constants/preworkThumbs';
import { videoLength } from '../../constants/videoDurations';

/**
 * Recorded community sessions. The cover already carries the topic and the speaker, so the line
 * under it says only when to watch it and how long it is.
 */
const SESSIONS = [
  { assetKey: 'session:politics', title: 'Handling office politics', who: 'Mahalakshmi Samson', when: 'Before a tricky meeting' },
  { assetKey: 'session:salary', title: 'Salary negotiation', who: 'Sajitha Thomas', when: 'Before you talk about money' },
  { assetKey: 'session:seven-p', title: 'The 7 Ps of marketing', who: 'Smita and Sarala', when: 'If you run a business' },
  { assetKey: 'session:mind', title: 'Mental health for job seekers', who: 'Sivamalani Sivaraj', when: 'When the search feels long' },
];

export default function SessionShelf({ open = SESSIONS.length, onOpen, onLocked, style }) {
  const { width } = useWindowDimensions();
  const W = Math.round(Math.min(width * 0.78, 340));
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={W + 12}
      decelerationRate="fast"
      style={[{ marginHorizontal: -20 }, style]}
      contentContainerStyle={{ paddingLeft: 20, paddingRight: 8 }}
    >
      {SESSIONS.map((s, i) => {
        const locked = i >= open;
        const time = videoLength(s.assetKey);
        return (
          <Pressable
            key={s.assetKey}
            onPress={() => (locked ? onLocked?.() : onOpen?.(s))}
            accessibilityRole="button"
            accessibilityLabel={`${s.title}, ${s.who}. ${locked ? 'Opens when you enroll' : time}`}
            style={{ width: W, marginRight: 12 }}
          >
            <View style={{ borderRadius: 22, overflow: 'hidden', aspectRatio: 16 / 9, backgroundColor: G.dark }}>
              <Image
                source={getVideoPoster({ assetKey: s.assetKey })}
                style={{ width: '100%', height: '100%', opacity: locked ? 0.55 : 1 }}
                resizeMode="cover"
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
              <View
                style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: locked ? G.line : '#D3151C', alignItems: 'center', justifyContent: 'center' }}
              >
                <MaterialIcons name={locked ? 'lock' : 'play-arrow'} size={locked ? 18 : 24} color={locked ? G.meta : '#FFFFFF'} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <ILText role="label" color={G.ink} numberOfLines={1} style={{ fontSize: 16, lineHeight: 22 }}>
                  {s.when}
                </ILText>
                <ILText role="bodySm" color={G.body} style={{ fontSize: 14, lineHeight: 19 }}>
                  {locked ? 'Opens when you enroll' : time}
                </ILText>
              </View>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
