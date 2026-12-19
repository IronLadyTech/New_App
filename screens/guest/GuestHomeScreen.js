import React from 'react';
import { Band, RevealScrollView } from '../../components/il/RevealScroll';
import { Image, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import Pressable from '../../components/il/Press';
import GuestHeader from '../../components/il/GuestHeader';
import { TourTarget, useTour } from '../../components/il/Tour';
import { guestTour } from '../../constants/tours';
import { G } from '../../constants/guestTheme';
import { FindCta, Page, PlayDisc, SectionHead } from './GuestBits';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { useGuestActions } from './useGuestActions';
import MustTry from '../../components/guest/MustTry';
import MasterclassLink from '../../components/guest/MasterclassLink';
import FastTrackCard from '../../components/guest/FastTrackCard';
import StoryDeck from '../../components/guest/StoryDeck';
import ProgrammeDeck from '../../components/guest/ProgrammeDeck';
import FilmStrip from '../../components/guest/FilmStrip';
import NextEvents from '../../components/guest/NextEvents';
import { RisingLine, RollingFaces } from '../../components/guest/HomeMotion';
import { IRON_STORIES, STORY_FACES } from './guestStories';
import { HOME_SLIDES } from './guestData';
import { useGlassHeaderPad } from '../../components/il/GlassHeader';
import * as Linking from 'expo-linking';
import { GUEST_KINDS } from '../../constants/cms';
import { useGuestCms, useGuestMedia } from '../../hooks/useGuestCms';
import ArmyPass from './ArmyPass';
import McRecordingsCard from '../../components/guest/McRecordingsCard';

/** The three programs, in this order. The Masterclass is the way in, not one of them. */
const PROGRAM_ORDER = ['lep', '100bm', 'mbw'];

/** A CMS home slide (CMS → Guest app → Home slides) in the shape the pager draws. */
function slideFromCms(row) {
  const chips = Array.isArray(row.chips)
    ? row.chips
    : String(row.chips || '').split(',').map((c) => c.trim()).filter(Boolean);
  return {
    key: row.id,
    kicker: row.kicker || '',
    program: row.program || '',
    title: row.title || '',
    body: row.body || '',
    chips,
    cta: row.cta || 'Explore',
    id: row.target || 'mc',
    url: row.url || '',
    photo: row.imageUrl ? { uri: row.imageUrl } : null,
  };
}

/** Program slides only, Leadership Essentials first; links staff added stay at the end. */
function programSlides(slides) {
  const rank = (s) => (s.id === 'link' ? 99 : PROGRAM_ORDER.indexOf(s.id));
  return slides.filter((s) => s.id !== 'mc' && rank(s) >= 0).sort((a, b) => rank(a) - rank(b));
}

/** The film at the top of home: what Iron Lady is, before anything else. */
function IntroFilm({ onPlay }) {
  return (
    <Pressable
      onPress={onPlay}
      accessibilityRole="button"
      accessibilityLabel="Play the film: Meet Iron Lady, about a minute and a quarter"
      style={{ marginTop: 14, borderRadius: 22, overflow: 'hidden', backgroundColor: G.dark }}
    >
      <View style={{ width: '100%', aspectRatio: 16 / 9 }}>
        <Image source={require('../../assets/il/about/film-4.webp')} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(7,29,38,0.35)' }} />
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <PlayDisc size={64} />
        </View>
      </View>
      <View style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center' }}>
        <ILText role="label" color="#FFFFFF" style={{ flex: 1, fontSize: 17, lineHeight: 22 }}>
          Meet Iron Lady
        </ILText>
        <ILText role="bodySm" color={G.pink} style={{ fontSize: 14, lineHeight: 19 }}>
          Film · 1 min
        </ILText>
      </View>
    </Pressable>
  );
}

function TextLink({ label, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' }}
    >
      <ILText role="label" color={G.cta} style={{ fontSize: 16, lineHeight: 21 }}>
        {label}
      </ILText>
      <MaterialIcons name="arrow-forward" size={18} color={G.cta} style={{ marginLeft: 6 }} />
    </Pressable>
  );
}

/**
 * Guest home, short on purpose: who we are (film and vision), women's stories, the Masterclass
 * as the way in, the three programs, a few first steps, and what is happening now.
 */
export default function GuestHomeScreen() {
  const insets = useSafeAreaInsets();
  const headerPad = useGlassHeaderPad();
  // First time on this phone, a short guide shows what is where.
  useTour({ id: 'guest', steps: guestTour() });
  const { findRegistration, goProgram, goDrill, goWatch, goEngageEvents, goAbout, goFilm, goWomen } = useGuestActions();
  const cmsSlides = useGuestCms(GUEST_KINDS.HOME_SLIDE, null);
  const films = useGuestMedia(GUEST_KINDS.COMMUNITY);
  const drills = useGuestMedia(GUEST_KINDS.DRILL);
  const slides = programSlides(cmsSlides ? cmsSlides.map(slideFromCms) : HOME_SLIDES);
  // The community films are the Latest Happenings; the Iron Lady film sits at the top.
  const latest = films;

  const openStory = (st) =>
    goWatch({ videoUrl: st.videoUrl, title: st.result, sub: `${st.name} · ${st.role}`, autoPlay: true });
  const playFilm = (v) => goWatch({ assetKey: v.assetKey, title: v.title, sub: v.meta });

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
          <ArmyPass />
          <McRecordingsCard onWatch={goWatch} />
          <IntroFilm onPlay={goFilm} />
          <View style={{ marginTop: 22 }}>
            <ILText role="label" color={G.cta} style={{ fontSize: 15, lineHeight: 20, letterSpacing: 0.4 }}>
              OUR VISION
            </ILText>
            <RisingLine text="A Million Women at the Top" />
          </View>
          {/* Their faces: a tap opens every woman's story. */}
          <Pressable
            onPress={() => goWomen('all')}
            accessibilityRole="button"
            accessibilityLabel="Thousands have already started their journey. See their stories"
            style={{ flexDirection: 'row', alignItems: 'center', marginTop: 18 }}
          >
            <RollingFaces faces={STORY_FACES.slice(0, 3)} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <ILText role="bodySm" color={G.ink} style={{ fontSize: 15, lineHeight: 21 }}>
                Thousands have already started their journey.{' '}
                <ILText role="label" color={G.cta} style={{ fontSize: 15, lineHeight: 21 }}>
                  You’re next
                </ILText>
              </ILText>
            </View>
          </Pressable>
          <TextLink label="Know more about Iron Lady" onPress={goAbout} />
        </Band>

        <Band>
          <SectionHead title="Breakthrough Stories" sub="Real women. Real results. Told by them." />
          <StoryDeck items={IRON_STORIES} onOpen={openStory} style={{ marginTop: 10 }} />
        </Band>

        <Band>
          <MasterclassLink title="Experience the Iron Lady Platform" onPress={() => goProgram('mc')} />
        </Band>

        {/* Free: the 100 Board Members Fast Track session, two days every week. */}
        <Band>
          <FastTrackCard onMore={() => goProgram('100bm')} />
        </Band>

        <Band>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <ILText
                role="title"
                color={G.ink}
                accessibilityRole="header"
                style={{ fontFamily: IL_FONTS.displayBold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 }}
              >
                Programs We Offer
              </ILText>
              <View style={{ width: 56, height: 4, borderRadius: 2, backgroundColor: G.cta, marginTop: 6 }} />
            </View>
          </View>
          <ILText role="bodySm" color={G.body} style={{ marginTop: 10, fontSize: 16, lineHeight: 22 }}>
            Tap a program to see what it gives you.
          </ILText>
          <TourTarget name="home.deck">
            <ProgrammeDeck
              slides={slides}
              onOpen={(s) => (s.id === 'link' ? s.url && Linking.openURL(s.url).catch(() => {}) : goProgram(s.id))}
              style={{ marginTop: 16 }}
            />
          </TourTarget>
        </Band>

        <Band look="pink">
          <SectionHead title="First Steps to the Top" sub="Small actions. A minute or two each." />
          <MustTry drills={drills} onStart={goDrill} style={{ marginTop: 14 }} />
        </Band>

        <Band>
          <SectionHead title="Latest Happenings" sub="Our events and celebrations, on film." />
          {latest.length ? (
            <FilmStrip items={latest} onOpen={playFilm} style={{ marginTop: 6 }} />
          ) : null}
          <NextEvents onAll={goEngageEvents} />
        </Band>

        <Band last style={{ paddingTop: 0, paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 8) + 8 }}>
          <FindCta
            title="Booked Already? Let’s Match Your Number"
            body="Tell us the number or email you booked with, and your own batch, lessons and community open up."
            onPress={findRegistration}
          />
        </Band>
      </RevealScrollView>
    </Page>
  );
}
