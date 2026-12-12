import React from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { firstName } from '../../screens/guest/womenStories';
import { LEP_TO_BOARD } from './lepWomen';

/**
 * 100 Board Members for a LEP learner, shown by women who did LEP first and then 100BM. Their own
 * results speak; the chair in the middle is hers.
 */
export default function BoardBridge({ onWoman, onOpen, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 480);
  const chairH = Math.round(W * 0.42);
  return (
    <View style={[{ width: W, alignSelf: 'center', borderRadius: 28, overflow: 'hidden', backgroundColor: G.pink, padding: 22 }, style]}>
      <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 37 }}>
        LEP was their first step
      </ILText>
      <ILText role="body" color={G.ink} style={{ marginTop: 6, fontSize: 15, lineHeight: 22 }}>
        These women went on to 100 Board Members: six months, online, to get ready for a board.
      </ILText>

      <View style={{ marginTop: 14 }}>
        {LEP_TO_BOARD.map((w) => (
          <Pressable
            key={w.id}
            onPress={() => onWoman(w)}
            accessibilityRole="button"
            accessibilityLabel={`${w.name}. ${w.after}. Open her story`}
            style={{ minHeight: 76, flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}
          >
            <Image source={w.photo} style={{ width: 58, height: 58, borderRadius: 29, borderWidth: 3, borderColor: '#FFFDF7' }} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <ILText role="label" color={G.ink} style={{ fontSize: 15, lineHeight: 20 }}>
                {firstName(w.name)}
              </ILText>
              <ILText role="bodySm" color={G.ink} style={{ fontSize: 14, lineHeight: 20 }}>
                {w.after}
              </ILText>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#C8161D" />
          </Pressable>
        ))}
      </View>

      <View style={{ height: chairH, marginTop: 8, flexDirection: 'row', alignItems: 'flex-end' }}>
        <Svg width={W} height={chairH * 0.4} style={{ position: 'absolute', left: -22, bottom: -8 }}>
          <Ellipse cx={W * 0.3} cy={chairH * 0.28} rx={W * 0.3} ry={chairH * 0.1} fill="#F0BDBA" />
        </Svg>
        <Image source={require('../../assets/il/stories/table/chair-teal.webp')} style={{ height: chairH, width: chairH * 0.684, marginLeft: W * 0.3 - 22 - chairH * 0.342 }} resizeMode="contain" />
        <ILText role="title" color="#C8161D" style={{ flex: 1, marginLeft: 14, marginBottom: chairH * 0.36, fontFamily: IL_FONTS.displayBold, fontSize: 24, lineHeight: 32 }}>
          This chair is empty
        </ILText>
      </View>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        style={{ marginTop: 18, minHeight: 54, borderRadius: 27, backgroundColor: G.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
      >
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
          See 100 Board Members
        </ILText>
        <MaterialIcons name="arrow-forward" size={20} color="#FFFFFF" style={{ marginLeft: 8 }} />
      </Pressable>
    </View>
  );
}
