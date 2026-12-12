import React, { useState } from 'react';
import { Image, Platform, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, {
  Extrapolation,
  FadeIn,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import BrandBackdrop from '../guest/BrandBackdrop';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

/**
 * Videos on a curved cinema wall: the one in front faces her, its neighbours turn in towards her,
 * and each shines on the floor below. items: { key, img, title, line, locked }.
 */
export default function CoverCurve({ title, items, onOpen, bleed = 20, style }) {
  const { width: screen } = useWindowDimensions();
  const w = Math.round(Math.min(screen * 0.76, 340));
  const h = Math.round(((w - 10) * 9) / 16);
  const x = useSharedValue(0);
  const ref = useAnimatedRef();
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  const last = items.length - 1;
  const onScroll = useAnimatedScrollHandler((e) => {
    if (e.layoutMeasurement?.height === 0) return; // hidden behind another page
    x.value = e.contentOffset.x;
  });
  useAnimatedReaction(
    () => Math.max(0, Math.min(last, Math.round(x.value / w))),
    (i, prev) => {
      if (i !== prev) runOnJS(setAt)(i);
    },
    [w, last]
  );
  const it = items[Math.min(at, last)];
  if (!it) return null;
  return (
    <View style={[{ marginHorizontal: -bleed, paddingTop: 24, paddingBottom: 22 }, style]}>
      <BrandBackdrop look="dark" radius={32} />
      <ILText role="title" color="#FFFFFF" accessibilityRole="header" style={{ marginHorizontal: 20, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 30 }}>
        {title}
      </ILText>
      <Reanimated.ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={w}
        decelerationRate="fast"
        disableIntervalMomentum
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={{ marginTop: 14 }}
        contentContainerStyle={{ paddingHorizontal: (screen - w) / 2 }}
      >
        {items.map((c, i) => (
          <Panel
            key={c.key}
            c={c}
            i={i}
            x={x}
            w={w}
            h={h}
            reduced={reduced}
            onPress={() => (i === at ? onOpen(c) : ref.current?.scrollTo?.({ x: i * w, animated: !reduced }))}
          />
        ))}
      </Reanimated.ScrollView>
      <View style={{ marginHorizontal: 20, flexDirection: 'row', alignItems: 'center' }}>
        <Reanimated.View key={it.key} entering={reduced ? undefined : FadeIn.duration(240)} style={{ flex: 1, minHeight: 66, paddingRight: 14, justifyContent: 'center' }}>
          <ILText role="label" color="#FFFFFF" numberOfLines={2} maxFontSizeMultiplier={1.15} style={{ fontSize: 16, lineHeight: 21 }}>
            {it.title}
          </ILText>
          <ILText role="bodySm" color={G.pink} numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ marginTop: 2, fontSize: 14, lineHeight: 19 }}>
            {it.line}
          </ILText>
        </Reanimated.View>
        <Pressable
          onPress={() => onOpen(it)}
          accessibilityRole="button"
          accessibilityLabel={it.locked ? `${it.title}. Opens when you enroll` : `Play ${it.title}`}
          style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: it.locked ? 'rgba(255,255,255,0.16)' : G.cta, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name={it.locked ? 'lock' : 'play-arrow'} size={it.locked ? 24 : 32} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

function Panel({ c, i, x, w, h, reduced, onPress }) {
  const turn = useAnimatedStyle(() => {
    if (reduced) return {};
    const d = i - x.value / w;
    return {
      opacity: interpolate(Math.abs(d), [0, 1], [1, 0.6], Extrapolation.CLAMP),
      transform: [
        { perspective: 700 },
        { translateX: interpolate(d, [-1, 0, 1], [18, 0, -18], Extrapolation.CLAMP) },
        { rotateY: `${interpolate(d, [-1, 0, 1], [38, 0, -38], Extrapolation.CLAMP)}deg` },
      ],
    };
  });
  return (
    <Pressable
      onPress={onPress}
      pressFeedback={false}
      accessibilityRole="button"
      accessibilityLabel={`${c.title}. ${c.line}`}
      style={[{ width: w }, Platform.OS === 'web' ? { scrollSnapAlign: 'center' } : null]}
    >
      <Reanimated.View style={[{ width: w, paddingHorizontal: 5 }, turn]}>
        <Image source={c.img} style={{ width: w - 10, height: h, borderRadius: 16, backgroundColor: G.teal, opacity: c.locked ? 0.7 : 1 }} resizeMode="cover" />
        {/* The floor gives the picture back, upside down and fading. */}
        <View style={{ height: 34, marginTop: 4, overflow: 'hidden', borderTopLeftRadius: 16, borderTopRightRadius: 16 }}>
          <Image source={c.img} style={{ width: w - 10, height: h, opacity: 0.3, transform: [{ scaleY: -1 }] }} resizeMode="cover" />
          <LinearGradient colors={['rgba(16,58,72,0.1)', 'rgba(16,58,72,1)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        </View>
      </Reanimated.View>
    </Pressable>
  );
}
