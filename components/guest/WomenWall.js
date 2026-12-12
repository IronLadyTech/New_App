import React, { useCallback, useMemo } from 'react';
import { FlatList, Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { firstName } from '../../screens/guest/womenStories';

const GAP = 6;
const SIDE = 12;

/**
 * A wall of faces: one large, two small, then the other way round. Her result is
 * written on her picture.
 */
export default function WomenWall({ women, W: full, onOpen, header, footer, bottom, onScroll }) {
  const W = full - SIDE * 2;
  const rows = useMemo(() => {
    // The women whose photo we do not have are spread through the wall, one small tile at a time.
    const seen = women.filter((w) => w.photo || w.cut);
    const rest = women.filter((w) => !w.photo && !w.cut);
    const order = [];
    while (seen.length || rest.length) {
      const row = seen.splice(0, 2);
      const plain = seen.length < rest.length * 2 + 1 || order.length % 2 === 1;
      row.push(...(plain && rest.length ? rest : seen).splice(0, 1));
      while (row.length < 3 && (seen.length || rest.length)) row.push((seen.length ? seen : rest).shift());
      order.push(row);
    }
    return order;
  }, [women]);
  const small = (W - GAP * 2) / 3;
  const big = small * 2 + GAP;
  const h = Math.round(small * 1.12);
  const tall = h * 2 + GAP;
  const renderItem = useCallback(
    ({ item: r, index }) => {
      const kind = r.length < 3 ? 1 : index % 4;
      if (kind === 1 || kind === 3) {
        const w = r.length < 3 ? (W - GAP * (r.length - 1)) / r.length : small;
        return (
          <View style={{ flexDirection: 'row', marginHorizontal: SIDE, marginBottom: GAP }}>
            {r.map((x, i) => (
              <Tile key={x.id} woman={x} w={w} h={r.length < 3 ? tall * 0.7 : h} left={i ? GAP : 0} onPress={onOpen} />
            ))}
          </View>
        );
      }
      const two = (
        <View key="two" style={{ marginLeft: kind ? 0 : GAP, marginRight: kind ? GAP : 0 }}>
          <Tile woman={r[1]} w={small} h={h} onPress={onOpen} />
          <View style={{ height: GAP }} />
          <Tile woman={r[2]} w={small} h={h} onPress={onOpen} />
        </View>
      );
      const one = <Tile key="one" woman={r[0]} w={big} h={tall} large onPress={onOpen} />;
      return <View style={{ flexDirection: 'row', marginHorizontal: SIDE, marginBottom: GAP }}>{kind ? [two, one] : [one, two]}</View>;
    },
    [W, small, big, h, tall, onOpen]
  );
  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r[0].id}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      showsVerticalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={16}
      initialNumToRender={4}
      windowSize={7}
      contentContainerStyle={{ paddingBottom: bottom }}
      style={{ flex: 1, width: full }}
    />
  );
}

/** Her portrait filling a box. With no photo, her result (or first letter) stands in: never another face. */
function Portrait({ woman, w, h, letter = 0.42, soft }) {
  if (woman.photo) return <Image source={woman.photo} style={{ width: w, height: h }} resizeMode="cover" />;
  if (woman.cut) {
    const r = woman.cut.ratio;
    const ih = Math.min(h * 0.94, (w * 1.1) / r);
    return (
      <View style={{ width: w, height: h, backgroundColor: '#D5D8D6', alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
        <Image source={woman.cut.img} style={{ height: ih, width: ih * r }} resizeMode="contain" />
      </View>
    );
  }
  const word = letter ? woman.big || woman.name.replace(/^(Dr\.?|Captain|Lt Col)\s+/i, '')[0] : '';
  const size = Math.min(h * letter, (w * 1.5) / Math.max(2.4, word.length));
  return (
    <View style={{ width: w, height: h, backgroundColor: soft ? '#FFFDF7' : G.teal, alignItems: 'center', justifyContent: 'center' }}>
      <ILText role="title" color={soft ? '#C8161D' : '#FFFFFF'} align="center" numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: size, lineHeight: size * 1.3 }}>
        {word}
      </ILText>
    </View>
  );
}

/** Only a result that is clear on its own: an amount, a percentage or a title. */
const telling = (big) => Boolean(big) && /[₹$%]|^(Board|AVP|VP|CXO|C-suite)$/.test(big);

function Tile({ woman, w, h, left = 0, large, onPress }) {
  const pictured = woman.photo || woman.cut;
  return (
    <Pressable
      onPress={() => onPress(woman)}
      pressFeedback={false}
      accessibilityRole="button"
      accessibilityLabel={`${woman.name}, ${woman.role}. ${woman.after}. Open`}
      style={{ width: w, height: h, marginLeft: left, borderRadius: large ? 22 : 16, overflow: 'hidden' }}
    >
      <Portrait woman={telling(woman.big) ? woman : { ...woman, big: null }} w={w} h={h} letter={0.3} soft />
      {pictured ? <LinearGradient pointerEvents="none" colors={['rgba(10,32,40,0)', 'rgba(10,32,40,0.82)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h * 0.55 }} /> : null}
      <View pointerEvents="none" style={{ position: 'absolute', left: large ? 16 : 9, right: 6, bottom: large ? 14 : 7 }}>
        {pictured && telling(woman.big) ? (
          <ILText role="title" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: large ? 38 : 21, lineHeight: large ? 46 : 26, letterSpacing: -0.5 }}>
            {woman.big}
          </ILText>
        ) : null}
        <ILText role="label" color={pictured ? '#FFFFFF' : G.ink} numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ fontSize: large ? 16 : 13, lineHeight: large ? 21 : 17 }}>
          {large ? woman.name : firstName(woman.name)}
        </ILText>
      </View>
    </Pressable>
  );
}
