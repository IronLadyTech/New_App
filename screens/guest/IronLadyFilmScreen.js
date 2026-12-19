import React, { useEffect, useState } from 'react';
import { Image, Platform, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEventListener } from 'expo';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import Pressable from '../../components/il/Press';
import ILText from '../../components/il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { usageTap } from '../../services/appUsage';
import { useGuestActions } from './useGuestActions';
import { FAST_TRACK_FILM, IRON_LADY_FILM } from '../../constants/films';

const DARK = '#071D26';

export { IRON_LADY_FILM, FAST_TRACK_FILM };

/** The film full screen; when it ends, the Masterclass is one tap away. */
export default function IronLadyFilmScreen() {
  const navigation = useNavigation();
  const fastTrack = useRoute()?.params?.film === 'fasttrack';
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const { goProgram } = useGuestActions();
  const [ended, setEnded] = useState(false);
  const player = useVideoPlayer(fastTrack ? FAST_TRACK_FILM : IRON_LADY_FILM, (p) => {
    p.loop = false;
    p.play();
  });
  useEventListener(player, 'playToEnd', () => setEnded(true));

  useEffect(() => {
    usageTap(fastTrack ? 'fasttrack-film' : 'film');
  }, []);

  const landscape = W > H;
  const vw = landscape ? Math.min(W, H * (16 / 9)) : W;
  const vh = Math.round(vw * (9 / 16));
  const book = () => {
    navigation.goBack();
    goProgram('mc');
  };
  const fast = () => {
    navigation.goBack();
    goProgram('100bm');
  };
  const again = () => {
    setEnded(false);
    player.currentTime = 0;
    player.play();
  };

  return (
    <View style={{ flex: 1, backgroundColor: DARK }}>
      <StatusBar style="light" />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {ended ? (
          <View style={{ alignSelf: 'stretch' }}>
            {fastTrack ? <FastTrackEnd onReserve={fast} onAgain={again} /> : <EndCard onBook={book} onFast={fast} onAgain={again} />}
          </View>
        ) : (
          <VideoView player={player} style={{ width: vw, height: vh, backgroundColor: '#000' }} contentFit="contain" nativeControls allowsFullscreen />
        )}
      </View>
      <Pressable
        onPress={() => navigation.goBack()}
        accessibilityRole="button"
        accessibilityLabel="Close the film"
        style={{ position: 'absolute', top: insets.top + 8, right: 12, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
      >
        <MaterialIcons name="close" size={26} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

/** After the Fast Track video: reserve the free seat, on the 100 Board Members page. */
function FastTrackEnd({ onReserve, onAgain }) {
  return (
    <Reanimated.View entering={FadeIn.duration(400)} style={{ paddingHorizontal: 28 }}>
      <Reanimated.View entering={FadeInDown.delay(100).duration(500)}>
        <View style={{ alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4, transform: [{ rotate: '-4deg' }] }}>
          <ILText role="label" color={G.cta} maxFontSizeMultiplier={1} style={{ fontSize: 18, lineHeight: 22, letterSpacing: 3 }}>
            FREE
          </ILText>
        </View>
        <ILText role="display" color="#FFFFFF" style={{ marginTop: 16, fontFamily: IL_FONTS.displayBold, fontSize: 36, lineHeight: 42 }}>
          Take the Boardroom Chair.
        </ILText>
        <ILText role="body" color="rgba(255,255,255,0.85)" style={{ marginTop: 12, fontSize: 18, lineHeight: 26 }}>
          Mon–Tue or Thu–Fri. Day 2 is live, 8–9 PM.
        </ILText>
      </Reanimated.View>
      <Reanimated.View entering={FadeInDown.delay(500).duration(500)}>
        <Pressable
          onPress={onReserve}
          accessibilityRole="button"
          style={{ marginTop: 24, minHeight: 54, borderRadius: 27, backgroundColor: G.cta, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}
        >
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 17, lineHeight: 22 }}>
            Reserve My Free Seat
          </ILText>
          <MaterialIcons name="arrow-forward" size={20} color="#FFFFFF" style={{ marginLeft: 8 }} />
        </Pressable>
        <Pressable
          onPress={onAgain}
          accessibilityRole="button"
          style={{ marginTop: 10, minHeight: 48, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}
        >
          <MaterialIcons name="replay" size={20} color="#FFFFFF" />
          <ILText role="label" color="#FFFFFF" style={{ marginLeft: 6, fontSize: 16, lineHeight: 21 }}>
            Watch Again
          </ILText>
        </Pressable>
      </Reanimated.View>
    </Reanimated.View>
  );
}

function EndCard({ onBook, onFast, onAgain }) {
  return (
    <Reanimated.View entering={FadeIn.duration(400)} style={{ paddingHorizontal: 28 }}>
      <Reanimated.View entering={FadeInDown.delay(100).duration(500)}>
        <View style={{ flexDirection: 'row', marginBottom: 14 }}>
          <Image source={require('../../assets/il/launch-iron.png')} style={{ width: 61, height: 30 }} />
          <Image source={require('../../assets/il/launch-lady.png')} style={{ width: 61, height: 30, marginLeft: 9 }} />
        </View>
        <ILText role="display" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 36, lineHeight: 42 }}>
          A Million Women at the Top.
        </ILText>
      </Reanimated.View>
      <Reanimated.View entering={FadeInDown.delay(500).duration(500)}>
        <ILText role="body" color="rgba(255,255,255,0.85)" style={{ marginTop: 12, fontSize: 18, lineHeight: 26 }}>
          Your journey begins with two live evenings.
        </ILText>
        <Pressable
          onPress={onBook}
          accessibilityRole="button"
          style={{ marginTop: 24, minHeight: 54, borderRadius: 27, backgroundColor: G.cta, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}
        >
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 17, lineHeight: 22 }}>
            Book My Masterclass Seat
          </ILText>
          <MaterialIcons name="arrow-forward" size={20} color="#FFFFFF" style={{ marginLeft: 8 }} />
        </Pressable>
        {onFast ? (
          <Pressable
            onPress={onFast}
            accessibilityRole="button"
            accessibilityLabel="Free: 100 Board Members Fast Track session"
            style={{ marginTop: 10, minHeight: 54, borderRadius: 27, borderWidth: 1.5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}
          >
            <View style={{ backgroundColor: '#FFFFFF', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1, marginRight: 8 }}>
              <ILText role="label" color={G.cta} maxFontSizeMultiplier={1} style={{ fontSize: 13, lineHeight: 17, letterSpacing: 1 }}>
                FREE
              </ILText>
            </View>
            <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
              100 Board Members Fast Track
            </ILText>
          </Pressable>
        ) : null}
        <Pressable
          onPress={onAgain}
          accessibilityRole="button"
          style={{ marginTop: 10, minHeight: 48, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}
        >
          <MaterialIcons name="replay" size={20} color="#FFFFFF" />
          <ILText role="label" color="#FFFFFF" style={{ marginLeft: 6, fontSize: 16, lineHeight: 21 }}>
            Watch Again
          </ILText>
        </Pressable>
      </Reanimated.View>
    </Reanimated.View>
  );
}
