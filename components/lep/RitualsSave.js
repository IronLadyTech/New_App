import React, { useState } from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import AskSheet from '../il/AskSheet';
import { G } from '../../constants/guestTheme';
import { LEP_FIVE_RITUALS } from '../../constants/lepFiveRituals';

const words = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

/** The question itself: some of the five are done; the others now, or later? */
export function RitualsAsk({ visible, doneIds, onClose, onSave }) {
  const did = LEP_FIVE_RITUALS.filter((r) => doneIds.includes(r.id));
  const left = LEP_FIVE_RITUALS.filter((r) => !doneIds.includes(r.id));
  return (
    <AskSheet
      visible={visible}
      onClose={onClose}
      icon="wb-sunny"
      title={left.length === 1 ? 'One more to go. Do it now?' : 'Practise the others too?'}
      body={`You did ${words(did.map((r) => r.title))}. Even one ritual, done fully, counts for today. Still open:`}
      yes={{ label: left.length === 1 ? `Yes, I will do ${left[0].title}` : 'Yes, I will do more now', onPress: onClose }}
      no={{
        label: did.length === 1 ? 'Later. Save this one for today' : `Later. Save these ${did.length} for today`,
        onPress: () => {
          onSave();
          onClose();
        },
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
        {left.map((r) => (
          <View key={r.id} style={{ marginRight: 8, marginBottom: 8, borderRadius: 18, borderWidth: 1.5, borderColor: G.dash, paddingHorizontal: 14, paddingVertical: 8 }}>
            <ILText role="label" color={G.ink} style={{ fontSize: 14, lineHeight: 19 }}>
              {r.title}
            </ILText>
          </View>
        ))}
      </View>
    </AskSheet>
  );
}

/** Under any list of the five rituals: save today with the ones she did, or say it is saved. */
export default function RitualsSave({ doneIds, saved, onSave, style }) {
  const [ask, setAsk] = useState(false);
  const n = doneIds.length;
  if (!n || n >= LEP_FIVE_RITUALS.length) return null;
  if (saved) {
    return (
      <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>
        <MaterialIcons name="check-circle" size={20} color={G.tealMid} />
        <ILText role="bodySm" color={G.ink} style={{ flex: 1, marginLeft: 8, fontSize: 14, lineHeight: 20 }}>
          Saved for today. Tap another one whenever you do it.
        </ILText>
      </View>
    );
  }
  return (
    <View style={style}>
      <Pressable
        onPress={() => setAsk(true)}
        accessibilityRole="button"
        style={{ minHeight: 48, borderRadius: 24, backgroundColor: '#D3151C', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}
      >
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
          {n === 1 ? 'Save today with 1 ritual' : `Save today with ${n} rituals`}
        </ILText>
      </Pressable>
      <RitualsAsk visible={ask} doneIds={doneIds} onClose={() => setAsk(false)} onSave={onSave} />
    </View>
  );
}
