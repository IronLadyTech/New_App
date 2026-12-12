import React, { useRef, useState } from 'react';
import { Image, Platform, View, useWindowDimensions } from 'react-native';
import Reanimated, {
  Extrapolation,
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
import { useBlockEntered } from '../il/RevealScroll';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G, af } from '../../constants/guestTheme';

/** Card colours: the brand's own, so the black-and-white portraits carry the page. */
const TONES = {
  red: { bg: G.cta, word: '#FFFFFF' },
  teal: { bg: G.teal, word: G.pink },
  pink: { bg: G.pink, word: G.cta },
  deep: { bg: G.tealMid, word: G.page },
};

const PANEL_H = 138;

/**
 * Stories as a fan of cards: her result is written huge, and she stands in front of it.
 * Swiping turns the fan; the word and the portrait travel at different speeds, so each card
 * opens like a page with depth. UI thread only (Reanimated); reduced motion gives a flat row.
 *
 * `inset` is the page's side padding: the deck bleeds to the screen edges.
 */
export default function StoryDeck({ items, onOpen, inset = 20, light, style }) {
  const { width: screen } = useWindowDimensions();
  const cardW = Math.round(Math.min(screen * 0.68, 320));
  const cardH = Math.round(cardW * 1.66);
  const gap = 12;
  const snap = cardW + gap;
  const side = (screen - snap) / 2;
  const x = useSharedValue(0);
  const ref = useAnimatedRef();
  const reduced = useReducedMotion();
  const entered = useBlockEntered();
  const [index, setIndex] = useState(0);
  const last = items.length - 1;

  const onScroll = useAnimatedScrollHandler((e) => {
    if (e.layoutMeasurement?.height === 0) return; // hidden behind another page: its place has not changed
    x.value = e.contentOffset.x;
  });
  useAnimatedReaction(
    () => Math.max(0, Math.min(last, Math.round(x.value / snap))),
    (i, prev) => {
      if (i !== prev) runOnJS(setIndex)(i);
    },
    [snap, last]
  );
  // Opens on the second card, so there is one on each side of it.
  const placed = useRef(false);
  const placeStart = () => {
    if (placed.current || items.length < 3) return;
    placed.current = true;
    ref.current?.scrollTo?.({ x: snap, animated: false });
  };
  const goTo = (i) => ref.current?.scrollTo?.({ x: i * snap, animated: true });

  return (
    <View style={[{ marginHorizontal: -inset }, style]}>
      <Reanimated.ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={snap}
        decelerationRate="fast"
        disableIntervalMomentum
        onScroll={onScroll}
        onContentSizeChange={placeStart}
        scrollEventThrottle={16}
        style={Platform.OS === 'web' ? { scrollSnapType: 'x mandatory' } : null}
        contentContainerStyle={{ paddingHorizontal: side, paddingTop: 10, paddingBottom: 26 }}
      >
        {items.map((s, i) => (
          <StoryCard
            key={s.id}
            story={s}
            i={i}
            x={x}
            snap={snap}
            width={cardW}
            height={cardH}
            gap={gap}
            reduced={reduced}
            entered={entered}
            centred={i === index}
            onPress={() => (i === index ? onOpen(s) : goTo(i))}
          />
        ))}
      </Reanimated.ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: inset }}>
        <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: light ? 'rgba(255,255,255,0.3)' : G.line, overflow: 'hidden' }}>
          <Progress x={x} snap={snap} count={items.length} />
        </View>
        <RoundArrow name="arrow-back" label="Previous story" off={index === 0} onPress={() => goTo(index - 1)} />
        <RoundArrow name="arrow-forward" label="Next story" off={index === last} onPress={() => goTo(index + 1)} />
      </View>
    </View>
  );
}

function StoryCard({ story, i, x, snap, width, height, gap, reduced, entered, centred, onPress }) {
  const tone = TONES[story.tone] || TONES.teal;
  const artH = height - PANEL_H;
  // Size the word to the card: shorter words are drawn bigger.
  const wordSize = Math.round(Math.min(width * 0.42, (width * 1.5) / Math.max(3, story.word.length)));
  const ratio = story.ratio || 1.15;
  const figureW = width * 1.04;
  const figureH = Math.min(figureW / ratio, artH * 0.69);

  const turn = useAnimatedStyle(() => {
    if (reduced) return {};
    const d = x.value / snap - i;
    // The cards arrive as one pile and spread into the fan as the section scrolls up.
    const pile = entered ? interpolate(entered.value, [180, 520], [1, 0], Extrapolation.CLAMP) : 0;
    return {
      transform: [
        { translateX: d * snap * 0.94 * pile },
        { translateY: interpolate(Math.abs(d), [0, 1, 2], [0, 18, 52], Extrapolation.CLAMP) },
        { rotateZ: `${interpolate(d, [-2, 0, 2], [10, 0, -10], Extrapolation.CLAMP)}deg` },
        { scale: interpolate(Math.abs(d), [0, 1], [1, 0.93], Extrapolation.CLAMP) },
      ],
    };
  });
  const wordMove = useAnimatedStyle(() => {
    if (reduced) return {};
    const d = x.value / snap - i;
    return { transform: [{ translateX: interpolate(d, [-1, 0, 1], [-width * 0.34, 0, width * 0.34]) }] };
  });
  const figureMove = useAnimatedStyle(() => {
    if (reduced) return {};
    const d = x.value / snap - i;
    return {
      transform: [
        { translateX: interpolate(d, [-1, 0, 1], [width * 0.14, 0, -width * 0.14]) },
        { translateY: interpolate(Math.abs(d), [0, 1], [0, 30], Extrapolation.CLAMP) },
      ],
    };
  });

  // The still frame is what the browser snaps to; only the card inside it moves.
  return (
    <View style={[{ width, height, marginHorizontal: gap / 2, zIndex: 20 - i }, Platform.OS === 'web' ? { scrollSnapAlign: 'center' } : null]}>
      <Reanimated.View style={turn}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={
          centred ? `Play ${story.name}'s story. ${story.result}. ${story.time}` : `Show ${story.name}'s story`
        }
        style={{ width, height, borderRadius: 28, overflow: 'hidden', backgroundColor: tone.bg }}
      >
        <View style={{ height: artH, overflow: 'hidden' }}>
          <Reanimated.View style={[{ position: 'absolute', top: 6, left: -width, right: -width, alignItems: 'center' }, wordMove]}>
            <ILText
              role="title"
              color={tone.word}
              numberOfLines={1}
              maxFontSizeMultiplier={1}
              style={[
                af,
                {
                  fontFamily: IL_FONTS.displayBold,
                  fontSize: wordSize,
                  lineHeight: Math.round(wordSize * 1.2),
                  letterSpacing: -wordSize * 0.035,
                },
              ]}
            >
              {story.word}
            </ILText>
          </Reanimated.View>
          <Reanimated.View
            style={[{ position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center' }, figureMove]}
          >
            <Image source={story.img} style={{ width: figureH * ratio, height: figureH }} resizeMode="contain" />
          </Reanimated.View>
        </View>
        <View style={{ height: PANEL_H, backgroundColor: G.white, paddingHorizontal: 18, paddingTop: 16 }}>
          <ILText
            role="title"
            color={G.ink}
            numberOfLines={2}
            maxFontSizeMultiplier={1.15}
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: 18, lineHeight: 23, letterSpacing: -0.2, paddingRight: 46 }}
          >
            {story.result}
          </ILText>
          <View style={{ position: 'absolute', left: 18, right: 18, bottom: 16 }}>
            <ILText role="label" color={G.ink} numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontSize: 14 }}>
              {story.name}
            </ILText>
            <ILText
              role="bodySm"
              color={G.meta}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
              style={{ fontSize: 12, lineHeight: 17, paddingRight: 44 }}
            >
              {story.role}
            </ILText>
          </View>
          <ILText role="bodySm" color={G.meta} style={{ position: 'absolute', right: 18, bottom: 16, fontSize: 12, lineHeight: 17 }}>
            {story.time}
          </ILText>
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: 16,
            bottom: PANEL_H - 28,
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: story.tone === 'red' ? G.teal : G.cta,
            borderWidth: 4,
            borderColor: G.white,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialIcons name="play-arrow" size={28} color="#FFFFFF" />
        </View>
      </Pressable>
      </Reanimated.View>
    </View>
  );
}

function Progress({ x, snap, count }) {
  const bar = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(1, x.value / (snap * Math.max(1, count - 1))));
    return { left: `${p * (100 - 100 / count)}%` };
  });
  return (
    <Reanimated.View
      style={[{ position: 'absolute', top: 0, bottom: 0, width: `${100 / count}%`, borderRadius: 2, backgroundColor: G.cta }, bar]}
    />
  );
}

function RoundArrow({ name, label, off, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off }}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        marginLeft: 10,
        borderWidth: 1,
        borderColor: G.dash,
        backgroundColor: G.white,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: off ? 0.4 : 1,
      }}
    >
      <MaterialIcons name={name} size={18} color={G.ink} />
    </Pressable>
  );
}
