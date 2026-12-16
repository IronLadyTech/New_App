import React from 'react';
import { Band, RevealScrollView } from '../../components/il/RevealScroll';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import GuestHeader from '../../components/il/GuestHeader';
import { TourTarget, useTour } from '../../components/il/Tour';
import { guestTour } from '../../constants/tours';
import { G } from '../../constants/guestTheme';
import {
  FindCta,
  Page,
  SectionHead,
  SeeAll,
} from './GuestBits';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { DailyQuestionCard, KnowYourWorthCard } from './GuestPracticeCards';
import { useGuestActions } from './useGuestActions';
import TopicThoughts from '../../components/guest/TopicThoughts';
import ChallengeCard from '../../components/guest/ChallengeCard';
import MustTry from '../../components/guest/MustTry';
import MasterclassTicket from '../../components/guest/MasterclassTicket';
import StoryDeck from '../../components/guest/StoryDeck';
import ProgrammeDeck from '../../components/guest/ProgrammeDeck';
import TopTable from '../../components/guest/TopTable';
import TuneIn from '../../components/guest/TuneIn';
import FilmStrip from '../../components/guest/FilmStrip';
import NextEvents from '../../components/guest/NextEvents';
import {
  FlipCard,
  RisingLine,
  RollingFaces,
} from '../../components/guest/HomeMotion';
import { IRON_STORIES, STORY_FACES } from './guestStories';
import {
  HOME_SLIDES,
  QOTD,
} from './guestData';
import { useGlassHeaderPad } from '../../components/il/GlassHeader';
import * as Linking from 'expo-linking';
import { GUEST_KINDS } from '../../constants/cms';
import { useGuestCms, useGuestMedia, useHomeMedia } from '../../hooks/useGuestCms';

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
import ArmyPass from './ArmyPass';
import McRecordingsCard from '../../components/guest/McRecordingsCard';

export default function GuestHomeScreen() {
  const insets = useSafeAreaInsets();
  const headerPad = useGlassHeaderPad();
  // First time on this phone, a short guide shows what is where.
  useTour({ id: 'guest', steps: guestTour() });
  const { findRegistration, goProgram, goDrill, goChallenge, goWatch, goStories, goWomen, goEngageEvents, goMediaList } = useGuestActions();
  const cmsSlides = useGuestCms(GUEST_KINDS.HOME_SLIDE, null);
  const episodes = useHomeMedia(GUEST_KINDS.PODCAST);
  const talks = useHomeMedia(GUEST_KINDS.CSUITE);
  const films = useGuestMedia(GUEST_KINDS.COMMUNITY);
  const drills = useGuestMedia(GUEST_KINDS.DRILL);
  const slides = cmsSlides ? cmsSlides.map(slideFromCms) : HOME_SLIDES;

  const openStory = (st) =>
    goWatch({ videoUrl: st.videoUrl, title: st.result, sub: `${st.name} · ${st.role}`, autoPlay: true });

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
        <View style={{ marginTop: 14 }}>
          <RisingLine text="Tonight, you take your first step." />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 18 }}>
          <RollingFaces faces={STORY_FACES} />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <ILText role="bodySm" color={G.ink} style={{ fontSize: 14, lineHeight: 20 }}>
              Women across India are already in.{' '}
              <ILText role="label" color={G.cta} style={{ fontSize: 14, lineHeight: 20 }}>
                You’re next.
              </ILText>
            </ILText>
          </View>
        </View>

        <View style={{ marginTop: 30, flexDirection: 'row', alignItems: 'center' }}>
          <View
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              backgroundColor: G.cta,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}
          >
            <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 26 }}>
              {slides.filter((s) => s.id !== 'link' && s.id !== 'mc').length}
            </ILText>
          </View>
          <View style={{ flex: 1 }}>
            <ILText
              role="title"
              color={G.ink}
              accessibilityRole="header"
              style={{ fontFamily: IL_FONTS.displayBold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 }}
            >
              Programs we offer
            </ILText>
            <View style={{ width: 56, height: 4, borderRadius: 2, backgroundColor: G.cta, marginTop: 6 }} />
          </View>
        </View>
        <ILText role="bodySm" color={G.body} style={{ marginTop: 10, fontSize: 16, lineHeight: 22 }}>
          Start with the Masterclass, then choose your program. Tap a card to open it.
        </ILText>

        <TourTarget name="home.deck">
          <ProgrammeDeck
            slides={slides}
            onOpen={(s) => (s.id === 'link' ? s.url && Linking.openURL(s.url).catch(() => {}) : goProgram(s.id))}
            style={{ marginTop: 16 }}
          />
        </TourTarget>

        </Band>

        <Band>
          <SectionHead title="Stories from women like you" sub="Real results, told by the women who got them." />
          <StoryDeck items={IRON_STORIES} onOpen={openStory} style={{ marginTop: 10 }} />
        </Band>

        <Band>
          <SectionHead title="Explore by topic" sub="Have you said this to yourself?" />
          <TopicThoughts onOpen={(t) => goStories(t)} onAll={() => goWomen('all')} style={{ marginTop: 14 }} />
        </Band>

        <Band>
          <MasterclassTicket from="home" />
        </Band>

        <Band look="pink">
          <SectionHead title="Must try" sub="Small habits behind their big results. Free, right here." />
          <MustTry drills={drills} onStart={goDrill} style={{ marginTop: 14 }} />
        </Band>

        <Band>
          <ChallengeCard onOpen={goChallenge} />
        </Band>

        <Band look="dark">
          <SectionHead light title="Practice" sub="One question a day. It takes 30 seconds." />
          <DailyQuestionCard />
          <KnowYourWorthCard />
        </Band>

        <Band>
          <TopTable
            items={talks.items}
            onOpen={(c) => goWatch({ assetKey: c.assetKey, title: c.title, sub: c.who })}
            onSeat={() => goProgram('mc')}
          />
          <SeeAll label={`See all ${talks.total} talks`} onPress={() => goMediaList('csuite')} />
        </Band>

        <Band>
          <SectionHead title="Iron Lady Speaks" sub="Our podcast. Turn the dial and stop at the one you need." />
          <TuneIn
            items={episodes.items}
            onOpen={(e) => goWatch({ assetKey: e.assetKey, title: e.title, sub: e.person })}
            style={{ marginTop: 16 }}
          />
          <SeeAll label={`See all ${episodes.total} episodes`} onPress={() => goMediaList('podcast')} />
        </Band>

        <Band>
          <SectionHead title="Community videos" sub="Women who were in your place, on film." />
          <FilmStrip
            items={films}
            onOpen={(v) => goWatch({ assetKey: v.assetKey, title: v.title, sub: v.meta })}
            style={{ marginTop: 6 }}
          />
        </Band>

        <Band>
          <NextEvents onAll={goEngageEvents} />
        </Band>

        <Band>
          <FlipCard
            kicker="Principle of the day"
            front="Knowledge is not implementation."
            back="Leadership is imbibed and practiced, step by step. The more you practice, the more you get. Pick one action today."
          />
        </Band>

        <Band last style={{ paddingTop: 0, paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 8) + 8 }}>
          <FindCta
            title="Registered already? Let’s match your number"
            body="You can watch and read everything here as a guest. Tell us the number or email you registered with, and your own batch, principles and community open up."
            onPress={findRegistration}
          />
        </Band>
      </RevealScrollView>
    </Page>
  );
}
