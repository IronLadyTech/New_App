import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Reanimated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { useBlockEntered } from '../il/RevealScroll';
import useAutoTurn from '../../hooks/useAutoTurn';
import { IL_FONTS } from '../../constants/ironLadyBrand';

/**
 * What she walks out with, as cards dealt onto the page: each slides in from its side as she
 * scrolls, then they step forward one after another. The one she touches comes forward at once.
 * `items` are [title, words, colour, ink].
 */
export default function FourThings({ items, style }) {
  const [on, setOn] = useState(0);
  const touch = useAutoTurn({ step: on, wait: 3600, hold: 8000, turn: () => setOn((i) => (i + 1) % items.length) });
  return (
    <View style={style}>
      {items.map((it, i) => (
        <Thing
          key={it[0]}
          it={it}
          i={i}
          last={items.length - 1}
          on={on === i}
          onPress={() => {
            touch();
            setOn(i);
          }}
        />
      ))}
    </View>
  );
}

function Thing({ it: [title, words, bg, ink], i, last, on, onPress }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const up = useSharedValue(0);
  useEffect(() => {
    up.value = reduced ? 0 : withSpring(on ? 1 : 0, { damping: 13, stiffness: 150 });
  }, [on, reduced, up]);
  const move = useAnimatedStyle(() => {
    // Dealt in: from the left and the right in turn, a little later for each.
    const p = reduced || !entered ? 1 : interpolate(entered.value, [90 + i * 110, 290 + i * 110], [0, 1], Extrapolation.CLAMP);
    const away = 1 - p * (2 - p);
    const side = i % 2 ? 1 : -1;
    return {
      transform: [
        { translateX: away * side * 260 },
        { translateY: -5 * up.value },
        { rotateZ: `${away * side * 9}deg` },
        { scale: 1 + up.value * 0.045 },
      ],
    };
  });
  return (
    <Reanimated.View
      style={[
        {
          marginLeft: i * 14,
          marginRight: (last - i) * 14,
          marginTop: i ? -10 : 0,
          zIndex: on ? 10 : i,
          elevation: on ? 10 : i,
          borderRadius: 22,
          backgroundColor: bg,
          shadowColor: '#113744',
          shadowOpacity: on ? 0.28 : 0.08,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 8 },
        },
        move,
      ]}
    >
      <Pressable
        onPress={onPress}
        pressFeedback={false}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${title}. ${words}`}
        style={{ padding: 18, paddingBottom: i < last ? 28 : 20 }}
      >
        <ILText role="title" color={ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 29 }}>
          {title}
        </ILText>
        <ILText role="body" color={ink} style={{ marginTop: 4, fontSize: 16, lineHeight: 22 }}>
          {words}
        </ILText>
      </Pressable>
    </Reanimated.View>
  );
}
