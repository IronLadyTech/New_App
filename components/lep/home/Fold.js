import React, { useState } from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../../il/Press';
import ILText from '../../il/ILText';
import { G } from '../../../constants/guestTheme';

/** One quiet line that opens into its content when she wants it. */
export default function Fold({ title, note, children, style }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={style}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={[title, note].filter(Boolean).join('. ')}
        style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center' }}
      >
        <View style={{ flex: 1 }}>
          <ILText role="label" color={G.ink} style={{ fontSize: 15, lineHeight: 20 }}>
            {title}
          </ILText>
          {note ? (
            <ILText role="bodySm" color={G.meta} style={{ marginTop: 1, fontSize: 13, lineHeight: 18 }}>
              {note}
            </ILText>
          ) : null}
        </View>
        <MaterialIcons name={open ? 'expand-less' : 'expand-more'} size={24} color={G.meta} />
      </Pressable>
      {open ? children : null}
    </View>
  );
}
