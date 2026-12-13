import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Circle, Path } from 'react-native-svg';
import Reanimated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { firstName, womanById } from '../../screens/guest/womenStories';
import useProfilePhoto from './useProfilePhoto';

/** LEP women whose portraits are cut out, and the word written behind each of them. */
const WOMEN = [
  ['buvaneswari', '₹5Cr'],
  ['458', 'Bonus'],
  ['malini', 'Back'],
]
  .map(([id, word]) => ({ ...womanById(id), word }))
  .filter((w) => w.cut);

const TURN_MS = 6000;

/**
 * Home's opening picture. First her own place: a question mark until she adds her photo, then she
 * stands there herself. After her come the women who did LEP, each with her result. A tap on a
 * woman opens her story; a tap on her own place adds the photo, or opens her profile.
 */
export default function WomenStage({ width, height, me, onOpen, onMe, style, wordScale = 1 }) {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const { photo, add, busy } = useProfilePhoto();
  const cast = [{ id: 'me', me: true, name: me, word: photo ? 'Next' : 'You' }, ...WOMEN];
  const n = cast.length;
  const [own, setOwn] = useState(0); // counts on without end, so the last gives way to the first
  const at = useSharedValue(0);
  const rise = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    if (!reduced) rise.value = withDelay(350, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [reduced, rise]);
  useEffect(() => {
    if (reduced || !focused || busy) return undefined;
    const t = setInterval(() => setOwn((i) => i + 1), TURN_MS);
    return () => clearInterval(t);
  }, [reduced, focused, busy]);
  // A new photo: go to her at once.
  useEffect(() => {
    if (photo) setOwn((i) => (i % n ? i + n - (i % n) : i));
  }, [photo, n]);
  useEffect(() => {
    at.value = reduced ? own : withTiming(own, { duration: 520, easing: Easing.inOut(Easing.cubic) });
  }, [own, reduced, at]);

  const now = cast[own % n];
  const disc = Math.min(width * 1.02, height * 0.8);
  const glow = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(rise.value, [0, 1], [0.5, 1]) }], opacity: rise.value }));
  const asks = now.me && !photo;
  const press = () => {
    if (!now.me) onOpen(now);
    else if (photo) onMe?.();
    else add();
  };
  const spoken = now.me
    ? photo
      ? 'You are next. Open your profile'
      : 'Your place is empty. Add your photo'
    : `${now.name}, ${now.role}. ${now.after}. Read her story`;

  return (
    <Pressable onPress={press} accessibilityRole="button" accessibilityLabel={spoken} style={[{ width, height }, style]}>
      <Reanimated.View
        style={[{ position: 'absolute', bottom: 0, left: (width - disc) / 2, width: disc, height: disc, borderRadius: disc / 2, backgroundColor: '#C8161D' }, glow]}
      />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden', borderBottomLeftRadius: disc / 2, borderBottomRightRadius: disc / 2 }}>
        {cast.map((w, i) => (
          <Woman key={w.id} w={w} i={i} n={n} pos={at} rise={rise} width={width} height={height} disc={disc} photo={photo} wordScale={wordScale} />
        ))}
      </View>
      <View style={{ position: 'absolute', left: -10, right: -10, bottom: 6, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 32, borderRadius: 16, backgroundColor: '#FFFDF7', paddingLeft: asks ? 9 : 13, paddingRight: asks ? 13 : 6 }}>
          {asks ? <MaterialIcons name="add-a-photo" size={16} color={G.cta} style={{ marginRight: 6 }} /> : null}
          <ILText role="label" color={G.ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 18 }}>
            {asks ? (busy ? 'One moment' : 'Add your photo') : firstName(now.name || 'You')}
          </ILText>
          {asks ? null : <MaterialIcons name="chevron-right" size={18} color={G.cta} />}
        </View>
      </View>
    </Pressable>
  );
}

/** How far place i is from the one on stage, the short way round. */
function away(v, i, n) {
  'worklet';
  const d = Math.abs((v % n) - i);
  return Math.min(d, n - d);
}

function Woman({ w, i, n, pos, rise, width, height, disc, photo, wordScale }) {
  const size = Math.min(width * 0.4 * wordScale, (width * 1.5 * wordScale) / Math.max(3, w.word.length));
  const body = useAnimatedStyle(() => {
    const p = interpolate(away(pos.value, i, n), [0, 0.55], [1, 0], Extrapolation.CLAMP);
    return { opacity: p, transform: [{ translateY: (1 - p) * 34 + (1 - rise.value) * 60 }, { scale: 0.94 + p * 0.06 }] };
  });
  const word = useAnimatedStyle(() => {
    const p = interpolate(away(pos.value, i, n), [0, 0.5], [1, 0], Extrapolation.CLAMP);
    return { opacity: p * rise.value, transform: [{ translateY: (1 - p) * -18 }] };
  });
  return (
    <>
      <Reanimated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' }, word]}>
        <ILText role="title" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: size, lineHeight: size * 1.3, letterSpacing: -1 }}>
          {w.word}
        </ILText>
      </Reanimated.View>
      <Reanimated.View style={[{ position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center' }, body]}>
        {w.me ? <Me photo={photo} disc={disc} /> : <Portrait w={w} width={width} height={height} />}
      </Reanimated.View>
    </>
  );
}

function Portrait({ w, width, height }) {
  const h = Math.min(height * 0.72, (width * 1.04) / w.cut.ratio);
  return <Image source={w.cut.img} style={{ height: h, width: h * w.cut.ratio }} resizeMode="contain" />;
}

/** Her own photo in the red ring, or the outline of a woman with a question where her face will be. */
function Me({ photo, disc }) {
  if (photo) {
    const d = disc - 12;
    return <Image source={{ uri: photo }} style={{ width: d, height: d, borderRadius: d / 2, marginBottom: 6, backgroundColor: G.pink }} resizeMode="cover" />;
  }
  const h = disc * 0.92;
  return (
    <View style={{ width: h, height: h }}>
      <Svg width={h} height={h} viewBox="0 0 100 100">
        <Path
          d="M50 8 C27 8 23 28 24 46 C24.5 58 20 66 17 71 C24 75 34 74 39 71 L39 72 C30 78 10 78 5 100 L95 100 C90 78 70 78 61 72 L61 71 C66 74 76 75 83 71 C80 66 75.5 58 76 46 C77 28 73 8 50 8 Z"
          fill="#113744"
        />
        <Circle cx={50} cy={42} r={22} fill="#F8D6D4" />
      </Svg>
      <ILText
        role="title"
        color="#C8161D"
        align="center"
        maxFontSizeMultiplier={1}
        style={{ position: 'absolute', top: h * 0.21, left: 0, right: 0, fontFamily: IL_FONTS.displayBold, fontSize: h * 0.31, lineHeight: h * 0.41 }}
      >
        ?
      </ILText>
    </View>
  );
}
