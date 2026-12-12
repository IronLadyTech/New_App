import React from 'react';
import { View } from 'react-native';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { G } from '../../constants/guestTheme';

/** Her active days this week, as seven small discs. Opens Progress. */
export default function WeekDays({ streak, onPress, style }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${streak.weekActiveDays} of ${streak.weekTotal} active days this week. See your progress`} style={[{ minHeight: 44 }, style]}>
      <ILText role="label" color={G.ink} style={{ fontSize: 14, lineHeight: 19 }}>
        {`${streak.weekActiveDays} of ${streak.weekTotal} active days this week`}
      </ILText>
      <View style={{ flexDirection: 'row', marginTop: 10, gap: 8 }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => {
          const on = streak.weekFilled[i];
          const now = streak.weekdays?.[i] === streak.today;
          return (
            <View key={`${d}${i}`} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? G.dark : G.mutedFill, borderWidth: now ? 1.5 : 0, borderColor: G.cta }}>
              <ILText role="label" color={on ? '#FFFFFF' : G.meta} maxFontSizeMultiplier={1.1} style={{ fontSize: 11, lineHeight: 15 }}>
                {d}
              </ILText>
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}
