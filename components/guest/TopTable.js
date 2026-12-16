import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform, View, useWindowDimensions } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import Reanimated, {
  Extrapolation,
  interpolate,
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
import { videoLength } from '../../constants/videoDurations';

const TABLE = '#C8161D';
const EMPTY_CHAIR = [require('../../assets/il/stories/table/chair.webp'), 0.684];
export const SEATS = {
  'csuite:priyanka': [require('../../assets/il/stories/table/priyanka.webp'), 0.69],
  'csuite:kamini': [require('../../assets/il/stories/table/kamini.webp'), 0.62],
  'csuite:rekha': [require('../../assets/il/stories/table/rekha.webp'), 0.77],
  'csuite:radhika': [require('../../assets/il/stories/table/radhika.webp'), 0.735],
  'csuite:suma': [require('../../assets/il/stories/table/suma.webp'), 0.748],
  'csuite:varsha': [require('../../assets/il/stories/table/varsha.webp'), 0.82],
  'csuite:smriti': [require('../../assets/il/stories/table/smriti.webp'), 0.717],
  'csuite:meghna': [require('../../assets/il/stories/table/meghna.webp'), 0.608],
  'csuite:divya': [require('../../assets/il/stories/table/divya.webp'), 0.537],
  'csuite:poornima': [require('../../assets/il/stories/table/poornima.webp'), 0.642],
};

/** Her cut-out and its shape, or nothing when she has only a cover. */
export const seatOf = (item) => SEATS[item.assetKey] || item.seat || null;

/**
 * Her cut-out and its real shape. One uploaded in the CMS can have any shape; guessing it would
 * leave her floating above the table or the card's bottom edge.
 */
export function useSeat(item) {
  const cut = item ? seatOf(item) : null;
  const uri = cut?.[0]?.uri;
  const [real, setReal] = useState(0);
  useEffect(() => {
    setReal(0);
    if (!uri) return undefined;
    let on = true;
    Image.getSize(uri, (iw, ih) => on && iw && ih && setReal(iw / ih), () => {});
    return () => {
      on = false;
    };
  }, [uri]);
  return cut && [cut[0], real || cut[1]];
}

/**
 * C-suite Speaks as one round table. She turns the table with her finger: each leader comes to
 * the middle and her talk is laid out in front of her. The first chair is empty: it is hers.
 * One native scroll drives everything on the UI thread.
 */
export default function TopTable({ items, onOpen, onSeat, showSeat = true, title = 'C-suite Speaks', inset = 20, style }) {
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen - inset * 2, 580);
  const roomH = 366; // where the far edge of the table sits, at its highest
  const womanH = 282;
  const seats = showSeat ? [null, ...items] : items;
  const start = showSeat ? 1 : 0;
  const x = useSharedValue(start * W);
  const ref = useAnimatedRef();
  const onScroll = useAnimatedScrollHandler((e) => {
    if (e.layoutMeasurement?.height === 0) return; // hidden behind another page: its place has not changed
    x.value = e.contentOffset.x;
  });
  const placed = useRef(false);
  const placeStart = () => {
    if (placed.current || !start) return;
    placed.current = true;
    ref.current?.scrollTo?.({ x: start * W, animated: false });
  };

  return (
    <View style={[{ width: W, alignSelf: 'center', borderRadius: 28, backgroundColor: G.teal, overflow: 'hidden' }, style]}>
      <View style={{ width: W }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: roomH + 30 }}>
          {seats.map((s, i) => (
            <Seat key={s ? s.assetKey : 'yours'} i={i} x={x} W={W} top={roomH - womanH + 34} h={womanH} item={s} />
          ))}
        </View>
        {/* The table: one wide ellipse, so its far edge curves in front of them */}
        <View pointerEvents="none" style={{ position: 'absolute', top: roomH - 6, left: 0, right: 0, bottom: 0 }}>
          <Svg width={W} height={460}>
            <Ellipse cx={W / 2} cy={330} rx={W * 0.98} ry={326} fill="#8E0D13" />
            <Ellipse cx={W / 2} cy={340} rx={W * 0.98} ry={326} fill={TABLE} />
          </Svg>
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', top: 26, left: inset, right: inset }}>
          <ILText
            role="title"
            color="#FFFFFF"
            accessibilityRole="header"
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 }}
          >
            {title}
          </ILText>
          <ILText role="bodySm" color="#FFFFFF" style={{ marginTop: 2, fontSize: 14, lineHeight: 20 }}>
            {items.length > 1 ? `${items.length} leaders at one table. Turn it.` : 'A leader at the table.'}
          </ILText>
        </View>

        <Reanimated.ScrollView
          ref={ref}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={Platform.OS === 'web' ? undefined : { x: start * W, y: 0 }}
          onContentSizeChange={placeStart}
          onScroll={onScroll}
          scrollEventThrottle={16}
        >
          {seats.map((s, i) => (
            <Place key={s ? s.assetKey : 'yours'} item={s} W={W} top={roomH + 26} inset={inset} onPress={() => (s ? onOpen(s) : onSeat())} />
          ))}
        </Reanimated.ScrollView>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 18, flexDirection: 'row', justifyContent: 'center' }}>
          {seats.map((s, i) => (
            <Dot key={s ? s.assetKey : 'yours'} i={i} x={x} W={W} />
          ))}
        </View>
      </View>
    </View>
  );
}

// The speaker's part of a C-Suite League cover: full height, from 5% to 38% of its width.
const PORTRAIT_H = 238;
const COVER_W = ((PORTRAIT_H + 4) * 16) / 9;
const PORTRAIT_W = Math.round(COVER_W * 0.33);

function Seat({ i, x, W, top, h, item }) {
  const seat = useSeat(item);
  const cut = item ? seat : EMPTY_CHAIR;
  // No cut-out of her yet (added in the CMS): a framed picture stands at the table, cropped to the
  // speaker when we know where she is on the cover, otherwise the whole cover.
  const framed = !cut;
  const portrait = framed && item.speakerLeft;
  const w = portrait ? PORTRAIT_W + 12 : framed ? Math.min(W * 0.72, 250) : Math.min(h * cut[1], W * 0.86);
  const move = useAnimatedStyle(() => {
    const d = i - x.value / W;
    const a = Math.abs(d);
    const side = d < 0 ? -1 : 1;
    const scale = interpolate(a, [0, 1, 2], [1, 0.66, 0.5], Extrapolation.CLAMP);
    return {
      opacity: a > 2.2 ? 0 : 1,
      zIndex: 20 - Math.round(a * 5),
      transform: [
        { translateX: side * interpolate(a, [0, 1, 2], [0, W * 0.385, W * 0.72], Extrapolation.CLAMP) },
        { translateY: interpolate(a, [0, 1, 2], [0, 26, 74], Extrapolation.CLAMP) },
        { scale },
      ],
    };
  });
  const shade = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(i - x.value / W), [0, 1], [1, 0.62], Extrapolation.CLAMP),
  }));
  return (
    <Reanimated.View
      style={[{ position: 'absolute', top, left: (W - w) / 2, width: w, height: h, transformOrigin: 'center bottom' }, move]}
    >
      <Reanimated.View style={[{ flex: 1 }, shade]}>
        {portrait ? (
          <View style={{ position: 'absolute', left: 0, bottom: 26, width: w, height: PORTRAIT_H + 12, borderRadius: 20, padding: 6, backgroundColor: '#FFFDF7' }}>
            <View style={{ flex: 1, borderRadius: 14, overflow: 'hidden' }}>
              {/* YouTube's 4:3 picture has a black band above and below the 16:9 cover */}
              <Image
                source={item.img}
                style={{ position: 'absolute', width: COVER_W, height: COVER_W * 0.75, left: -COVER_W * 0.05, top: -(COVER_W * 0.75 - PORTRAIT_H) / 2 }}
                resizeMode="cover"
              />
            </View>
          </View>
        ) : framed ? (
          <View style={{ position: 'absolute', left: 0, bottom: 44, width: w, height: (w * 9) / 16 + 12, borderRadius: 16, padding: 6, backgroundColor: '#FFFDF7' }}>
            <Image source={item.img} style={{ flex: 1, width: '100%', borderRadius: 11 }} resizeMode="cover" />
          </View>
        ) : (
          <Image source={cut[0]} style={{ width: w, height: h }} resizeMode="contain" />
        )}
      </Reanimated.View>
    </Reanimated.View>
  );
}

/** What lies on the table in front of her: the talk, who she is, and the way in. */
function Place({ item, W, top, inset, onPress }) {
  const [name, field] = item ? item.who.split(' · ') : [];
  const len = item ? videoLength(item.assetKey) : '';
  return (
    <Pressable
      onPress={onPress}
      pressFeedback={false}
      accessibilityRole="button"
      accessibilityLabel={item ? `Watch ${item.title}. ${name}, ${field}. ${len}` : 'This seat is yours. See the Masterclass'}
      style={{ width: W, paddingTop: top, paddingBottom: 44, paddingHorizontal: inset + 8, alignItems: 'center' }}
    >
      <ILText role="label" color="#FFFFFF" align="center" style={{ fontSize: 16, lineHeight: 20 }}>
        {item ? `${name}, ${field}` : 'The empty chair'}
      </ILText>
      <View style={{ height: 108, justifyContent: 'center' }}>
        <ILText
          role="title"
          color="#FFFFFF"
          align="center"
          numberOfLines={3}
          maxFontSizeMultiplier={1.05}
          style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 }}
        >
          {item ? item.title : 'This seat is yours.'}
        </ILText>
      </View>
      <View
        style={{
          marginTop: 10,
          height: 50,
          borderRadius: 25,
          paddingLeft: 16,
          paddingRight: 22,
          backgroundColor: '#FFFFFF',
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <MaterialIcons name={item ? 'play-arrow' : 'event-seat'} size={22} color={G.cta} />
        <ILText role="label" color={G.ink} style={{ marginLeft: 6, fontSize: 16, lineHeight: 20 }}>
          {item ? `Watch, ${len}` : 'Start with the Masterclass'}
        </ILText>
      </View>
    </Pressable>
  );
}

function Dot({ i, x, W }) {
  const on = useAnimatedStyle(() => {
    const p = interpolate(Math.abs(i - x.value / W), [0, 1], [1, 0], Extrapolation.CLAMP);
    return { opacity: 0.45 + 0.55 * p, transform: [{ scale: 1 + 0.5 * p }] };
  });
  return <Reanimated.View style={[{ width: 6, height: 6, borderRadius: 3, marginHorizontal: 5, backgroundColor: '#FFFFFF' }, on]} />;
}
