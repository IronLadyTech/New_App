import React from 'react';
import { Image, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { Dealt } from './HomeMotion';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { STORY_TOPICS, WOMEN, womanById, womenFor } from '../../screens/guest/womenStories';

const TONES = {
  red: { bg: G.cta, ink: '#FFFFFF' },
  teal: { bg: G.teal, ink: '#FFFFFF' },
  deep: { bg: G.tealMid, ink: '#FFFFFF' },
  pink: { bg: G.pink, ink: G.ink },
};

/**
 * "Explore by topic" as the thoughts she has had herself. Tapping one opens the stories of women
 * who were stuck in the same place. `onOpen(topicId)`; 'all' opens every story.
 */
export default function TopicThoughts({ onOpen, onAll, style }) {
  return (
    <View style={style}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
        {STORY_TOPICS.map((t, i) => {
          const tone = TONES[t.tone];
          const count = womenFor(t.id).length;
          return (
            <Dealt key={t.id} i={i} base={70} style={{ width: '50%', padding: 5 }}>
              <Pressable
                onPress={() => onOpen(t.id)}
                accessibilityRole="button"
                accessibilityLabel={`${t.thought} ${t.title}. ${count} women's stories`}
                style={{ minHeight: 196, borderRadius: 22, padding: 16, backgroundColor: tone.bg, justifyContent: 'space-between' }}
              >
                <ILText
                  role="title"
                  color={tone.ink}
                  maxFontSizeMultiplier={1.1}
                  style={{ fontFamily: IL_FONTS.displayBold, fontSize: 18, lineHeight: 26, letterSpacing: -0.3 }}
                >
                  {t.thought}
                </ILText>
                <View style={{ marginTop: 14 }}>
                  <View style={{ flexDirection: 'row' }}>
                    {t.faces.map((id, k) => (
                      <Image
                        key={id}
                        source={womanById(id).photo}
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 19,
                          borderWidth: 2,
                          borderColor: tone.bg,
                          marginLeft: k ? -10 : -2,
                        }}
                      />
                    ))}
                  </View>
                  <ILText role="label" color={tone.ink} style={{ marginTop: 8, fontSize: 14, lineHeight: 17 }}>
                    {t.title}
                  </ILText>
                  <ILText role="bodySm" color={tone.ink} style={{ fontSize: 14, lineHeight: 18 }}>
                    {count} women’s stories
                  </ILText>
                </View>
              </Pressable>
            </Dealt>
          );
        })}
      </View>
      <Pressable
        onPress={onAll}
        accessibilityRole="button"
        style={{
          marginTop: 10,
          minHeight: 52,
          borderRadius: 26,
          borderWidth: 1.5,
          borderColor: G.ink,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ILText role="label" color={G.ink} style={{ fontSize: 16 }}>
          See all {WOMEN.length} women
        </ILText>
        <MaterialIcons name="arrow-forward" size={18} color={G.ink} style={{ marginLeft: 8 }} />
      </Pressable>
    </View>
  );
}
