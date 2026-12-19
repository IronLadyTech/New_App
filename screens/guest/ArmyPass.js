import React, { useEffect } from 'react';
import { View } from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import { G } from '../../constants/guestTheme';
import { useScreenSeen } from '../../components/guest/HomeMotion';
import { useGuestProfile } from '../../services/guestProfile';

const EASE = Easing.out(Easing.cubic);

/**
 * Guest home opener: one welcome with her name, and one number. Small on purpose, so the page
 * opens on what Iron Lady is. When the splash lifts the queen rises, her name slides in, a red
 * line draws under it and a light passes over the card once. Her name comes from sign-in.
 */
export default function ArmyPass() {
  const name = useGuestProfile().first;
  const seen = useScreenSeen();
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  const width = useSharedValue(0);
  const lineW = useSharedValue(0);

  useEffect(() => {
    if (!seen) return;
    t.value = reduced ? 1 : withDelay(150, withTiming(1, { duration: 1500, easing: Easing.linear }));
  }, [seen, reduced, t]);

  // Steps of the 0 → 1 clock: card, words, name, line, light.
  const part = (v, a, b) => {
    'worklet';
    const p = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return 1 - (1 - p) * (1 - p) * (1 - p);
  };

  const card = useAnimatedStyle(() => {
    const p = part(t.value, 0, 0.3);
    return { opacity: p, transform: [{ translateY: (1 - p) * -14 }] };
  });
  const queen = useAnimatedStyle(() => {
    const p = part(t.value, 0.1, 0.55);
    return { opacity: p * 0.9, transform: [{ translateY: (1 - p) * 30 }, { rotate: `${(1 - p) * -12}deg` }] };
  });
  const nameIn = useAnimatedStyle(() => {
    const p = part(t.value, 0.3, 0.6);
    return { opacity: p, transform: [{ translateX: (1 - p) * 24 }] };
  });
  const underline = useAnimatedStyle(() => {
    const p = part(t.value, 0.5, 0.8);
    return { width: lineW.value * p };
  });
  const shine = useAnimatedStyle(() => {
    const p = part(t.value, 0.65, 1);
    return {
      opacity: p > 0 && p < 1 ? 1 : 0,
      transform: [{ translateX: -90 + (width.value + 180) * p }, { skewX: '-20deg' }],
    };
  });

  return (
    <Reanimated.View style={card}>
      <View
        onLayout={(e) => {
          width.value = e.nativeEvent.layout.width;
        }}
        accessible
        accessibilityRole="header"
        accessibilityLabel={`Welcome to the Iron Lady Army${name ? `, ${name}` : ''}. 1,00,000+ women trained`}
        style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: G.dark, paddingVertical: 16, paddingLeft: 18, paddingRight: 84 }}
      >
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' }, queen]}>
          <MaterialCommunityIcons name="chess-queen" size={64} color={G.cta} />
        </Reanimated.View>

        <ILText role="bodySm" color="rgba(255,255,255,0.85)" style={{ fontSize: 15, lineHeight: 20 }}>
          Welcome to the Iron Lady Army{name ? ',' : ''}
        </ILText>
        {name ? (
          <Reanimated.View style={[{ alignSelf: 'flex-start', marginTop: 2 }, nameIn]}>
            <View
              onLayout={(e) => {
                lineW.value = e.nativeEvent.layout.width;
              }}
            >
              <ILText
                role="title"
                color="#FFFFFF"
                numberOfLines={1}
                style={{ fontFamily: IL_FONTS.displayBold, fontSize: 26, lineHeight: 32 }}
              >
                {name}
              </ILText>
            </View>
            <Reanimated.View style={[{ height: 3, borderRadius: 2, backgroundColor: G.cta, marginTop: 2 }, underline]} />
          </Reanimated.View>
        ) : null}
        <ILText role="bodySm" color={G.pink} style={{ marginTop: 8, fontSize: 13, lineHeight: 18 }}>
          1,00,000+ women trained
        </ILText>

        <Reanimated.View
          pointerEvents="none"
          style={[
            { position: 'absolute', top: -20, bottom: -20, left: 0, width: 60, backgroundColor: 'rgba(255,255,255,0.14)' },
            shine,
          ]}
        />
      </View>
    </Reanimated.View>
  );
}
