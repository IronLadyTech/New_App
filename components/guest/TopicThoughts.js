import React, { useEffect, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { STORY_TOPICS, womanById, womenFor } from '../../screens/guest/womenStories';

const TONES = {
  red: { bg: G.cta, ink: '#FFFFFF', yes: '#FFFFFF', yesInk: G.ink },
  teal: { bg: G.teal, ink: '#FFFFFF', yes: '#FFFFFF', yesInk: G.ink },
  deep: { bg: G.tealMid, ink: '#FFFFFF', yes: '#FFFFFF', yesInk: G.ink },
  pink: { bg: G.pink, ink: G.ink, yes: G.ink, yesInk: '#FFFFFF' },
};

const CARD_H = 246;
const PEEK = 10;
const TOTAL = STORY_TOPICS.length;
const COUNT = Object.fromEntries(STORY_TOPICS.map((t) => [t.id, womenFor(t.id).length]));

/** One thought. `depth` 0 is the card in her hand, 1 waits behind it. Each card owns its motion. */
function ThoughtCard({ topic, place, depth, onYes, onGone }) {
  const { width: screen } = useWindowDimensions();
  const reduced = useReducedMotion();
  const tone = TONES[topic.tone];
  const top = depth === 0;
  const x = useSharedValue(0);
  const back = useSharedValue(depth);
  const leaving = useSharedValue(false);

  useEffect(() => {
    back.value = reduced ? depth : withTiming(depth, { duration: 200 });
  }, [back, depth, reduced]);

  const leave = (dir) => {
    'worklet';
    if (leaving.value) return;
    leaving.value = true;
    if (reduced) {
      runOnJS(onGone)();
      return;
    }
    x.value = withTiming(dir * screen * 1.15, { duration: 220, easing: Easing.in(Easing.quad) }, (done) => {
      if (done) runOnJS(onGone)();
    });
  };

  // Sideways only, so the page still scrolls when she drags up or down over the card.
  const pan = Gesture.Pan()
    .enabled(top)
    .activeOffsetX([-14, 14])
    .failOffsetY([-12, 12])
    .onUpdate((e) => {
      if (!leaving.value) x.value = e.translationX;
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 80 || Math.abs(e.velocityX) > 700) leave(e.translationX < 0 ? -1 : 1);
    })
    .onFinalize(() => {
      if (!leaving.value) x.value = withSpring(0, { damping: 18, stiffness: 220 });
    });

  const move = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: back.value * PEEK },
      { rotateZ: `${(x.value / screen) * 9}deg` },
      { scaleX: 1 - back.value * 0.07 },
    ],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Reanimated.View
        pointerEvents={top ? 'auto' : 'none'}
        accessibilityElementsHidden={!top}
        importantForAccessibility={top ? 'auto' : 'no-hide-descendants'}
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: CARD_H,
            zIndex: top ? 2 : 1,
            borderRadius: 24,
            padding: 18,
            backgroundColor: tone.bg,
            justifyContent: 'space-between',
          },
          move,
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <ILText
            role="title"
            color={tone.ink}
            numberOfLines={3}
            maxFontSizeMultiplier={1.1}
            style={{ flex: 1, fontFamily: IL_FONTS.displayBold, fontSize: 25, lineHeight: 32, letterSpacing: -0.4 }}
          >
            {topic.thought}
          </ILText>
          <ILText
            role="label"
            color={tone.ink}
            maxFontSizeMultiplier={1.1}
            accessibilityLabel={`Thought ${place} of ${TOTAL}`}
            style={{ marginLeft: 12, marginTop: 6, fontSize: 14, lineHeight: 18 }}
          >
            {place}/{TOTAL}
          </ILText>
        </View>

        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {topic.faces.map((id, k) => (
              <Image
                key={id}
                source={womanById(id).photo}
                style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: tone.bg, marginLeft: k ? -10 : -2 }}
              />
            ))}
            <ILText
              role="bodySm"
              color={tone.ink}
              numberOfLines={2}
              maxFontSizeMultiplier={1.1}
              style={{ flex: 1, marginLeft: 10, fontSize: 14, lineHeight: 18 }}
            >
              {COUNT[topic.id]} women felt this too
            </ILText>
          </View>
          <View style={{ flexDirection: 'row', marginTop: 14 }}>
            <Pressable
              onPress={() => leave(-1)}
              accessibilityRole="button"
              accessibilityLabel="Not me. Show the next thought"
              style={{
                flex: 2,
                height: 48,
                borderRadius: 24,
                borderWidth: 1.5,
                borderColor: tone.ink,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ILText role="label" color={tone.ink} maxFontSizeMultiplier={1.1} style={{ fontSize: 16 }}>
                Not me
              </ILText>
            </Pressable>
            <Pressable
              onPress={onYes}
              accessibilityRole="button"
              accessibilityLabel={`Yes, that’s me. Read ${COUNT[topic.id]} women’s stories on ${topic.title}`}
              style={{
                flex: 3,
                height: 48,
                marginLeft: 10,
                borderRadius: 24,
                backgroundColor: tone.yes,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ILText role="label" color={tone.yesInk} maxFontSizeMultiplier={1.1} style={{ fontSize: 16 }}>
                Yes, that’s me
              </ILText>
            </Pressable>
          </View>
        </View>
      </Reanimated.View>
    </GestureDetector>
  );
}

/**
 * "Explore by topic" as the thoughts she has had herself, one at a time: "Not me" (or a swipe)
 * brings the next, "Yes, that's me" opens the stories of women who were stuck in the same place.
 * `onOpen(topicId)`; `onAll()` opens every woman.
 */
export default function TopicThoughts({ onOpen, onAll, style }) {
  const [turn, setTurn] = useState(0);
  return (
    <View style={style}>
      <View style={{ height: CARD_H + PEEK }}>
        {[turn + 1, turn].map((n) => {
          const topic = STORY_TOPICS[n % TOTAL];
          return (
            <ThoughtCard
              key={n}
              topic={topic}
              place={(n % TOTAL) + 1}
              depth={n - turn}
              onYes={() => onOpen(topic.id)}
              onGone={() => setTurn(n + 1)}
            />
          );
        })}
      </View>
      <Pressable
        onPress={onAll}
        accessibilityRole="button"
        style={{ marginTop: 6, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
      >
        <ILText role="label" color={G.ink} style={{ fontSize: 16 }}>
          Explore success stories
        </ILText>
        <MaterialIcons name="arrow-forward" size={18} color={G.ink} style={{ marginLeft: 8 }} />
      </Pressable>
    </View>
  );
}
