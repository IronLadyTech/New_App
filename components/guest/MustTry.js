import React, { useState } from 'react';
import { Image, View } from 'react-native';
import Reanimated, { FadeIn, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { DRILL_PROOF, womanById } from '../../screens/guest/womenStories';

/** The woman who credits this habit, and what it did for her. */
export function DrillProof({ id, style }) {
  const proof = DRILL_PROOF[id];
  const who = proof && womanById(proof.who);
  if (!who) return null;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>
      <Image source={who.photo} style={{ width: 64, height: 64, borderRadius: 32 }} />
      <ILText role="body" color="#FFFFFF" style={{ flex: 1, marginLeft: 14, fontSize: 16, lineHeight: 21 }}>
        {proof.line}
      </ILText>
    </View>
  );
}

/** "Must try": all five drills in one stack. One is open at a time, with the woman it worked for. */
export default function MustTry({ drills, onStart, style }) {
  const [open, setOpen] = useState('silence');
  const reduced = useReducedMotion();
  const slide = reduced ? undefined : LinearTransition.duration(260);
  return (
    <View style={[{ borderRadius: 24, overflow: 'hidden', backgroundColor: G.white }, style]}>
      {drills.map((d, i) => {
        const on = open === d.id;
        const mins = d.meta.split(' · ')[0];
        return (
          <Reanimated.View key={d.id} layout={slide} style={{ overflow: 'hidden', backgroundColor: on ? G.dark : G.white }}>
            <Pressable
              onPress={() => setOpen(on ? null : d.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded: on }}
              accessibilityLabel={`${d.title}, ${mins}`}
              style={{
                minHeight: 62,
                paddingHorizontal: 18,
                flexDirection: 'row',
                alignItems: 'center',
                borderTopWidth: i && !on && open !== drills[i - 1].id ? 1 : 0,
                borderTopColor: G.line,
              }}
            >
              <MaterialIcons name={d.icon} size={22} color={on ? G.pink : G.cta} />
              <ILText role="label" color={on ? '#FFFFFF' : G.ink} style={{ flex: 1, marginLeft: 14, fontSize: 16, lineHeight: 21 }}>
                {d.title}
              </ILText>
              <ILText role="bodySm" color={on ? '#FFFFFF' : G.meta} style={{ fontSize: 14 }}>
                {mins}
              </ILText>
              <MaterialIcons name={on ? 'remove' : 'add'} size={20} color={on ? '#FFFFFF' : G.meta} style={{ marginLeft: 10 }} />
            </Pressable>
            {on ? (
              <Reanimated.View entering={reduced ? undefined : FadeIn.duration(280).delay(90)} style={{ paddingHorizontal: 18, paddingBottom: 20 }}>
                <ILText
                  role="title"
                  color="#FFFFFF"
                  style={{ marginTop: 4, fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 }}
                >
                  {DRILL_PROOF[d.id]?.task || d.task}
                </ILText>
                <DrillProof id={d.id} style={{ marginTop: 18 }} />
                <Pressable
                  onPress={() => onStart(d.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Start ${d.title}`}
                  style={{
                    marginTop: 18,
                    minHeight: 52,
                    borderRadius: 26,
                    backgroundColor: G.cta,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
                    Do it now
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
