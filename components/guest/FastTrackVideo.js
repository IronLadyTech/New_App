import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { usageTap } from '../../services/appUsage';
import { FAST_TRACK_FILM } from '../../constants/films';

const COVER = require('../../assets/il/fasttrack-cover.webp');

/** Plays in place once tapped. Mounted only then, so the page doesn't load it for nothing. */
function Player() {
  const player = useVideoPlayer(FAST_TRACK_FILM, (p) => {
    p.loop = false;
    p.play();
  });
  return <VideoView player={player} style={{ width: '100%', height: '100%', backgroundColor: '#000' }} contentFit="contain" nativeControls allowsFullscreen />;
}

/** The 25-second Fast Track video, inline: cover and play button, then the video right here. */
export default function FastTrackVideo({ style }) {
  const [on, setOn] = useState(false);
  return (
    <View style={[{ width: '100%', aspectRatio: 16 / 9, borderRadius: 18, overflow: 'hidden', backgroundColor: '#0B2C36' }, style]}>
      {on ? (
        <Player />
      ) : (
        <Pressable
          onPress={() => (usageTap('fasttrack-film'), setOn(true))}
          accessibilityRole="button"
          accessibilityLabel="Play the Fast Track video, 25 seconds"
          style={{ flex: 1 }}
        >
          <Image source={COVER} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors />
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#C8161D', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFFFFF' }}>
              <MaterialIcons name="play-arrow" size={38} color="#FFFFFF" />
            </View>
          </View>
          <View style={{ position: 'absolute', right: 10, bottom: 10, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
            <ILText role="bodySm" color="#FFFFFF" maxFontSizeMultiplier={1} style={{ fontSize: 12, lineHeight: 16 }}>
              0:25
            </ILText>
          </View>
        </Pressable>
      )}
    </View>
  );
}
