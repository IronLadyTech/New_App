import React, { useEffect, useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Band, RevealScrollView } from '../../components/il/RevealScroll';
import Pressable from '../../components/il/Press';
import ILText from '../../components/il/ILText';
import GuestHeader from '../../components/il/GuestHeader';
import { useGlassHeaderPad } from '../../components/il/GlassHeader';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import EpisodeShelf from '../../components/guest/EpisodeShelf';
import EventMonth from '../../components/guest/EventMonth';
import MasterclassTicket from '../../components/guest/MasterclassTicket';
import SpeakerPosters from '../../components/guest/SpeakerPosters';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { FindCta, Page } from './GuestBits';
import { useGuestActions } from './useGuestActions';
import { COMMUNITY_VIDEOS, CSUITE_HOME, EPISODES } from './guestData';
import { firstName, womanById } from './womenStories';

const TABS = [
  { id: 'Podcast', icon: 'headset', title: 'Pull one off the shelf', sub: 'Iron Lady Speaks, our podcast with Rajesh Bhat. Tap a name to open it.' },
  { id: 'Events', icon: 'event', title: 'Come and meet us', sub: 'The red days have something on. Tap one.' },
  { id: 'C-suite', icon: 'co-present', title: 'Ten ideas from the top', sub: 'Short talks by women who run things. Pick the idea you need today.' },
];
/** Wins to open the page with; each one opens that woman's own story. */
const WINS = ['gunjan', '429', 'lakshmi', '427', '428', 'rajeshwari', '140', '448', '457', 'rajgeetha'];

/** Three rooms, each with its own look: a record shelf, a calendar on the wall, a wall of posters. */
export default function GuestEngageScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const headerPad = useGlassHeaderPad();
  const { findRegistration, goWatch, goStories, goWomen } = useGuestActions();
  const [tab, setTab] = useState('Podcast');
  // Home's "See all events" opens straight on Events.
  const wanted = route?.params?.tab;
  useEffect(() => {
    if (!TABS.some((t) => t.id === wanted)) return;
    setTab(wanted);
    navigation.setParams({ tab: undefined });
  }, [wanted, navigation]);
  const room = TABS.find((t) => t.id === tab);
  const nooyi = COMMUNITY_VIDEOS[1];

  return (
    <Page>
      <StatusBar style="dark" />
      <GuestHeader floating />
      <RevealScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: headerPad + 18,
        }}
      >
        <Band first>
        <View>
          <ILText
            role="display"
            color={G.ink}
            accessibilityRole="header"
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: 34, lineHeight: 43, letterSpacing: -0.8 }}
          >
            Listen. Show up.{'\n'}Be next.
          </ILText>
          <ILText role="body" color={G.body} style={{ marginTop: 8, fontSize: 16, lineHeight: 23 }}>
            The podcast, the events and the talks are free, and open to every woman.
          </ILText>
        </View>

        <WinsRow onOpen={(id) => goStories('all', id)} onAll={() => goWomen('all')} />

        <View style={{ flexDirection: 'row', marginTop: 24 }}>
          {TABS.map((t, i) => {
            const on = t.id === tab;
            return (
              <Pressable
                key={t.id}
                onPress={() => setTab(t.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={{
                  flex: 1,
                  marginLeft: i ? 8 : 0,
                  minHeight: 72,
                  borderRadius: 20,
                  backgroundColor: on ? '#D3151C' : G.ink,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name={t.icon} size={24} color="#FFFFFF" />
                <ILText role="label" color="#FFFFFF" maxFontSizeMultiplier={1.1} style={{ marginTop: 4, fontSize: 14, lineHeight: 19 }}>
                  {t.id}
                </ILText>
              </Pressable>
            );
          })}
        </View>
        </Band>

        <Band>
        <View>
          <ILText
            role="title"
            color={G.ink}
            accessibilityRole="header"
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 35, letterSpacing: -0.5 }}
          >
            {room.title}
          </ILText>
          <ILText role="bodySm" color={G.body} style={{ marginTop: 5, fontSize: 16, lineHeight: 22 }}>
            {room.sub}
          </ILText>
        </View>

        {tab === 'Podcast' ? (
          <View key="podcast">
            <EpisodeShelf
              items={EPISODES}
              onOpen={(e) => goWatch({ assetKey: e.assetKey, title: e.title, sub: e.person })}
              style={{ marginTop: 16 }}
            />
            <ILText role="bodySm" color={G.body} style={{ marginTop: 14, fontSize: 14, lineHeight: 20 }}>
              Also on Apple Podcasts, Amazon Music and iHeart.
            </ILText>
          </View>
        ) : null}
        {tab === 'Events' ? <EventMonth key="events" style={{ marginTop: 16 }} /> : null}
        {tab === 'Events' ? (
          <Pressable
            key="nooyi"
            onPress={() => goWatch({ assetKey: nooyi.assetKey, title: nooyi.title, sub: nooyi.meta })}
            accessibilityRole="button"
            accessibilityLabel={`Watch ${nooyi.title}`}
            style={{ marginTop: 34 }}
          >
            <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 31, letterSpacing: -0.4 }}>
              The day Indra Nooyi came
            </ILText>
            <View style={{ marginTop: 12, borderRadius: 24, overflow: 'hidden', aspectRatio: 16 / 9, backgroundColor: G.ink }}>
              <Image source={nooyi.img} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" />
              <View style={{ position: 'absolute', right: 14, bottom: 14, width: 52, height: 52, borderRadius: 26, backgroundColor: '#D3151C', alignItems: 'center', justifyContent: 'center' }}>
                <MaterialIcons name="play-arrow" size={30} color="#FFFFFF" />
              </View>
            </View>
          </Pressable>
        ) : null}
        {tab === 'C-suite' ? (
          <SpeakerPosters
            key="csuite"
            items={CSUITE_HOME}
            onOpen={(c) => goWatch({ assetKey: c.assetKey, title: c.title, sub: c.who })}
            style={{ marginTop: 18 }}
          />
        ) : null}

        </Band>

        <Band look="dark">
          <MasterclassTicket notch="#113744" from="engage" brief title="Ready to say yes to yourself?" />
        </Band>

        <Band last style={{ paddingTop: 0, paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 8) + 8 }}>
        <FindCta
          title="Already one of us?"
          body="Find your registration. Your batch circle and chapter events open up."
          onPress={findRegistration}
        />
        </Band>
      </RevealScrollView>
    </Page>
  );
}

/** What women won, as a row of badges she can push along; each opens the woman's story. */
function WinsRow({ onOpen, onAll }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 20 }} contentContainerStyle={{ paddingLeft: 20, paddingRight: 10 }}>
      {WINS.map((id, i) => {
        const w = womanById(id);
        const red = i % 3 === 0;
        return (
          <Pressable
            key={id}
            onPress={() => onOpen(id)}
            accessibilityRole="button"
            accessibilityLabel={`${w.name}: ${w.after}. Open her story`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              minHeight: 68,
              marginRight: 10,
              paddingLeft: 6,
              paddingRight: 20,
              borderRadius: 34,
              backgroundColor: red ? '#C8161D' : i % 3 === 1 ? G.pink : '#FFFDF7',
            }}
          >
            <View style={{ width: 56, height: 56, borderRadius: 28, overflow: 'hidden', backgroundColor: red ? G.pink : '#B9C6C8', alignItems: 'center', justifyContent: 'flex-end' }}>
              {w.photo ? (
                <Image source={w.photo} style={{ width: 56, height: 56 }} />
              ) : w.cut ? (
                <Image source={w.cut.img} style={{ width: 56 * w.cut.ratio, height: 56 }} resizeMode="contain" />
              ) : (
                <ILText role="title" color={G.ink} align="center" maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 50, width: 56 }}>
                  {firstName(w.name)[0]}
                </ILText>
              )}
            </View>
            <View style={{ marginLeft: 12 }}>
              <ILText role="title" color={red ? '#FFFFFF' : G.ink} maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 27 }}>
                {w.big}
              </ILText>
              <ILText role="bodySm" color={red ? '#FFFFFF' : G.ink} maxFontSizeMultiplier={1.1} style={{ fontSize: 14, lineHeight: 18 }}>
                {firstName(w.name)}
              </ILText>
            </View>
          </Pressable>
        );
      })}
      <Pressable
        onPress={onAll}
        accessibilityRole="button"
        style={{ minHeight: 68, marginRight: 10, paddingHorizontal: 22, borderRadius: 34, borderWidth: 1.5, borderColor: G.ink, justifyContent: 'center' }}
      >
        <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 20 }}>
          See all 93 women
        </ILText>
      </Pressable>
    </ScrollView>
  );
}
