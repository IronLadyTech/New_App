import React, { useEffect, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import BrandBackdrop from '../guest/BrandBackdrop';
import { IL_FONTS } from '../../constants/ironLadyBrand';

const OUT = { duration: 300, easing: Easing.out(Easing.cubic) };
const WAVE = [10, 18, 26, 14, 30, 20, 34, 16, 24, 12, 28, 18, 10];

/**
 * The podcast as a pile of covers on a dark stage. She throws the top one aside, left or right,
 * and the next comes forward. items: { key, img, title, who, time }.
 */
export default function SpeakStack({ title, items, onOpen, onAll, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 480);
  const cardW = W - 44;
  const cardH = Math.round((cardW * 9) / 16);
  const n = items.length;
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  const pos = useSharedValue(0); // which cover is on top; the fraction is the one being thrown
  const side = useSharedValue(-1);
  const base = useSharedValue(0);

  // Once, shortly after it appears, the top cover leans out: it can be thrown.
  useEffect(() => {
    if (!reduced) pos.value = withDelay(900, withSequence(withTiming(0.13, OUT), withSpring(0, { damping: 14, stiffness: 140 })));
  }, [reduced, pos]);

  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-14, 14])
    .onStart(() => {
      cancelAnimation(pos);
      base.value = Math.round(pos.value);
    })
    .onUpdate((e) => {
      side.value = e.translationX < 0 ? -1 : 1;
      pos.value = base.value + Math.min(0.95, Math.abs(e.translationX) / cardW);
    })
    .onEnd((e) => {
      const gone = Math.abs(e.translationX + e.velocityX * 0.15) > cardW * 0.3;
      const to = base.value + (gone ? 1 : 0);
      pos.value = withTiming(to, OUT);
      if (gone) runOnJS(setAt)(to);
    });
  const next = () => {
    side.value = -1;
    pos.value = reduced ? at + 1 : withTiming(at + 1, { duration: 420, easing: Easing.inOut(Easing.cubic) });
    setAt(at + 1);
  };
  const ep = items[at % n];

  return (
    <View style={[{ width: W, alignSelf: 'center', borderRadius: 28, padding: 22, overflow: 'hidden' }, style]}>
      <BrandBackdrop look="dark" radius={28} />
      <ILText role="title" color="#FFFFFF" accessibilityRole="header" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 24, lineHeight: 32 }}>
        {title}
      </ILText>
      <GestureDetector gesture={pan} touchAction="pan-y">
        <View style={{ height: cardH + 44, marginTop: 14 }}>
          {items.map((it, i) => (
            <Cover key={it.key} it={it} i={i} n={n} pos={pos} side={side} w={cardW} h={cardH} on={i === at % n} onPress={() => onOpen(it)} />
          ))}
        </View>
      </GestureDetector>

      <SoundWave />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, minHeight: 66 }}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <ILText role="label" color="#FFFFFF" numberOfLines={2} style={{ fontSize: 16, lineHeight: 22 }}>
            {ep.title}
          </ILText>
          <ILText role="bodySm" color="#F8D6D4" numberOfLines={1} style={{ marginTop: 2, fontSize: 14, lineHeight: 20 }}>
            {[ep.who, ep.time].filter(Boolean).join(', ')}
          </ILText>
        </View>
        <Pressable
          onPress={next}
          accessibilityRole="button"
          accessibilityLabel="Next episode"
          style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}
        >
          <MaterialIcons name="skip-next" size={24} color="#FFFFFF" />
        </Pressable>
        <Pressable
          onPress={() => onOpen(ep)}
          accessibilityRole="button"
          accessibilityLabel={`Play ${ep.title}, ${ep.who}`}
          style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#ED1D24', alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name="play-arrow" size={32} color="#FFFFFF" />
        </Pressable>
      </View>
      {onAll ? (
        <Pressable
          onPress={onAll}
          accessibilityRole="button"
          style={{ marginTop: 14, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' }}
        >
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 20 }}>
            {`See all ${n} episodes`}
          </ILText>
        </Pressable>
      ) : null}
    </View>
  );
}

function Cover({ it, i, n, pos, side, w, h, on, onPress }) {
  const st = useAnimatedStyle(() => {
    const d = (((i - pos.value) % n) + n) % n; // 0 is on top
    const t = d > n - 1 ? n - d : 0; // above 0: being thrown
    if (t > 0) {
      return {
        zIndex: 50,
        opacity: t > 0.6 ? Math.max(0, 1 - (t - 0.6) / 0.4) : 1,
        transform: [{ translateX: side.value * t * w * 1.15 }, { translateY: t * 26 }, { rotate: `${side.value * t * 14}deg` }, { scale: 1 }],
      };
    }
    return {
      zIndex: 40 - Math.round(d * 4),
      opacity: d > 3 ? 0 : d > 2 ? 3 - d : 1,
      transform: [{ translateX: 0 }, { translateY: Math.min(d, 3) * 21 }, { rotate: '0deg' }, { scale: 1 - Math.min(d, 3) * 0.07 }],
    };
  });
  return (
    <Reanimated.View pointerEvents={on ? 'auto' : 'none'} style={[{ position: 'absolute', top: 0, left: 0, width: w, height: h }, st]}>
      <Pressable
        onPress={onPress}
        pressFeedback={false}
        accessible={on}
        accessibilityRole="button"
        accessibilityLabel={`Play ${it.title}, ${it.who}`}
        style={{ flex: 1, borderRadius: 18, overflow: 'hidden', backgroundColor: '#1A5C66', borderWidth: 2, borderColor: '#FFFDF7' }}
      >
        <Image source={it.img} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      </Pressable>
    </Reanimated.View>
  );
}

/** A voice, drawn: the bars move while the card is on screen. */
function SoundWave() {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduced || !focused) return undefined;
    t.value = 0;
    t.value = withRepeat(withTiming(Math.PI * 2, { duration: 2600, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(t);
  }, [reduced, focused, t]);
  return (
    <View pointerEvents="none" style={{ height: 36, marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      {WAVE.map((h, i) => (
        <Bar key={i} i={i} h={h} t={t} />
      ))}
    </View>
  );
}

function Bar({ i, h, t }) {
  const st = useAnimatedStyle(() => ({ transform: [{ scaleY: 0.62 + 0.38 * Math.sin(t.value * (1 + (i % 2)) + i * 0.9) }] }));
  return <Reanimated.View style={[{ width: 4, height: h, borderRadius: 2, marginHorizontal: 4, backgroundColor: i % 3 === 1 ? '#ED1D24' : '#F8D6D4' }, st]} />;
}
