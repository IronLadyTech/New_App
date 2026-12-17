import React from 'react';
import { Image, Linking, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, { runOnJS, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import Pressable from '../../components/il/Press';
import ILText from '../../components/il/ILText';
import { Band, RevealBlocks, RevealProvider } from '../../components/il/RevealScroll';
import { FloatingBar, HeroProvider, HeroTop, useBackBarPad, useHeroBar } from '../../components/il/ChessHero';
import AboutFilm from '../../components/about/AboutFilm';
import { Climb, LeaderPoster, LitWords, MovingPhoto, Rooms, Title } from '../../components/about/AboutStory';
import PawnToQueen from '../../components/about/PawnToQueen';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { G } from '../../constants/guestTheme';
import { findTabNavigator } from '../../utils/tabReturn';
import { GuestBackBar, Page } from './GuestBits';

/* The people, the photos and the years are from iamironlady.com, About us (read 17 Dec 2026). */
const SUVARNA = {
  name: 'Suvarna Hegde',
  role: 'Founder & CEO',
  photo: require('../../assets/il/about/suvarna.webp'),
  line: 'She Teaches Women to Win at Business War.',
  about:
    'She led large technology projects at Infosys, Robert Bosch and Philips before starting Iron Lady. Since then she has coached hundreds of founders and CEOs, and thousands of women leaders.',
};
const RAJESH = {
  name: 'Rajesh Bhat',
  role: 'Founder & Director',
  photo: require('../../assets/il/about/rajesh-stage.webp'),
  line: 'The Man Who Wore a Saree on the TEDx Stage.',
  about:
    'From a tiny village in Karnataka to three ventures: Head Held High, 1Bridge and Iron Lady. A father of two daughters, he asked, “Are women winning enough?”',
};
const TEAM = [
  ['Simon Newman', 'Co-Founder, Chairman', 'Former CEO, Aviva Singapore', require('../../assets/il/about/simon.webp')],
  ['Sridhar Sambandam', 'Co-Founder, Director', 'Turned around Bajaj Auto and Escorts', require('../../assets/il/about/sridhar.webp')],
  ['Chitra Talwar', 'Board Member and Advisor', 'Former Vice President, PepsiCo', require('../../assets/il/about/chitra.webp')],
];

/** Who Iron Lady is: opened from the logo at the top of every main page. */
export default function AboutIronLadyScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { width: screen, height } = useWindowDimensions();
  const member = Boolean(findTabNavigator(navigation));
  const pad = useBackBarPad();
  const { past, onHero, onScroll: heroScroll } = useHeroBar(pad);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    if (e.layoutMeasurement?.height === 0) return;
    scrollY.value = e.contentOffset.y;
    runOnJS(heroScroll)({ nativeEvent: { contentOffset: { y: e.contentOffset.y } } });
  });
  const small = screen < 350;
  const wide = Math.min(screen - 40, 560);
  const below = member ? LIQUID_TAB_PAD : insets.bottom;
  const film = Math.max(560, Math.min(height, 900));

  return (
    <Page>
      <StatusBar style={past ? 'dark' : 'light'} />
      <RevealProvider scrollY={scrollY}>
        <Reanimated.ScrollView
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{ paddingBottom: below }}
        >
          <HeroProvider pad={0} onHero={onHero}>
            <HeroTop color="#071D26">
              <AboutFilm height={film} bottom={below} />
            </HeroTop>

            <RevealBlocks>
              <Band inset={12} style={{ paddingTop: 24 }}>
                <PawnToQueen />
              </Band>

              <Band inset={0}>
                <MovingPhoto
                  source={require('../../assets/il/about/million.webp')}
                  width={screen}
                  height={Math.round(Math.min(screen * 0.72, 420))}
                  zoom
                  label="Iron Lady women with Rajesh Bhat in front of a banner that says A Million Women at the Top"
                />
                <View style={{ backgroundColor: '#C8161D', paddingHorizontal: 24, paddingTop: 26, paddingBottom: 30 }}>
                  <ILText role="label" color="#FFFFFF" style={{ marginBottom: 6, fontSize: 16, lineHeight: 22 }}>
                    Our Vision
                  </ILText>
                  <LitWords text="A Million Women at the Top." size={small ? 32 : 38} color="#FFFFFF" span={150} />
                </View>
                <View style={{ backgroundColor: G.pink, paddingHorizontal: 24, paddingTop: 26, paddingBottom: 32 }}>
                  <ILText role="label" color={G.ink} style={{ marginBottom: 6, fontSize: 16, lineHeight: 22 }}>
                    Our Mission
                  </ILText>
                  <LitWords text="To give every ambitious woman the strategies, the confidence and the community to reach the top." size={small ? 22 : 25} color={G.ink} />
                </View>
              </Band>

              <Band inset={0}>
                <Title style={{ paddingHorizontal: 20 }}>The Rooms We Fill</Title>
                <Rooms />
              </Band>

              <Band>
                <Title style={{ marginBottom: 14 }}>Who Leads Us</Title>
                <LeaderPoster leader={SUVARNA} side={-1} width={wide} />
                <View style={{ height: 34 }} />
                <LeaderPoster leader={RAJESH} side={1} width={wide} />
              </Band>

              <Band>
                <Title style={{ marginBottom: 14 }}>The Founding Team</Title>
                <MovingPhoto source={require('../../assets/il/about/team.webp')} width={wide} height={Math.round(wide * 0.6)} radius={24} zoom label="The Iron Lady founding team on stage" />
                <View style={{ marginTop: 6 }}>
                  {TEAM.map(([name, role, was, photo]) => (
                    <View key={name} accessible style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
                      <Image source={photo} style={{ width: 68, height: 68, borderRadius: 34 }} />
                      <View style={{ flex: 1, marginLeft: 14 }}>
                        <Title style={{ fontSize: 20, lineHeight: 27, letterSpacing: -0.2 }}>{name}</Title>
                        <ILText role="label" color="#C8161D" style={{ fontSize: 15, lineHeight: 21 }}>
                          {role}
                        </ILText>
                        <ILText role="body" color={G.body} style={{ fontSize: 15, lineHeight: 21 }}>
                          {was}
                        </ILText>
                      </View>
                    </View>
                  ))}
                </View>
              </Band>

              <Band>
                <Climb width={wide} />
              </Band>

              <Band last inset={0} style={{ paddingBottom: 0 }}>
                <View style={{ backgroundColor: '#071D26' }}>
                  <MovingPhoto source={require('../../assets/il/about/ready.webp')} width={screen} height={Math.round(Math.min(screen * 0.8, 520))} label="Iron Lady women holding signs that say CEO Ready">
                    <LinearGradient pointerEvents="none" colors={['rgba(7,29,38,0)', '#071D26']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 80 }} />
                  </MovingPhoto>
                  <View style={{ paddingHorizontal: 24, paddingTop: 10, paddingBottom: 26 }}>
                    <Title color="#FFFFFF" style={{ fontSize: small ? 36 : 42, lineHeight: small ? 46 : 53, letterSpacing: -1 }}>
                      The Next One{'\n'}Is You.
                    </Title>
                    {member ? null : (
                      <Pressable
                        onPress={() => navigation.navigate('GuestTabs', { screen: 'Programs' })}
                        accessibilityRole="button"
                        style={{ marginTop: 18, minHeight: 56, borderRadius: 28, backgroundColor: '#ED1D24', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <ILText role="label" color="#FFFFFF" style={{ fontSize: 17, lineHeight: 23 }}>
                          Explore Programs
                        </ILText>
                      </Pressable>
                    )}
                    <Pressable
                      onPress={() => Linking.openURL('https://iamironlady.com/aboutUs').catch(() => {})}
                      accessibilityRole="link"
                      style={{ marginTop: 8, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 22 }}>
                        Visit Our Website
                      </ILText>
                      <MaterialIcons name="open-in-new" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
                    </Pressable>
                  </View>
                </View>
              </Band>
            </RevealBlocks>
          </HeroProvider>
        </Reanimated.ScrollView>
      </RevealProvider>
      <FloatingBar past={past}>
        <GuestBackBar title="About Iron Lady" sub="Our vision, our people" onBack={() => navigation.goBack()} />
      </FloatingBar>
    </Page>
  );
}
