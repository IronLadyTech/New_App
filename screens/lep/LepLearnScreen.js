import React, { useMemo, useRef, useState } from 'react';
import { addToCalendar } from '../../utils/calendarAdd';
import { RevealScrollView } from '../../components/il/RevealScroll';
import { View } from 'react-native';
import Pressable from '../../components/il/Press';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { videoLength } from '../../constants/videoDurations';
import CoverCurve from '../../components/lep/CoverCurve';
import SpeakerStrips from '../../components/lep/SpeakerStrips';
import PrincipleSky from '../../components/lep/PrincipleSky';
import EventRoad from '../../components/lep/EventRoad';
import CaseFile from '../../components/lep/CaseFile';
import BoardBridge from '../../components/lep/BoardBridge';
import { useProgramRoutes } from '../../context/ProgramNavContext';
import { LEP_COMMUNITY, LEP_WOMEN_COUNT } from '../../components/lep/lepWomen';
import EpisodeShelf from '../../components/guest/EpisodeShelf';
import ThenNow from '../../components/guest/ThenNow';
import { EPISODES } from '../guest/guestData';
import { PieceHero, useHeroBar } from '../../components/il/ChessHero';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import LearnCategoryDock, { LEARN_CATEGORY_DOCK_PAD } from '../../components/learn/LearnCategoryDock';
import { useAuth } from '../../context/AuthContext';
import { isLepEnrolled } from '../../utils/lepState';
import { CoverThumb, LepHeader, Page, SectionHead, WhiteCard } from './LepBits';
import EpisodeFoot, { episodeMeta } from '../../components/learn/EpisodeFoot';
import { useLepNav } from './useLepNav';
import { CASES_ENR, COVER, LEARN_CHIPS_ENR, LEARN_CHIPS_REG, LEARN_CITIES, LEARN_CITIES_ENR, LEARN_CONTINUE, LEARN_CONTINUE_ENR, LEARN_FRESH, LEARN_FRESH_ENR, LEARN_WHISPER, LEARN_WHISPER_ENR, PRINCIPLES_OPEN } from './lepData';
import { useGlassHeaderPad } from '../../components/il/GlassHeader';
import ILGuideWhisperLep from '../../components/il/ILGuideWhisperLep';
import ILGuideWhisperExtras from '../../components/il/ILGuideWhisperExtras';
import { useArmyEventCalendar } from '../../hooks/useArmyEventCalendar';
import { armyEventCalendarUrl, nextRegionalChapterEvent } from '../../utils/armyEventCalendar';
import ArmyRegionalEventCard from '../../components/lep/ArmyRegionalEventCard';
import { learnerCityText, programsOnProfile } from '../../utils/programAccess';
import { IL_GUIDE_SURFACES } from '../../constants/ilGuide';
import { resolveLearnWhisper } from '../../utils/ilGuideProfilePrompts';
import { learnFeaturedHeadline, learnPickContinueRows, learnPickFeaturedCase, learnShelfForCase } from '../../utils/learnMediaShelves';
import { lepPrincipleWatch } from '../../constants/lepPrincipleWatch';
import { todayPrincipleNumber } from '../../utils/lepHomeMoment';
import { resolveLepDay1Iso } from '../../utils/lepEnrolledCohortPhase';
import { todayIsoIST as practiceTodayIso } from '../../utils/lepDailyPractice';

/** Soft teal section tint behind Explore content (every chip). */
const EXPLORE_SECTION_TEAL = 'rgba(17, 55, 68, 0.06)';

/** Section content sits straight on the page (the tinted panel behind it was removed, 26 Nov 2026). */
function ExploreSectionSurface({ children }) {
  return <View style={{ marginTop: 10 }}>{children}</View>;
}

export default function LepLearnScreen() {
  const { profile } = useAuth();
  const insets = useSafeAreaInsets();
  const headerPad = useGlassHeaderPad();
  const nav = useLepNav();
  const enrolled = isLepEnrolled(profile);
  const chips = enrolled ? LEARN_CHIPS_ENR : LEARN_CHIPS_REG;
  const [chip, setChipState] = useState('For you');
  const page = useRef(null);
  // Every section opens at its top, wherever she was in the last one.
  const setChip = (next) => {
    setChipState(next);
    page.current?.scrollTo?.({ y: 0, animated: false });
  };
  const { past, onHero, onScroll } = useHeroBar(headerPad);
  const head = enrolled ? ENR_HEAD[chip] || ENR_HEAD['For you'] : REG_HEAD[chip] || REG_HEAD['For you'];

  return (
    <Page>
      <StatusBar style={past ? 'dark' : 'light'} />
      <LepHeader floating scrim={past} photoUrl={profile?.photoURL} onNotifications={nav.goNotifications} onProfile={nav.goProfile} onCalendar={nav.goSchedule} />
      <RevealScrollView
        ref={page}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: LIQUID_TAB_PAD + LEARN_CATEGORY_DOCK_PAD + Math.max(insets.bottom, 8),
        }}
      >
        <PieceHero
          topPad={headerPad}
          piece={chip === 'Community stories' ? 'queen' : 'bishop'}
          kicker={head.kicker}
          title={head.title}
          sub={head.sub}
          onLayout={onHero}
        />
        {enrolled ? (
          <>
            <ExploreSectionSurface chip={chip}>
              {chip === 'Principles' ? (
                <PrinciplesEnrolled
                  onWatch={nav.goWatch}
                  onPrinciple={(n) => {
                    const w = lepPrincipleWatch(n);
                    if (!w) return;
                    if (w.practiceId === 'lep-shameless') {
                      nav.goPractice('lep', 'lep-shameless');
                      return;
                    }
                    nav.goPractice('lep', 'lep-principle', { principleN: n });
                  }}
                />
              ) : chip === 'Case studies' ? (
                <CasesPane enrolled nav={nav} />
              ) : chip === 'Events' ? (
                <EventsEnrolled onTriad={nav.goMyProgram} onTicket={nav.goEventDetail} />
              ) : chip === 'Community stories' ? (
                <StoriesEnrolled
                  onHow={nav.goEngage}
                  onWomen={() => nav.goWomen()}
                  onSeeAll={() => nav.goEngageMediaList('podcast')}
                  onWatch={nav.goWatch}
                />
              ) : (
                <EnrolledForYou
                  onTicket={nav.goEventDetail}
                  onWatch={nav.goWatch}
                  onSeeAll={() => nav.goEngageMediaList('csuite')}
                  onChapterHub={() => setChip('Events')}
                />
              )}
            </ExploreSectionSurface>
          </>
        ) : (
          <>
            <ExploreSectionSurface chip={chip}>
              {chip === 'Principles' ? (
                <PrinciplesPane onEnroll={nav.goEnroll} onPractice={nav.goPractice} />
              ) : chip === 'Case studies' ? (
                <CasesPane onEnroll={nav.goEnroll} nav={nav} />
              ) : chip === 'Events' ? (
                <EventsPane onEnroll={nav.goEnroll} onTicket={nav.goEventDetail} />
              ) : (
                <ForYouPane
                  enrolled={false}
                  onEnroll={nav.goEnroll}
                  onTicket={nav.goEventDetail}
                  onPractice={nav.goPractice}
                  onWatch={nav.goWatch}
                />
              )}
            </ExploreSectionSurface>
          </>
        )}
      </RevealScrollView>
      <LearnCategoryDock items={chips} value={chip} onChange={setChip} />
    </Page>
  );
}

const REG_HEAD = {
  'For you': {
    title: 'Learn Library',
    kicker: 'LEP registered',
    sub: 'Preview principles and stories. Full library unlocks when enrollment completes.',
  },
  Principles: {
    title: 'The 27 Principles',
    kicker: 'Preview',
    sub: 'Start with the foundations open to registered learners. The full 27 unlock when your enrollment completes.',
  },
  'Case studies': {
    title: 'Case studies',
    kicker: 'LEP women',
    sub: 'Their problem, their move, their result. Guess the move before you turn the page.',
  },
  Events: {
    title: 'Events',
    kicker: 'Open to all',
    sub: 'Chapter meetups, open sessions and your cohort dates — all in one place.',
  },
};

function ForYouPane({ enrolled, onEnroll, onTicket, onPractice, onWatch }) {
  const { profile, user } = useAuth();
  const { upcoming, loading: calLoading } = useArmyEventCalendar();
  const regional = useMemo(
    () => nextRegionalChapterEvent(upcoming, { city: learnerCityText(profile) }),
    [upcoming, profile]
  );
  const learnWhisper = useMemo(
    () => resolveLearnWhisper(profile, user?.uid, LEARN_WHISPER),
    [profile, user?.uid]
  );
  const featured = useMemo(() => learnPickFeaturedCase(profile, CASES_ENR), [profile]);
  const headline = useMemo(() => learnFeaturedHeadline(profile), [profile]);
  const openWatch = (item) => {
    if (item.practiceId) onPractice?.('lep', item.practiceId);
    else if (item.assetKey) onWatch?.({ assetKey: item.assetKey, title: item.title, sub: item.who || item.meta });
  };

  return (
    <>
      <Pressable
        onPress={() =>
          featured
            ? onWatch?.({
                assetKey: featured.assetKey,
                title: featured.title,
                sub: featured.who,
              })
            : onEnroll?.()
        }
        style={{ marginTop: 18, borderRadius: 24, overflow: 'hidden', backgroundColor: G.dark }}
      >
        <View style={{ aspectRatio: 16 / 9 }}>
          <CoverThumb source={featured?.img || COVER.radhika} height="100%" play />
        </View>
      </Pressable>
      <ILText role="eyebrow" color={G.cta} style={[af, { marginTop: 12, fontSize: 10 }]}>
        {headline.toUpperCase()}
      </ILText>
      {featured ? (
        <ILText role="eyebrow" color={G.meta} style={[af, { marginTop: 6, fontSize: 9 }]}>
          {learnShelfForCase(featured)}
        </ILText>
      ) : null}
      <Pressable
        onPress={() =>
          featured
            ? onWatch?.({
                assetKey: featured.assetKey,
                title: featured.title,
                sub: featured.who,
              })
            : onEnroll?.()
        }
      >
        <ILText role="label" color={G.cta} style={{ marginTop: 6, fontSize: 13 }}>
          Start watch →
        </ILText>
      </Pressable>

      <CoverCurve
        title="Continue watching"
        items={LEARN_CONTINUE.map((c) => ({
          ...c,
          key: c.title,
          locked: !c.open,
          line: c.open ? [c.who, videoLength(c.assetKey)].filter(Boolean).join(', ') : 'Opens when you enroll',
        }))}
        onOpen={(c) => (c.open ? openWatch(c) : onEnroll?.())}
        style={{ marginTop: 28 }}
      />

      <View style={{ marginTop: 30 }}>
        <SectionHead title="Fresh this month" />
      </View>
      <SpeakerStrips
        items={LEARN_FRESH.map((c) => ({ ...c, locked: !c.open, time: videoLength(c.assetKey) }))}
        onOpen={(c) => (c.open ? openWatch(c) : onEnroll?.())}
        style={{ marginTop: 14 }}
      />

      <View style={{ marginTop: 26 }}>
        <SectionHead title="Upcoming events near you" />
      </View>
      {regional ? (
        <ArmyRegionalEventCard event={regional} onPress={() => onTicket?.(regional)} />
      ) : calLoading ? null : (
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 12, fontSize: 13 }}>
          No chapter meetups scheduled near you yet — the Iron Lady calendar updates weekly.
        </ILText>
      )}

      <ILGuideWhisperLep
        surface={IL_GUIDE_SURFACES.LEARN}
        fallbackQuote={learnWhisper.quote}
        subtitle="This week"
      >
        <ILGuideWhisperExtras
          interactive={learnWhisper.interactive}
          mcq={learnWhisper.mcq}
          cityOptions={learnWhisper.interactive === 'city' ? LEARN_CITIES : []}
        />
      </ILGuideWhisperLep>

      {!enrolled ? <UnlockCard onEnroll={onEnroll} /> : null}
    </>
  );
}

function GateCard({ title, body, onPress }) {
  return (
    <View style={{ marginTop: 22, backgroundColor: G.dark, borderRadius: 24, padding: 20 }}>
      <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
        ENROLLMENT PENDING
      </ILText>
      <ILText
        role="display"
        color="#FFFFFF"
        style={{ marginTop: 10, fontFamily: IL_FONTS.display, fontSize: 24, lineHeight: 30 }}
      >
        {title}
      </ILText>
      <ILText role="body" color="rgba(255,255,255,0.72)" style={{ marginTop: 8, fontSize: 14, lineHeight: 20 }}>
        {body}
      </ILText>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => ({
          marginTop: 18,
          alignSelf: 'flex-start',
          backgroundColor: G.cta,
          borderRadius: 999,
          paddingVertical: 12,
          paddingHorizontal: 20,
          flexDirection: 'row',
          alignItems: 'center',
          opacity: pressed ? 0.9 : 1,
        })}
      >
        <ILText role="label" color="#FFFFFF">
          Complete enrollment
        </ILText>
        <MaterialIcons name="arrow-forward" size={16} color="#FFFFFF" style={{ marginLeft: 8 }} />
      </Pressable>
    </View>
  );
}

function PrinciplesPane({ onEnroll, onPractice }) {
  return (
    <>
      <PrincipleSky
        open={PRINCIPLES_OPEN.length}
        onOpen={(n) => onPractice?.('lep', 'lep-principle', { principleN: n })}
        onEnroll={onEnroll}
        style={{ marginTop: 18 }}
      />
      <GateCard
        title="Light all 27 stars"
        body="The first four are open now. The rest open with your enrollment."
        onPress={onEnroll}
      />
    </>
  );
}

/** LEP women's own stories as case files; their C-suite talks stay on Engage and For you. */
function CasesPane({ enrolled, onEnroll, nav }) {
  const { profile } = useAuth();
  const { openBm100HomeOrDetail } = useProgramRoutes();
  const hasBoard = programsOnProfile(profile).some((p) => p.id === '100bm');
  return (
    <>
      <CaseFile style={{ marginTop: 18 }} />
      {!enrolled ? (
        <GateCard
          title="Make your own move"
          body="These eight women did it with LEP. Complete your enrollment to begin yours."
          onPress={onEnroll}
        />
      ) : hasBoard ? null : (
        <BoardBridge onWoman={(w) => nav.goStories(w.id, 'p:100bm')} onOpen={openBm100HomeOrDetail} style={{ marginTop: 36 }} />
      )}
    </>
  );
}

const EVENT_CITIES = ['All', 'Bengaluru', 'Mumbai', 'Pune', 'Delhi NCR', 'Hyderabad'];

function cityMatches(eventCity, filterCity) {
  if (!filterCity || filterCity === 'All') return true;
  if (!eventCity) return filterCity === 'All';
  const a = String(eventCity).toLowerCase();
  const b = String(filterCity).toLowerCase().replace(/\s+ncr$/, '');
  if (a === b) return true;
  if (a.includes('delhi') && b.includes('delhi')) return true;
  if ((a.includes('bengaluru') || a.includes('bangalore')) && b.includes('bengaluru')) return true;
  return false;
}

function filterArmyEventsForCity(upcoming, city) {
  return (upcoming || []).filter((ev) => {
    if (!city || city === 'All') return true;
    // A city chip lists that city's in-person meetups only. (Online sessions stayed in the list
    // under every city, so tapping a city looked like it did nothing.)
    return ev.mode !== 'online' && cityMatches(ev.city, city);
  });
}

function openArmyEventCal(event) {
  addToCalendar(armyEventCalendarUrl(event));
}

function EventsPane({ onEnroll, onTicket }) {
  const { upcoming, loading } = useArmyEventCalendar();
  return (
    <>
      <EventRoad events={upcoming} loading={loading} cities={EVENT_CITIES} forCity={filterArmyEventsForCity} onMeet={onTicket} onCalendar={openArmyEventCal} style={{ marginTop: 18 }} />
      <GateCard
        title="Your own batch has dates too"
        body="Day 1, Day 2 and the Thursday Community Circle open with your enrollment."
        onPress={onEnroll}
      />
    </>
  );
}

function UnlockCard({ onEnroll }) {
  return (
    <View style={{ marginTop: 20, backgroundColor: G.dark, borderRadius: 24, padding: 20 }}>
      <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
        EXCLUSIVE COHORT ACCESS
      </ILText>
      <ILText
        role="display"
        color="#FFFFFF"
        style={{ marginTop: 10, fontFamily: IL_FONTS.display, fontSize: 26, lineHeight: 32 }}
      >
        Unlock all 27 Principles & Content Videos
      </ILText>
      <ILText role="body" color="rgba(255,255,255,0.72)" style={{ marginTop: 10, fontSize: 14, lineHeight: 20 }}>
        Join 500+ VP and Director women leaders in the upcoming executive cohort.
      </ILText>
      <Pressable
        onPress={onEnroll}
        style={{
          marginTop: 18,
          backgroundColor: G.cta,
          borderRadius: 999,
          paddingVertical: 14,
          paddingHorizontal: 18,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ILText role="label" color="#FFFFFF" style={{ flex: 1, textAlign: 'center' }}>
          Complete enrollment to access full library
        </ILText>
        <MaterialIcons name="arrow-forward" size={16} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

function EnrolledForYou({ onTicket, onWatch, onSeeAll, onChapterHub }) {
  const { profile, user } = useAuth();
  const { upcoming, loading: calLoading } = useArmyEventCalendar();
  const regional = useMemo(
    () => nextRegionalChapterEvent(upcoming, { city: learnerCityText(profile) }),
    [upcoming, profile]
  );
  const learnWhisper = useMemo(
    () => resolveLearnWhisper(profile, user?.uid, LEARN_WHISPER_ENR),
    [profile, user?.uid]
  );
  const featured = useMemo(() => learnPickFeaturedCase(profile, CASES_ENR), [profile]);
  const continueRows = useMemo(
    () => learnPickContinueRows(profile, CASES_ENR, LEARN_CONTINUE_ENR),
    [profile]
  );
  const headline = useMemo(() => learnFeaturedHeadline(profile), [profile]);
  const openWatch = (item) => {
    if (!item?.assetKey) return;
    onWatch?.({ assetKey: item.assetKey, title: item.title, sub: item.who || item.meta });
  };

  return (
    <>
      <Pressable
        onPress={() => featured && openWatch(featured)}
        accessibilityRole="button"
        accessibilityLabel={featured ? `Play ${featured.title}, ${featured.who}` : 'Play'}
      >
        <WhiteCard style={{ marginTop: 18, borderRadius: 24, overflow: 'hidden' }}>
          <View style={{ aspectRatio: 16 / 9, backgroundColor: G.dark }}>
            <CoverThumb source={featured?.img || COVER.priyanka} height="100%" />
          </View>
          <EpisodeFoot size="lg" lead={headline} meta={episodeMeta(featured?.time, 'talk')} />
        </WhiteCard>
      </Pressable>

      <CoverCurve
        title="Up next for you"
        items={continueRows.map((c) => ({ ...c, key: c.title, line: [c.who, c.time].filter(Boolean).join(', ') }))}
        onOpen={openWatch}
        style={{ marginTop: 28 }}
      />

      <View style={{ marginTop: 30 }}>
        <SectionHead title="Fresh this month" accent="View all" onAccent={onSeeAll} />
      </View>
      <SpeakerStrips items={LEARN_FRESH_ENR.map((c) => ({ ...c, who: c.meta }))} onOpen={openWatch} style={{ marginTop: 14 }} />

      <View style={{ marginTop: 26, flexDirection: 'row', alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <ILText role="eyebrow" color={G.meta} style={[af, { fontSize: 10 }]}>
            IN-PERSON & REGIONAL
          </ILText>
          <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 22, marginTop: 4 }}>
            Upcoming events near you
          </ILText>
        </View>
        {/* Chapter meetups and the city filter live on the Events chip. */}
        <Pressable onPress={onChapterHub} accessibilityRole="button" hitSlop={10}>
          <ILText role="label" color={G.cta} style={{ fontSize: 12 }}>
            Chapter Hub
          </ILText>
        </Pressable>
      </View>
      {regional ? (
        <ArmyRegionalEventCard event={regional} onPress={() => onTicket?.(regional)} />
      ) : calLoading ? null : (
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 12, fontSize: 13 }}>
          No chapter meetups scheduled near you yet.
        </ILText>
      )}

      <ILGuideWhisperLep
        surface={IL_GUIDE_SURFACES.LEARN}
        fallbackQuote={learnWhisper.quote}
        subtitle="Executive Mentor"
      >
        <ILGuideWhisperExtras
          interactive={learnWhisper.interactive}
          mcq={learnWhisper.mcq}
          cityOptions={learnWhisper.interactive === 'city' ? LEARN_CITIES_ENR : []}
        />
      </ILGuideWhisperLep>
      <ILText role="bodySm" color={G.meta} style={{ textAlign: 'center', marginTop: 18, fontSize: 12 }}>
        Curated for Iron Lady Cohorts · 100% confidential leadership tracks
      </ILText>
    </>
  );
}

const ENR_HEAD = {
  'For you': {
    kicker: 'Learn',
    title: 'Your library',
    sub: 'Principles, case studies and stories, picked for you.',
  },
  Principles: {
    kicker: 'Full access',
    title: 'The 27 Principles',
    sub: '27 stars to steer by. One a day: watch it, then say it in your own words.',
  },
  'Case studies': {
    kicker: 'LEP women',
    title: 'Case studies',
    sub: 'Their problem, their move, their result. Guess the move before you turn the page.',
  },
  Events: {
    kicker: 'Full access',
    title: 'Events',
    sub: 'Every session and chapter meetup on the road ahead.',
  },
  'Community stories': {
    kicker: 'From the Iron Lady Army',
    title: 'Community stories',
    sub: 'Short, unpolished, told by women one or two steps ahead of where you are now.',
  },
};

function NextCard({ kicker, title, body, cta, onPress }) {
  return (
    <View style={{ marginTop: 20, backgroundColor: G.dark, borderRadius: 24, padding: 20 }}>
      <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
        {kicker}
      </ILText>
      <ILText
        role="display"
        color="#FFFFFF"
        style={{ marginTop: 10, fontFamily: IL_FONTS.display, fontSize: 26, lineHeight: 32 }}
      >
        {title}
      </ILText>
      <ILText role="body" color="rgba(255,255,255,0.72)" style={{ marginTop: 10, fontSize: 14, lineHeight: 20 }}>
        {body}
      </ILText>
      <Pressable
        onPress={onPress}
        style={{
          marginTop: 18,
          backgroundColor: G.cta,
          borderRadius: 999,
          paddingVertical: 14,
          alignItems: 'center',
        }}
      >
        <ILText role="label" color="#FFFFFF">
          {cta}
        </ILText>
      </Pressable>
    </View>
  );
}

function PrinciplesEnrolled({ onPrinciple, onWatch }) {
  // Today's principle — the same one as Home's "Take a moment" card.
  const { profile } = useAuth();
  const todayN = todayPrincipleNumber(practiceTodayIso(), resolveLepDay1Iso(profile, null));
  return (
    <>
      <PrincipleSky today={todayN} onOpen={(n) => onPrinciple?.(n)} style={{ marginTop: 18 }} />
      <View style={{ marginTop: 18 }}>
        <Pressable
          onPress={() =>
            onWatch?.({
              assetKey: 'lep:errc-yt',
              title: 'Time Management Strategies (ERRC)',
              sub: 'LEP · Principle 24',
            })
          }
          accessibilityRole="button"
        >
          <WhiteCard style={{ marginTop: 10, borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: G.pink, alignItems: 'center', justifyContent: 'center' }}>
              <MaterialIcons name="play-arrow" size={22} color={G.cta} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <ILText role="label" color={G.ink} style={{ fontSize: 15 }}>
                Time Management Strategies (ERRC)
              </ILText>
              <ILText role="bodySm" color={G.meta} style={{ marginTop: 2, fontSize: 12 }}>
                Session film for principle 24
              </ILText>
            </View>
            <MaterialIcons name="chevron-right" size={20} color={G.meta} />
          </WhiteCard>
        </Pressable>
      </View>
      <View style={{ height: 12 }} />
    </>
  );
}

function EventsEnrolled({ onTriad, onTicket }) {
  const { upcoming, loading } = useArmyEventCalendar();
  return (
    <>
      <EventRoad events={upcoming} loading={loading} cities={EVENT_CITIES} forCity={filterArmyEventsForCity} onMeet={onTicket} onCalendar={openArmyEventCal} style={{ marginTop: 18 }} />
      <NextCard
        kicker="AFTER DAY 2"
        title="Your triad meets every Thursday for 12 weeks"
        body="Same three women, same hour. It is where the principles stop being theory."
        cta="See my triad →"
        onPress={onTriad}
      />
    </>
  );
}

function StoriesEnrolled({ onHow, onSeeAll, onWatch, onWomen }) {
  return (
    <>
      <ThenNow
        women={LEP_COMMUNITY}
        tone={G.tealMid}
        onWatch={onWatch}
        onAll={onWomen}
        allLabel={`See all ${LEP_WOMEN_COUNT} LEP women`}
        style={{ marginTop: 18 }}
      />
      <View style={{ marginTop: 34 }}>
        <SectionHead title="Iron Lady Speaks" accent="See all" onAccent={onSeeAll} />
      </View>
      <EpisodeShelf items={EPISODES} onOpen={(e) => onWatch?.({ assetKey: e.assetKey, title: e.title, sub: e.person })} style={{ marginTop: 14 }} />

      {/* "From your own batch" was a placeholder (fixed "3 stories", nothing to open). It returns
          when cohort stories are recorded and stored. */}

      <NextCard
        kicker="YOUR TURN, EVENTUALLY"
        title="Every story here started as a bad week"
        body="Your cohort records theirs at the end of week four. Yours is already on the list."
        cta="See how it works →"
        onPress={onHow}
      />
    </>
  );
}
