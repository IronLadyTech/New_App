import React, { useEffect, useState } from 'react';
import { Image, ScrollView, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import Reanimated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { firstName } from '../../screens/guest/womenStories';

const SPRING = { damping: 22, stiffness: 150 };
const SMOOTH = Easing.inOut(Easing.cubic);
const REST = 0.14; // how much of "now" shows before she drags

/**
 * Women of one program, then and now. She drags the line from right to left: the grey "then" gives
 * way to the colour "now" (a tap does it too). The faces underneath change the woman. UI thread only.
 */
export default function ThenNow({ women, tone = '#C8161D', onWatch, onAll, allLabel, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 480);
  const H = Math.round(W * 1.16);
  const [at, setAt] = useState(0);
  const who = women[at];
  const reduced = useReducedMotion();
  const still = W * (1 - REST); // where the line waits: near the right side
  const x = useSharedValue(still);
  const from = useSharedValue(0);
  const dropped = useSharedValue(0); // when she last let go of the line

  // A new woman: show her "then", and move the line once so it looks like something to drag.
  useEffect(() => {
    if (reduced) {
      x.value = still;
      return;
    }
    x.value = withSequence(
      withTiming(still, { duration: 160 }),
      withDelay(300, withTiming(W * 0.6, { duration: 620, easing: SMOOTH })),
      withTiming(still, { duration: 520, easing: SMOOTH })
    );
  }, [at, still, W, reduced, x]);

  const pan = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .failOffsetY([-14, 14])
    .onStart(() => {
      from.value = x.value;
    })
    .onUpdate((e) => {
      x.value = Math.max(0, Math.min(W, from.value + e.translationX));
    })
    .onEnd((e) => {
      dropped.value = Date.now();
      x.value = withSpring(x.value + e.velocityX * 0.12 < W * 0.5 ? 0 : still, SPRING);
    });
  const flip = () => {
    if (Date.now() - dropped.value < 400) return; // a mouse also clicks when it lets go of a drag
    const to = x.value < W * 0.5 ? still : 0;
    x.value = reduced ? to : withTiming(to, { duration: 560, easing: SMOOTH });
  };

  const now = useAnimatedStyle(() => ({ width: W - Math.max(0, Math.min(W, x.value)) }));
  // Her result is read only once there is room for it: no cut-off words in the narrow strip.
  const told = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [W * 0.18, W * 0.5], [1, 0], Extrapolation.CLAMP) }));
  // At the far end the handle stays inside the card, so it can be pulled back.
  const line = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(-12, Math.min(W - 36, x.value - 24)) }] }));

  return (
    <View style={style}>
      <GestureDetector gesture={pan} touchAction="pan-y">
        <View style={{ alignItems: 'center' }}>
          <Pressable
            onPress={flip}
            pressFeedback={false}
            accessibilityRole="button"
            accessibilityLabel={`${who.name}, ${who.role}. Then: ${who.before}. Now: ${who.after}`}
            style={{ width: W, height: H, borderRadius: 28, overflow: 'hidden', backgroundColor: '#17262B' }}
          >
            <Side who={who} W={W} H={H} label="Then" text={who.before} wall="#8D9A9C" veil="rgba(23,38,43,0.45)" foot="#17262B" strip />
            <Reanimated.View style={[{ position: 'absolute', top: 0, bottom: 0, right: 0, overflow: 'hidden' }, now]}>
              <View style={{ position: 'absolute', top: 0, right: 0, width: W, height: H }}>
                <Side who={who} W={W} H={H} label="Now" text={who.after} wall={G.pink} foot={tone} big={who.big} told={told} />
              </View>
            </Reanimated.View>
            <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 48, alignItems: 'center' }, line]}>
              <View style={{ width: 3, flex: 1, backgroundColor: '#FFFFFF' }} />
              <View
                style={{
                  position: 'absolute',
                  top: H * 0.42,
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: '#FFFFFF',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="chevron-left" size={22} color={G.ink} style={{ marginRight: -6 }} />
                <MaterialIcons name="chevron-right" size={22} color={G.ink} style={{ marginLeft: -6 }} />
              </View>
            </Reanimated.View>
          </Pressable>
        </View>
      </GestureDetector>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, minHeight: 48 }}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 22 }}>
            {who.name}
          </ILText>
          <ILText role="bodySm" color={G.body} style={{ fontSize: 14, lineHeight: 20 }}>
            {who.role}
          </ILText>
        </View>
        {who.videoUrl ? (
          <Pressable
            onPress={() => onWatch({ videoUrl: who.videoUrl, title: who.after, sub: `${who.name} · ${who.role}`, autoPlay: true })}
            accessibilityRole="button"
            accessibilityLabel={`Watch ${firstName(who.name)}, ${who.time}`}
            style={{ minHeight: 48, paddingLeft: 12, paddingRight: 16, borderRadius: 24, backgroundColor: '#D3151C', flexDirection: 'row', alignItems: 'center' }}
          >
            <MaterialIcons name="play-arrow" size={20} color="#FFFFFF" />
            <ILText role="label" color="#FFFFFF" style={{ marginLeft: 4, fontSize: 14, lineHeight: 19 }}>
              Watch, {who.time}
            </ILText>
          </Pressable>
        ) : null}
      </View>

      {women.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -20, marginTop: 10 }}
          contentContainerStyle={{ paddingHorizontal: 14 }}
        >
          {women.map((w, i) => (
            <Face key={w.id} w={w} on={i === at} onPress={() => setAt(i)} />
          ))}
        </ScrollView>
      ) : null}
      {onAll ? (
        <Pressable
          onPress={onAll}
          accessibilityRole="button"
          style={{ marginTop: 14, minHeight: 52, borderRadius: 26, borderWidth: 1.5, borderColor: G.ink, alignItems: 'center', justifyContent: 'center' }}
        >
          <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 20 }}>
            {allLabel}
          </ILText>
        </Pressable>
      ) : null}
    </View>
  );
}

function Face({ w, on, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={w.name}
      style={{ width: 92, alignItems: 'center', paddingVertical: 4 }}
    >
      <View style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: on ? '#D3151C' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 70, height: 70, borderRadius: 35, overflow: 'hidden', backgroundColor: G.pink, alignItems: 'center', justifyContent: 'flex-end' }}>
          {w.photo ? (
            <Image source={w.photo} style={{ width: 70, height: 70 }} />
          ) : (
            <Image source={w.cut.img} style={{ width: 70 * w.cut.ratio, height: 70 }} resizeMode="contain" />
          )}
        </View>
      </View>
      <ILText role="label" color={G.ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ marginTop: 2, fontSize: 12, lineHeight: 18 }}>
        {firstName(w.name)}
      </ILText>
    </Pressable>
  );
}

function Side({ who, W, H, label, text, wall, veil, foot, big, strip, told }) {
  const artH = Math.round(H * 0.72);
  const cutH = who.cut ? Math.min(artH * 0.92, (W * 0.96) / who.cut.ratio) : 0;
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, width: W, height: H, backgroundColor: foot }}>
      <View style={{ height: artH, overflow: 'hidden', backgroundColor: wall, alignItems: 'center', justifyContent: 'flex-end' }}>
        {who.cut ? (
          <Image source={who.cut.img} style={{ height: cutH, width: cutH * who.cut.ratio }} resizeMode="contain" />
        ) : (
          <Image source={who.photo} style={{ position: 'absolute', top: 0, width: W, height: W }} resizeMode="cover" />
        )}
        {veil ? <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: veil }} /> : null}
        <LinearGradient colors={[`${foot}00`, foot]} style={{ position: 'absolute', left: 0, right: 0, bottom: 2, height: artH * 0.4 }} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: 4, backgroundColor: foot }} />
      </View>
      {/* "Then" keeps clear of the strip of "now" that already shows on the right */}
      <Reanimated.View style={[{ position: 'absolute', left: 20, right: strip ? W * REST + 22 : 20, bottom: 20 }, told]}>
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 14, lineHeight: 19 }}>
          {label}
        </ILText>
        {big ? (
          <ILText
            role="title"
            color="#FFFFFF"
            numberOfLines={1}
            maxFontSizeMultiplier={1}
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: 40, lineHeight: 56, letterSpacing: -1 }}
          >
            {big}
          </ILText>
        ) : null}
        <ILText
          role="title"
          color="#FFFFFF"
          numberOfLines={3}
          maxFontSizeMultiplier={1.1}
          style={{ marginTop: big ? 0 : 4, fontFamily: IL_FONTS.displayBold, fontSize: big ? 20 : 25, lineHeight: big ? 27 : 33 }}
        >
          {text}
        </ILText>
      </Reanimated.View>
    </View>
  );
}
