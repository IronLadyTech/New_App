import React, { useState } from 'react';
import { Image, Platform, View, useWindowDimensions } from 'react-native';
import Reanimated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import useAutoTurn from '../../hooks/useAutoTurn';

const STATION = 132;
const TICKS = 11;

/**
 * The podcast as a radio: she drags the dial and each guest fades in like a station. One native
 * scroll turns the dial; the pictures follow it on the UI thread. It moves to the next guest by itself
 * every few seconds, until she touches it.
 */
export default function TuneIn({ items, onOpen, inset = 20, style }) {
  const { width: screen } = useWindowDimensions();
  const W = screen - inset * 2;
  const x = useSharedValue(0);
  const ref = useAnimatedRef();
  const [at, setAt] = useState(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    if (e.layoutMeasurement?.height === 0) return; // hidden behind another page: its place has not changed
    x.value = e.contentOffset.x;
  });
  const last = items.length - 1;
  useAnimatedReaction(
    () => Math.max(0, Math.min(last, Math.round(x.value / STATION))),
    (now, was) => {
      if (was !== null && now !== was) runOnJS(setAt)(now);
    }
  );
  const ep = items[Math.min(at, last)];
  const tune = (i) => ref.current?.scrollTo?.({ x: i * STATION, animated: true });
  const touch = useAutoTurn({ step: at, wait: 5000, on: last > 0, turn: () => tune(at >= last ? 0 : at + 1) });
  const picH = Math.round((W * 9) / 16);

  return (
    <View style={[{ backgroundColor: '#FFFFFF', borderRadius: 26, overflow: 'hidden' }, style]}>
      <Pressable
        onPress={() => onOpen(ep)}
        pressFeedback={false}
        accessibilityRole="button"
        accessibilityLabel={`Play ${ep.title}. ${ep.person}. ${ep.min}`}
      >
        <View style={{ height: picH, borderRadius: 24, overflow: 'hidden', backgroundColor: '#000' }}>
          {items.map((e, i) => (
            <Picture key={e.assetKey} i={i} x={x} source={e.img} />
          ))}
        </View>
      </Pressable>

      {/* The dial */}
      <View style={{ marginTop: 18, height: 78 }}>
        <Reanimated.ScrollView
          ref={ref}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={STATION}
          decelerationRate="fast"
          onScroll={onScroll}
          onTouchStart={touch}
          onScrollBeginDrag={touch}
          scrollEventThrottle={16}
          style={Platform.OS === 'web' ? { scrollSnapType: 'x mandatory' } : null}
          contentContainerStyle={{ paddingHorizontal: (W - STATION) / 2 }}
        >
          {items.map((e, i) => (
            <Station
              key={e.assetKey}
              i={i}
              x={x}
              name={e.person.split(' · ')[0]}
              onPress={() => {
                touch();
                tune(i);
              }}
            />
          ))}
        </Reanimated.ScrollView>
        <View pointerEvents="none" style={{ position: 'absolute', left: W / 2 - 1.5, top: 0, width: 3, height: 44, borderRadius: 2, backgroundColor: G.cta }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: W / 2 - 6, top: -6, width: 12, height: 12, borderRadius: 6, backgroundColor: G.cta }} />
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22, minHeight: 222 }}>
        <ILText
          role="title"
          color={G.ink}
          numberOfLines={3}
          style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 }}
        >
          {ep.title}
        </ILText>
        <ILText role="bodySm" color={G.body} style={{ marginTop: 6, fontSize: 14, lineHeight: 20 }}>
          {ep.person.split(' · ').join(', ')}
        </ILText>
        <Pressable
          onPress={() => onOpen(ep)}
          accessibilityRole="button"
          accessibilityLabel={`Listen, ${ep.min}`}
          style={{
            marginTop: 14,
            alignSelf: 'flex-start',
            height: 50,
            borderRadius: 25,
            paddingLeft: 16,
            paddingRight: 22,
            backgroundColor: G.ink,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <MaterialIcons name="play-arrow" size={24} color="#FFFFFF" />
          <ILText role="label" color="#FFFFFF" style={{ marginLeft: 4, fontSize: 16, lineHeight: 20 }}>
            Listen, {ep.min}
          </ILText>
        </Pressable>
      </View>
    </View>
  );
}

function Picture({ i, x, source }) {
  const fade = useAnimatedStyle(() => {
    const d = x.value / STATION - i;
    return {
      opacity: interpolate(Math.abs(d), [0.15, 0.75], [1, 0], Extrapolation.CLAMP),
      transform: [{ translateX: interpolate(d, [-1, 0, 1], [36, 0, -36], Extrapolation.CLAMP) }, { scale: 1.02 }],
    };
  });
  return (
    <Reanimated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, fade]}>
      <Image source={source} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
    </Reanimated.View>
  );
}

function Station({ i, x, name, onPress }) {
  const near = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(x.value / STATION - i), [0, 1], [1, 0.6], Extrapolation.CLAMP),
  }));
  return (
    <Pressable
      onPress={onPress}
      pressFeedback={false}
      accessibilityRole="button"
      accessibilityLabel={`Tune to ${name}`}
      style={[{ width: STATION, height: 78 }, Platform.OS === 'web' ? { scrollSnapAlign: 'center' } : null]}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', height: 44, alignItems: 'flex-start' }}>
        {Array.from({ length: TICKS }, (_, k) => (
          <View
            key={k}
            style={{
              width: 2,
              borderRadius: 1,
              height: k === (TICKS - 1) / 2 ? 34 : k % 5 === 0 ? 22 : 14,
              backgroundColor: k === (TICKS - 1) / 2 ? G.ink : '#B9B3A2',
            }}
          />
        ))}
      </View>
      <Reanimated.View style={near}>
        <ILText role="label" color={G.ink} align="center" numberOfLines={1} style={{ fontSize: 14, lineHeight: 20 }}>
          {name}
        </ILText>
      </Reanimated.View>
    </Pressable>
  );
}
