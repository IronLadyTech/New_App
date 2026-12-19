import React from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import ILText from '../il/ILText';
import Pressable from '../il/Press';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { useMasterclassOffer } from '../../hooks/useMasterclassOffer';

/** One link to the Masterclass, the way in. Its dates and booking are on its own page. */
export default function MasterclassLink({ title, onPress, style }) {
  const offer = useMasterclassOffer();
  const price = offer?.price || '₹129';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. Join the live Masterclass for ${price}`}
      style={[{ borderRadius: 22, backgroundColor: G.dark, padding: 20, flexDirection: 'row', alignItems: 'center' }, style]}
    >
      <View style={{ flex: 1, paddingRight: 12 }}>
        <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 24, lineHeight: 29 }}>
          {title}
        </ILText>
        <ILText role="bodySm" color="rgba(255,255,255,0.85)" style={{ marginTop: 6, fontSize: 15, lineHeight: 21 }}>
          Join the live Masterclass. Two evenings, {price}.
        </ILText>
      </View>
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: G.cta, alignItems: 'center', justifyContent: 'center' }}>
        <MaterialIcons name="arrow-forward" size={24} color="#FFFFFF" />
      </View>
    </Pressable>
  );
}
