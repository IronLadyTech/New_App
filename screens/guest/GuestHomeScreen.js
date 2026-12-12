import React from 'react';
import { Band, RevealScrollView } from '../../components/il/RevealScroll';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import Pressable from '../../components/il/Press';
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
import ChallengePicture from '../../components/guest/ChallengePicture';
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
import { useGuestCms, useGuestMedia } from '../../hooks/useGuestCms';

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
  const startTour = useTour({ id: 'guest', steps: guestTour() });
  const { findRegistration, goProgram, goDrill, goChallenge, goWatch, goStories, goWomen, goEngageEvents, goMediaList } = useGuestActions();
  const cmsSlides = useGuestCms(GUEST_KINDS.HOME_SLIDE, null);
  const episodes = useGuestMedia(GUEST_KINDS.PODCAST);
  const talks = useGuestMedia(GUEST_KINDS.CSUITE);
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

        <TourTarget name="home.deck">
        <ProgrammeDeck
          slides={slides}
          onOpen={(s) => (s.id === 'link' ? s.url && Linking.openURL(s.url).catch(() => {}) : goProgram(s.id))}
          style={{ marginTop: 24 }}
        />
        </TourTarget>

        </Band>

        <Band>
          <SectionHead title="Stories from women like you" sub="Real results, told by the women who got them." />
          <StoryDeck items={IRON_STORIES} onOpen={openStory} style={{ marginTop: 10 }} />
        </Band>

        <Band>
          <SectionHead title="Explore by topic" sub="Which one have you said to yourself? Tap it and meet women who felt the same." />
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
          <ChallengePicture onOpen={goChallenge} />
          <View style={{ flexDirection: 'row', marginTop: 10 }}>
            {[
              ['3-Day Challenge', 'Starts any day'],
              ['Weekend Challenge', 'Sat & Sun'],
            ].map(([t, d], i) => (
              <View key={t} style={{ flex: 1, marginLeft: i ? 10 : 0, borderRadius: 18, padding: 14, backgroundColor: '#FFFDF7' }}>
                <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 20 }}>
                  {t}
                </ILText>
                <ILText role="bodySm" color={G.body} style={{ marginTop: 2, fontSize: 14, lineHeight: 19 }}>
                  {d}
                </ILText>
              </View>
            ))}
          </View>
        </Band>

        <Band look="dark">
          <SectionHead light title="Practice" sub="One question a day. It takes 30 seconds." />
          <DailyQuestionCard />
          <KnowYourWorthCard />
        </Band>

        <Band>
          <TopTable
            items={talks}
            onOpen={(c) => goWatch({ assetKey: c.assetKey, title: c.title, sub: c.who })}
            onSeat={() => goProgram('mc')}
          />
        </Band>

        <Band>
          <SectionHead title="Iron Lady Speaks" sub="Our podcast. Turn the dial and stop at the one you need." />
          <TuneIn
            items={episodes}
            onOpen={(e) => goWatch({ assetKey: e.assetKey, title: e.title, sub: e.person })}
            style={{ marginTop: 16 }}
          />
          <SeeAll label={`See all ${episodes.length} episodes`} onPress={() => goMediaList('podcast')} />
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
          <Pressable
            onPress={startTour}
            accessibilityRole="button"
            style={{ marginTop: 14, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <ILText role="label" color={G.cta} style={{ fontSize: 15, lineHeight: 20 }}>
              Show me around again
            </ILText>
          </Pressable>
        </Band>
      </RevealScrollView>
    </Page>
  );
}
