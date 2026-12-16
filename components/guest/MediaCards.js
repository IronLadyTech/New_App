import React from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { videoLength } from '../../constants/videoDurations';
import { getWatchMeta } from '../../constants/watchMeta';
import { useSeat } from './TopTable';

const CARD = { borderRadius: 24, backgroundColor: '#FFFFFF', overflow: 'hidden' };
const WALLS = [G.pink, '#C8161D', G.tealMid];

function PlayPill({ label }) {
  return (
    <View style={{ alignSelf: 'flex-start', height: 44, borderRadius: 22, paddingLeft: 12, paddingRight: 18, backgroundColor: '#D3151C', flexDirection: 'row', alignItems: 'center' }}>
      <MaterialIcons name="play-arrow" size={22} color="#FFFFFF" />
      <ILText role="label" color="#FFFFFF" maxFontSizeMultiplier={1.1} style={{ marginLeft: 4, fontSize: 16, lineHeight: 21 }}>
        {label}
      </ILText>
    </View>
  );
}

/** One podcast episode: its cover (which carries the title), the guest, one lesson, and Play. */
export function EpisodeCard({ item, onPress }) {
  const [name, field] = item.person.split(' · ');
  const learn = getWatchMeta({ assetKey: item.assetKey }).takeaways[0];
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Play ${item.title}. ${name}. ${item.min}`} style={CARD}>
      <View style={{ aspectRatio: 16 / 9, backgroundColor: '#000000' }}>
        <Image source={item.img} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" />
      </View>
      <View style={{ padding: 20 }}>
        <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 30 }}>
          {name}
        </ILText>
        {field ? (
          <ILText role="bodySm" color={G.body} style={{ fontSize: 14, lineHeight: 20 }}>
            {field[0].toUpperCase() + field.slice(1)}
          </ILText>
        ) : null}
        <ILText role="body" color={G.ink} style={{ marginTop: 12, marginBottom: 18, fontSize: 16, lineHeight: 24 }}>
          {learn || item.title}
        </ILText>
        <PlayPill label={`Play, ${item.min}`} />
      </View>
    </Pressable>
  );
}

/** One C-suite talk: the leader on the left, her idea, her name and Play on the right. */
export function TalkCard({ item, index, onPress }) {
  const [name, field] = item.who.split(' · ');
  const min = videoLength(item.assetKey, '');
  const seat = useSeat(item);
  const { width: screen } = useWindowDimensions();
  const wall = Math.round((screen - 40) * 0.37);
  const tall = seat ? Math.min(190, (wall - 2) / seat[1]) : 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Play ${item.title}. ${name}${min ? `, ${min}` : ''}`}
      style={[CARD, seat ? { flexDirection: 'row', minHeight: 204 } : null]}
    >
      {seat ? (
        <View style={{ width: wall, backgroundColor: WALLS[index % WALLS.length], alignItems: 'center', justifyContent: 'flex-end' }}>
          <Image source={seat[0]} style={{ width: tall * seat[1], height: tall }} resizeMode="contain" />
        </View>
      ) : (
        <View style={{ aspectRatio: 16 / 9, backgroundColor: G.ink }}>
          <Image source={item.img} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" />
        </View>
      )}
      <View style={{ flex: seat ? 1 : undefined, padding: 18, justifyContent: 'center' }}>
        <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 19, lineHeight: 26 }}>
          {item.title}
        </ILText>
        <ILText role="label" color={G.ink} style={{ marginTop: 10, fontSize: 14, lineHeight: 19 }}>
          {name}
        </ILText>
        <ILText role="bodySm" color={G.body} style={{ marginBottom: 14, fontSize: 14, lineHeight: 19 }}>
          {field || 'Iron Lady'}
        </ILText>
        <PlayPill label={min ? `Play, ${min}` : 'Play'} />
      </View>
    </Pressable>
  );
}
