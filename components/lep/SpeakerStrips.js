import React, { useEffect, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Reanimated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { SEATS } from '../guest/TopTable';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

// [wall, words, floor]
const WALLS = [
  ['#C8161D', '#FFFFFF', '#8E0D13'],
  [G.tealMid, '#FFFFFF', '#0E3C48'],
  [G.teal, '#FFFFFF', '#0A2028'],
];
const SLIM = 62;
const H = 316;

/**
 * Three talks as tall doors side by side. One stands open with its speaker and her idea; a tap on
 * another slides it open. items: { assetKey, title, who, time, locked }.
 */
export default function SpeakerStrips({ items, onOpen, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - 40, 520);
  const list = items.filter((it) => SEATS[it.assetKey]).slice(0, 3);
  const [open, setOpen] = useState(0);
  const wide = W - (list.length - 1) * (SLIM + 8);
  return (
    <View style={[{ width: W, alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between' }, style]}>
      {list.map((it, i) => (
        <Door key={it.assetKey} it={it} look={WALLS[i % 3]} on={i === open} wide={wide} onPress={() => (i === open ? onOpen(it) : setOpen(i))} />
      ))}
    </View>
  );
}

function Door({ it, look, on, wide, onPress }) {
  const [wall, ink, foot] = look;
  const reduced = useReducedMotion();
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    p.value = reduced ? Number(on) : withTiming(Number(on), { duration: 420, easing: Easing.bezier(0.3, 0, 0.1, 1) });
  }, [on, reduced, p]);
  const [img, ratio] = SEATS[it.assetKey];
  const cutH = Math.min(196, (wide * 0.94) / ratio);
  const box = useAnimatedStyle(() => ({ width: interpolate(p.value, [0, 1], [SLIM, wide]) }));
  const words = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0.55, 1], [0, 1], Extrapolation.CLAMP) }));
  // She is laid out at the open width; a narrow door shows the middle of her.
  const her = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(p.value, [0, 1], [(SLIM - wide) / 2, 0]) }] }));
  const name = it.who.split(' · ')[0];
  const small = it.title.length > 40;
  return (
    <Reanimated.View style={[{ height: H, borderRadius: 22, overflow: 'hidden', backgroundColor: wall }, box]}>
      <Pressable
        onPress={onPress}
        pressFeedback={false}
        accessibilityRole="button"
        accessibilityState={{ expanded: on }}
        accessibilityLabel={`${name}. ${it.title}. ${on ? (it.locked ? 'Enroll to open' : 'Play') : 'Show this talk'}`}
        style={{ flex: 1 }}
      >
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', bottom: 0, left: 0, width: wide, height: cutH, alignItems: 'center' }, her]}>
          <Image source={img} style={{ width: cutH * ratio, height: cutH, opacity: on ? 1 : 0.8 }} resizeMode="contain" />
        </Reanimated.View>
        <LinearGradient pointerEvents="none" colors={[`${foot}00`, foot]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 96 }} />
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', top: 14, left: 14, width: wide - 28 }, words]}>
          <ILText role="title" color={ink} numberOfLines={4} maxFontSizeMultiplier={1.05} style={{ fontFamily: IL_FONTS.displayBold, fontSize: small ? 17 : 22, lineHeight: small ? 23 : 29 }}>
            {it.title}
          </ILText>
        </Reanimated.View>
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', left: 14, bottom: 14, width: wide - 28, flexDirection: 'row', alignItems: 'center' }, words]}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <ILText role="label" color={ink} numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ fontSize: 14, lineHeight: 19 }}>
              {name}
            </ILText>
            <ILText role="bodySm" color={ink} numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ fontSize: 13, lineHeight: 18 }}>
              {it.locked ? 'Enroll to open' : it.time}
            </ILText>
          </View>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name={it.locked ? 'lock' : 'play-arrow'} size={it.locked ? 20 : 26} color={G.cta} />
          </View>
        </Reanimated.View>
      </Pressable>
    </Reanimated.View>
  );
}
