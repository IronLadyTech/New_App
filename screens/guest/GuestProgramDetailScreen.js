import React, { useState } from 'react';
import Reanimated, {
  FadeIn,
  LinearTransition,
  runOnJS,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { Image, Linking, View, useWindowDimensions } from 'react-native';
import Pressable from '../../components/il/Press';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import CommunityTracks from '../../components/program/CommunityTracks';
import { G, af } from '../../constants/guestTheme';
import {
  FindCta,
  GuestBackBar,
  Page,
  StatNum,
  WhiteCard,
} from './GuestBits';
import { useGuestActions } from './useGuestActions';
import { womanById, womenFor } from './womenStories';
import { Band, RevealBlocks, RevealProvider } from '../../components/il/RevealScroll';
import { DayPath } from '../../components/guest/HomeMotion';
import { BoardTable, ClimbSteps, EveningSky, MonthPage } from '../../components/guest/ProgramHeroes';
import ProgramTicket from '../../components/guest/ProgramTicket';
import RegisterBar, { TicketSpot } from '../../components/guest/RegisterBar';
import ChessBoard, { ChessSet, KnightPath } from '../../components/guest/ChessBoard';
import SuvarnaQuote from '../../components/guest/SuvarnaQuote';
import PrincipleWall from '../../components/guest/PrincipleWall';
import ThenNow from '../../components/guest/ThenNow';
import { FloatingBar, HeroProvider, HeroTop, useBackBarPad, useHeroBar } from '../../components/il/ChessHero';
import TopTable from '../../components/guest/TopTable';
import DrillStage from '../../components/guest/DrillStage';
import VideoNotes, { NOTES } from '../../components/guest/VideoNotes';
import { useMasterclassOffer } from '../../hooks/useMasterclassOffer';
import { SUPPORT_CONTACTS } from '../../constants/supportContacts';
import { useLepNav } from '../lep/useLepNav';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import MasterclassTicket from '../../components/guest/MasterclassTicket';
import { ForYou, HowItRuns, HowYouGetIn, InTheirWords, Inside, TwoEvenings, YouLeaveWith } from '../../components/guest/ProgramFacts';
import { EPISODES } from './guestData';
import { GUEST_KINDS } from '../../constants/cms';
import { useGuestMedia, useHomeMedia } from '../../hooks/useGuestCms';

const META = {
  mc: { title: 'Masterclass (MC)', sub: 'Start here · two live evenings' },
  lep: { title: 'Leadership Essentials Program (LEP)', sub: 'Most chosen · 4 weeks' },
  '100bm': { title: '100 Board Members (100BM)', sub: 'Board-ready · 6 months' },
  mbw: { title: 'Master of Business Warfare (MBW)', sub: 'By application · 1 year' },
};

export default function GuestProgramDetailScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const member = route?.params?.member === true;
  const { findRegistration, goWatch, goStories, goWomen, goDrill, goProgram } = useGuestActions();
  const lepNav = useLepNav();
  const id = route?.params?.id || 'mc';
  // Each program opens its own payment (the 100BM page used to open the LEP one).
  const onFind = member ? () => lepNav.goEnrollIn(id === 'mc' ? 'lep' : id) : findRegistration;
  // Enrolled learners open this page too: the guest-only screens are not in their app.
  // `ticketUp`: she has scrolled to the ticket that ends the page, so the register bar can leave.
  const ticketUp = useSharedValue(false);
  const guest = member ? null : { goStories, goWomen, goDrill, goProgram, ticketUp };
  const meta = META[id] || META.mc;

  const pad = useBackBarPad();
  const { past, onHero, onScroll: heroScroll } = useHeroBar(pad);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    // Hidden behind a video it reports 0 with no height; its place has not changed.
    if (e.layoutMeasurement?.height === 0) return;
    scrollY.value = e.contentOffset.y;
    runOnJS(heroScroll)({ nativeEvent: { contentOffset: { y: e.contentOffset.y } } });
  });

  return (
    <Page>
      <StatusBar style={past ? 'dark' : 'light'} />
      <RevealProvider scrollY={scrollY}>
      <Reanimated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + (member ? LIQUID_TAB_PAD : 0) }}
      >
        <HeroProvider pad={pad} onHero={onHero}>
        {id === 'lep' ? (
          <LepBody onFind={onFind} onWatch={goWatch} guest={guest} />
        ) : id === '100bm' ? (
          <BmBody onFind={onFind} member={member} onWatch={goWatch} guest={guest} onWoman={(w) => lepNav.goStories(w, 'p:100bm')} />
        ) : id === 'mbw' ? (
          <MbwBody onFind={onFind} onWatch={goWatch} guest={guest} />
        ) : (
          <McBody onFind={onFind} member={member} onWatch={goWatch} guest={guest} />
        )}
        </HeroProvider>
      </Reanimated.ScrollView>
      </RevealProvider>
      <FloatingBar past={past}>
        <GuestBackBar title={meta.title} sub={meta.sub} onBack={() => navigation.goBack()} />
      </FloatingBar>
      {guest ? <RegisterBar id={META[id] ? id : 'mc'} up={ticketUp} /> : null}
    </Page>
  );
}

function McBody({ onFind, member, onWatch, guest }) {
  const offer = useMasterclassOffer();
  const practise = [
    ['Your big goal', 'Name the goal that scares you. It is the first step of every Iron Lady journey.', G.pink, G.ink],
    ['Your brand', 'The picture of you in other people’s minds, built on your strengths.', '#EDA9A5', G.ink],
    ['Your shameless pitch', 'Ask for what you deserve, confidently and without apology.', '#C8161D', '#FFFFFF'],
    ['Your negotiation', 'You get what you negotiate for, not just what you deserve.', G.dark, '#FFFFFF'],
  ];
  return (
    <View>
      <HeroTop color={G.tealMid}>
      <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>
        <Headline light lines={['Two evenings.', 'A different career.']} accentLast />
        <ILText role="body" color="#FFFFFF" style={{ marginTop: 10, fontSize: 16, lineHeight: 23 }}>
          Log in from home after work. You don’t just listen: you practice four big ideas, live.
        </ILText>
      </View>
      <EveningSky offer={offer} />
      </HeroTop>

      <RevealBlocks>
        <Band>
        {member ? (
          <View>
            <Section title="Pick your two evenings" sub="Same content, two slots every week" />
            <View style={{ marginTop: 12, backgroundColor: G.dark, borderRadius: 20, padding: 16, borderWidth: 2, borderColor: G.cta }}>
              <SlotRow dark a="Tue" as="7:00 PM · Evening 1" b="Wed" bs="6:30 PM · Evening 2" label="Weekday slot" />
            </View>
            <WhiteCard style={{ marginTop: 10, borderRadius: 20, padding: 16 }}>
              <SlotRow a="Fri" as="7:00 PM · Evening 1" b="Sat" bs="5:00 PM · Evening 2" label="Weekend slot" />
            </WhiteCard>
          </View>
        ) : null}

        <View style={{ marginTop: member ? 32 : 0 }}>
          <Head title="You walk out with four things" />
          <View style={{ marginTop: 16 }}>
            {practise.map(([t, d, bg, ink], i) => (
              <View
                key={t}
                style={{
                  marginLeft: i * 14,
                  marginRight: (3 - i) * 14,
                  marginTop: i ? -10 : 0,
                  backgroundColor: bg,
                  borderRadius: 22,
                  padding: 18,
                  paddingBottom: i < 3 ? 28 : 20,
                }}
              >
                <ILText role="title" color={ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 29 }}>
                  {t}
                </ILText>
                <ILText role="body" color={ink} style={{ marginTop: 4, fontSize: 16, lineHeight: 22 }}>
                  {d}
                </ILText>
              </View>
            ))}
          </View>
        </View>

        </Band>

        <Band look="dark">
          <ForYou id="mc" light />
        </Band>

        <Band>
          <TwoEvenings />
        </Band>

        <Band>
        <Voices
          id="mc"
          title="It began with two evenings"
          sub="Each of them started with this Masterclass. Pull the line to see what came next."
          onWatch={onWatch}
          guest={guest}
          allLabel={(n) => `See all ${n} women who began here`}
        />

        </Band>

        <Band>
          <Head title="Hear it from them" />
          <VideoNotes items={NOTES.mc} onWatch={onWatch} style={{ marginTop: 16 }} />
        </Band>

        <SuvarnaQuote />

        <Band last>

        {member ? (
          <RedCta label="See Masterclass dates" onPress={onFind} />
        ) : (
          <TicketSpot up={guest?.ticketUp}>
            <MasterclassTicket from="masterclass" />
          </TicketSpot>
        )}

        <StatRow
          items={[
            ['78,000+', 'women trained'],
            ['191', 'earn ₹1Cr+'],
            ['1M', 'is our goal'],
          ]}
        />
        <AdvisorNote />
        </Band>
      </RevealBlocks>
    </View>
  );
}

/** days: 0 is Monday. */
const LEP_WEEKS = [
  { k: 'First weekend', days: [5, 6], t: 'The 2-day intensive', when: 'Sat and Sun, 9 AM to 7 PM', d: 'All 27 principles, live, in one weekend.' },
  { k: 'Week 1', days: [1, 5], t: 'Your brand', when: 'Tue 7 PM and Sat 9 AM', d: 'Review what you learned, then write your brand statement.' },
  { k: 'Week 2', days: [5], t: 'Your shameless pitch', when: 'Sat 6:30 PM', d: 'Pitch it out loud, to your batch first.' },
  { k: 'Week 3', days: [2, 5], t: 'Habits that stay', when: 'Wed 7 PM and Sat 9 AM', d: 'Ask your questions, and set the daily rituals.' },
  { k: 'Week 4', days: [5], t: 'Your certificate', when: 'Sat 7:30 PM', d: 'You graduate and join the alumni.' },
];
const LEP_PATH = [
  { n: 1, t: 'Before you start', d: 'A strengths survey, your photo, your first sheet' },
  { n: 2, t: 'Day 1: you', d: 'See what you are already great at, and what holds you back' },
  { n: 3, t: 'Day 2: your strategy', d: 'Key relationships, politics and purpose' },
  { n: 4, t: 'Four weeks of practice', d: 'LinkedIn, resume and your pitch, with feedback' },
  { n: 5, t: 'Certified', d: 'Your LEP certificate, and the Iron Lady alumni' },
];

/** The page's own episode, or the newest one when staff took it out of the app. */
function useEpisode(i) {
  const all = useGuestMedia(GUEST_KINDS.PODCAST);
  return all.find((e) => e.assetKey === EPISODES[i].assetKey) || all[0];
}

function LepBody({ onFind, onWatch, guest }) {
  const mohini = useEpisode(3);
  return (
    <View>
      <HeroTop color={G.tealMid}>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 }}>
        <Headline light lines={['One month.', 'A new trajectory.']} accentLast />
        <ILText role="body" color="#FFFFFF" style={{ marginTop: 10, fontSize: 16, lineHeight: 23 }}>
          For women who are ready to stop waiting to be noticed. A new batch starts every Saturday.
        </ILText>
        <MonthPage weeks={LEP_WEEKS} />
      </View>
      </HeroTop>

      <RevealBlocks>
        <Band look="pink">
          <ForYou id="lep" />
        </Band>

        <Band>
          <Voices
            id="lep"
            title="What one month did"
            sub="They all took LEP. Pull the line to see then and now."
            tone={G.tealMid}
            onWatch={onWatch}
            guest={guest}
            allLabel={(n) => `See all ${n} LEP women`}
          />
        </Band>

        <Band>
          <Head title="Hear it from them" />
          <VideoNotes items={NOTES.lep} onWatch={onWatch} style={{ marginTop: 16 }} />
        </Band>

        <Band look="dark">
          <HowItRuns id="lep" title="How the month runs" light />
        </Band>

        <Band>
          <YouLeaveWith id="lep" />
        </Band>

        <Band>
          <PrincipleWall lepPage onTry={guest ? () => guest.goDrill('pitch') : null} />
        </Band>

        <Band>
          <View style={{ backgroundColor: G.dark, borderRadius: 26, padding: 20, paddingBottom: 14 }}>
            <ILText role="title" color="#FFFFFF" accessibilityRole="header" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 32 }}>
              From first task to certificate
            </ILText>
            <DayPath days={LEP_PATH} base={90} />
          </View>
        </Band>

        <SuvarnaQuote />

        <Band>
          <Head title="Every Thursday, your community" sub="8 to 9 PM, and it goes on after the month ends." />
          <View style={{ marginTop: 12, backgroundColor: '#FFFFFF', borderRadius: 22, paddingHorizontal: 16, paddingVertical: 6 }}>
            <CommunityTracks />
          </View>
          <View style={{ marginTop: 10, backgroundColor: G.pink, borderRadius: 22, padding: 18, flexDirection: 'row', alignItems: 'center' }}>
            <StatNum color="#C8161D" size={44}>
              191
            </StatNum>
            <ILText role="body" color={G.ink} style={{ flex: 1, marginLeft: 16, fontSize: 16, lineHeight: 23 }}>
              women in the Iron Lady community now earn ₹1 crore or more a year.
            </ILText>
          </View>
        </Band>

        <Band>
          <PodcastRow episode={mohini} onPlay={onWatch} />
        </Band>

        {guest ? (
          <Band>
            <TicketSpot up={guest.ticketUp}>
              <ProgramTicket id="lep" />
            </TicketSpot>
          </Band>
        ) : null}

        <Band last style={{ paddingTop: 0 }}>
          <FindCta
            title="Your first day could be two weeks away"
            body="Find your registration, or pick a batch date if you haven’t signed up yet."
            onPress={onFind}
          />
          {guest ? null : <AdvisorCta />}
          <AdvisorNote />
        </Band>
      </RevealBlocks>
    </View>
  );
}

function BmBody({ onFind, member, onWatch, guest, onWoman }) {
  const lakshmi = useEpisode(4);
  return (
    <View>
      <HeroTop color={G.dark}>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 26 }}>
        <Headline light accentLast lines={['There’s a seat at the board.', 'It has your name on it.']} />
        <ILText role="body" color="#FFFFFF" style={{ marginTop: 10, fontSize: 16, lineHeight: 23 }}>
          Six months, fully online. Your profile, your pitch and your network, made ready for a board.
        </ILText>
        <BoardTable
          onSeat={member ? onFind : () => guest.goProgram('mc')}
          onWoman={(w) => (guest ? guest.goStories('p:100bm', w) : onWoman?.(w))}
        />
      </View>
      </HeroTop>

      <RevealBlocks>
        <Band>
        <View>
          <Head title="Six months, one staircase" sub="You climb it with a batch of senior women." />
          <ClimbSteps />
          <View style={{ marginTop: 16 }}>
            {[
              ['6', 'core sessions', 'Saturdays, 9:00 AM to 12:30 PM'],
              ['1', 'working session before each', 'Saturdays, 8:00 to 8:45 AM'],
            ].map(([n, t, d], i) => (
              <View key={t} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: G.dash }}>
                <StatNum color="#C8161D" size={34} style={{ width: 46 }}>
                  {n}
                </StatNum>
                <View style={{ flex: 1 }}>
                  <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 22 }}>
                    {t}
                  </ILText>
                  <ILText role="bodySm" color={G.body} style={{ fontSize: 14, lineHeight: 20 }}>
                    {d}
                  </ILText>
                </View>
              </View>
            ))}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: G.dash }}>
              <View style={{ width: 46 }}>
                <MaterialIcons name="forum" size={28} color="#C8161D" />
              </View>
              <View style={{ flex: 1 }}>
                <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 22 }}>
                  Live questions, every week
                </ILText>
                <ILText role="bodySm" color={G.body} style={{ fontSize: 14, lineHeight: 20 }}>
                  Bring your own situation
                </ILText>
              </View>
            </View>
          </View>
        </View>

        </Band>

        <Band look="pink">
          <ForYou id="100bm" />
        </Band>

        <Band>
          <Inside id="100bm" title="Inside the six months" />
        </Band>

        <Band>
        <Voices
          id="100bm"
          title="They took a chair"
          sub="Women of 100 Board Members. Pull the line to see then and now."
          tone={G.dark}
          onWatch={onWatch}
          guest={guest}
          allLabel={(n) => `See all ${n} women of 100BM`}
        />

        </Band>

        <Band look="dark">
          <InTheirWords id="100bm" />
        </Band>

        <Band>
        <WideVideo
          img={require('../../assets/il/stories/notes/graduation.webp')}
          title="See them graduate"
          sub="100 Board Members, graduation ceremony 2023"
          time="48 min"
          onPress={() =>
            onWatch({
              videoUrl: 'https://www.youtube.com/watch?v=V4ZKDl-gcI0',
              title: '100 Board Members graduation ceremony',
              sub: 'The batch of 2023',
              autoPlay: true,
            })
          }
        />

        </Band>

        <Band>
        <Head title="Practice drills" sub="Rehearse the rooms before you’re in them." />
        <DrillStage style={{ marginTop: 16 }} />

        {guest ? (
          <Pressable
            onPress={() => guest.goDrill('pitch')}
            accessibilityRole="button"
            style={{ marginTop: 12, minHeight: 64, borderRadius: 20, backgroundColor: G.pink, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center' }}
          >
            <View style={{ flex: 1 }}>
              <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 22 }}>
                Try one now: the 60-second pitch
              </ILText>
              <ILText role="bodySm" color={G.ink} style={{ fontSize: 14, lineHeight: 20 }}>
                Free, right here in the app
              </ILText>
            </View>
            <MaterialIcons name="arrow-forward" size={20} color={G.ink} />
          </Pressable>
        ) : null}

        <StatRow
          items={[
            ['78,000+', 'women enrolled'],
            ['4.9★', 'average rating'],
            ['Weekly', 'live Q&A'],
          ]}
        />

        </Band>

        <Band>
          <HowYouGetIn id="100bm" />
        </Band>

        <Band>
          <Head title="Your champions" sub="Tap to meet them." />
          <ChampionCard
            name="Rekha Nagaraj"
            role="National 100 Board Members Champion, Iron Lady"
            photo={womanById('rekha').photo}
            about={`Vice President, HR & Admin. ${womanById('rekha').about}`}
            onWatch={() => watchWoman('rekha', onWatch)}
            time={womanById('rekha').time}
          />
          <ChampionCard
            name="Charu Sharma"
            role="National Board Readiness Leader, Iron Lady"
            photo={womanById('charu').photo}
            about={`Global technology leader, and a top voice in security and privacy. ${womanById('charu').about}`}
            onWatch={() => watchWoman('charu', onWatch)}
            time={womanById('charu').time}
          />
        </Band>

        <Band>
          <Head title="From the boardroom" />
          <View style={{ height: 16 }} />
          <PodcastRow episode={lakshmi} onPlay={onWatch} />
        </Band>

        {guest ? (
          <Band>
            <TicketSpot up={guest.ticketUp}>
              <ProgramTicket id="100bm" />
            </TicketSpot>
          </Band>
        ) : null}

        <Band last style={{ paddingTop: 0 }}>
          <FindCta
            title={member ? 'Register for 100 Board Members' : 'Onboarding opens as soon as you register'}
            body={
              member
                ? 'After LEP, 100BM is the six-month board journey. Open enrollment to register or complete payment.'
                : 'Find your registration, or pick a batch date if you haven’t signed up yet.'
            }
            onPress={onFind}
            ctaLabel={member ? 'Enrollment & payment' : 'Find my registration'}
          />
          {!member ? <AdvisorNote /> : null}
        </Band>
      </RevealBlocks>
    </View>
  );
}

/**
 * MBW (C-Suite League) for a guest. Copy follows iamironlady.com's MBW page: a 1-year programme
 * for C-suite mastery and the ₹1 Crore+ band, competitor- and market-centric strategy, business
 * war tactics to win without fighting. Quarter names from the programme team (Nov 2026).
 */
const MBW_QUARTERS = [
  {
    q: 'Q1',
    title: 'Discover Your Edge',
    weeks: 'Wk 1–12',
    about:
      'Find what makes you indispensable at the top — your strengths, your story and a C-suite profile the market reads the way you intend.',
  },
  {
    q: 'Q2',
    title: 'Master the Influence',
    weeks: 'Wk 13–24',
    about:
      'Pitch, negotiate and move decisions without waiting for a title. Build the alliances that speak for you in rooms you are not in.',
  },
  {
    q: 'Q3',
    title: 'See Beyond Business',
    weeks: 'Wk 25–36',
    about:
      'Think the way a board does: markets, competitors, P&L and the economy. Read the whole field, not just your function.',
  },
  {
    q: 'Q4',
    title: 'Own the Power Game',
    weeks: 'Wk 37–48',
    about:
      'Your C-suite game plan: positioning, timing and the moves to claim the role — and the ₹1 Crore+ band that comes with it.',
  },
];

/** Her six pieces: what each one does on the board is what it does for her. */
const MBW_BUILD = [
  { piece: 'queen', title: 'A C-suite profile', line: 'The queen is the piece everyone watches.', how: 'Your strengths, wins and positioning become the story the market and your board remember you by. Built in Q1.' },
  { piece: 'bishop', title: 'Influence without a title', line: 'The bishop moves things from far away.', how: 'Pitching, negotiation and the alliances that carry your ideas before the meeting starts. Built in Q2.' },
  { piece: 'rook', title: 'Board-level judgement', line: 'The rook sees the whole line.', how: 'You take one business decision apart the way a board would: the numbers, the market, the risk. Built in Q3.' },
  { piece: 'knight', title: 'Business war tactics', line: 'The knight makes the move no one saw coming.', how: 'Win without fighting. Moves for politics, bias and turf, practised on your own situations in each session.' },
  { piece: 'king', title: 'A 12-month game plan', line: 'The king is what the whole game is for.', how: 'The role, the timing and your next three moves, written and reviewed. Your route to the C-suite and the ₹1 crore+ band. Built in Q4.' },
  { piece: 'pawn', title: 'A closed senior circle', line: 'Pawns hold each other’s ground.', how: 'One cohort for the whole year, kept small. The women who hear your plan are the ones who test it.' },
];

const MBW_STEPS = [
  ['Apply', 'Tell us where you lead today and the role you want next.'],
  ['Talk to us', 'A senior advisor looks at your scope, your ambition and your plan for the next 2 to 3 years.'],
  ['Take your seat', 'About five batches a year, each one kept small on purpose.'],
];

/** Women who took this program: then and now, and (for guests) the way to all of them. */
function Voices({ id, title, sub, tone, onWatch, guest, allLabel }) {
  const all = womenFor(`p:${id}`);
  const women = all.filter((w) => w.photo || w.cut).slice(0, 8);
  return (
    <View>
      <Head title={title} sub={sub} />
      <ThenNow
        women={women}
        tone={tone}
        onWatch={onWatch}
        onAll={guest && all.length > women.length ? () => guest.goWomen(`p:${id}`) : null}
        allLabel={allLabel?.(all.length)}
        style={{ marginTop: 16 }}
      />
    </View>
  );
}

function Head({ title, sub }) {
  return (
    <>
      <ILText
        role="title"
        color={G.ink}
        accessibilityRole="header"
        style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 35, letterSpacing: -0.5 }}
      >
        {title}
      </ILText>
      {sub ? (
        <ILText role="bodySm" color={G.body} style={{ marginTop: 6, fontSize: 16, lineHeight: 22 }}>
          {sub}
        </ILText>
      ) : null}
    </>
  );
}

/** Plays a woman's own video in the app. */
function watchWoman(id, onWatch) {
  const w = womanById(id);
  onWatch({ videoUrl: w.videoUrl, title: w.after, sub: `${w.name} · ${w.role}`, autoPlay: true });
}

/** The champion: tap to read what she does for the cohort, and talk to her. */
function ChampionCard({ name, role, about, photo, onWatch, time }) {
  const [open, setOpen] = useState(false);
  return (
    <Reanimated.View
      layout={LinearTransition.duration(220)}
      style={{ marginTop: 10, borderRadius: 22, backgroundColor: open ? G.dark : '#FFFDF7', overflow: 'hidden' }}
    >
        <Pressable
          onPress={() => setOpen(!open)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          style={{ padding: 14, flexDirection: 'row', alignItems: 'center' }}
        >
          <Portrait photo={photo} name={name} size={60} />
          <View style={{ marginLeft: 14, flex: 1 }}>
            <ILText role="label" color={open ? '#FFFFFF' : G.ink} style={{ fontSize: 16, lineHeight: 23 }}>
              {name}
            </ILText>
            <ILText role="bodySm" color={open ? '#FFFFFF' : G.body} style={{ marginTop: 1, fontSize: 14, lineHeight: 19 }}>
              {role}
            </ILText>
          </View>
          <MaterialIcons name={open ? 'expand-less' : 'expand-more'} size={26} color={open ? '#FFFFFF' : G.ink} />
        </Pressable>
        {open ? (
          <Reanimated.View entering={FadeIn.duration(220)} style={{ paddingHorizontal: 16, paddingBottom: 18 }}>
            <ILText role="body" color={open ? '#FFFFFF' : G.ink} style={{ fontSize: 16, lineHeight: 24 }}>
              {about}
            </ILText>
            {onWatch ? (
              <Pressable
                onPress={onWatch}
                accessibilityRole="button"
                style={{ alignSelf: 'flex-start', marginTop: 14, minHeight: 48, borderRadius: 24, paddingLeft: 14, paddingRight: 18, backgroundColor: '#D3151C', flexDirection: 'row', alignItems: 'center' }}
              >
                <MaterialIcons name="play-arrow" size={22} color="#FFFFFF" />
                <ILText role="label" color="#FFFFFF" style={{ marginLeft: 5, fontSize: 16, lineHeight: 20 }}>
                  {`Watch her story, ${time}`}
                </ILText>
              </Pressable>
            ) : null}
          </Reanimated.View>
        ) : null}
    </Reanimated.View>
  );
}

function MbwBody({ onFind, onWatch, guest }) {
  const { items: talks } = useHomeMedia(GUEST_KINDS.CSUITE); // the leaders staff chose for the table
  const simon = useEpisode(0);
  const [quarter, setQuarter] = useState(0);
  return (
    <View>
      <HeroTop color={G.dark}>
        <View style={{ paddingTop: 10, paddingBottom: 26, overflow: 'hidden' }}>
          <View style={{ paddingHorizontal: 20 }}>
            <Headline light accentLast lines={['Every queen', 'was once a pawn.']} />
            <ILText role="body" color="#FFFFFF" style={{ marginTop: 10, fontSize: 16, lineHeight: 23 }}>
              One year, four quarters, a closed circle of senior women. Enter the C-suite, and hold your place there.
            </ILText>
          </View>
          <ChessBoard quarters={MBW_QUARTERS} active={quarter} onSelect={setQuarter} />
        </View>
      </HeroTop>

      <RevealBlocks>
        <Band>
          <Head title="Built for the top table" />
          <ILText role="body" color={G.body} style={{ marginTop: 8, fontSize: 16, lineHeight: 24 }}>
            Not a course. A war room. A year of strategy built around your market and your competitors, until the move to the C-suite is a plan with a date on it.
          </ILText>
          <View style={{ flexDirection: 'row', marginTop: 18 }}>
            {[
              ['100+', 'Iron Ladies past ₹1 crore a year'],
              ['78,000+', 'women in the Iron Lady network'],
            ].map(([n, label], i) => (
              <View key={n} style={{ flex: 1, marginLeft: i ? 10 : 0, borderRadius: 20, padding: 16, backgroundColor: '#FFFDF7' }}>
                <StatNum color="#C8161D" size={28}>
                  {n}
                </StatNum>
                <ILText role="bodySm" color={G.ink} style={{ marginTop: 2, fontSize: 16, lineHeight: 21 }}>
                  {label}
                </ILText>
              </View>
            ))}
          </View>
        </Band>

        <Band look="dark">
          <ForYou id="mbw" light />
        </Band>

        <Band>
          <Head title="What you walk out with" sub="Six pieces, one game. Touch each one." />
          <ChessSet items={MBW_BUILD} style={{ marginTop: 4 }} />
        </Band>

        <Band>
          <TopTable items={talks} onOpen={(c) => onWatch({ assetKey: c.assetKey, title: c.title, sub: c.who })} showSeat={false} />
        </Band>

        <Band>
          <Voices
            id="mbw"
            title="They made the move"
            sub="Both took MBW. Pull the line to see then and now."
            tone={G.tealMid}
            onWatch={onWatch}
            guest={guest}
          />
        </Band>

        <Band look="pink">
          <HowItRuns id="mbw" title="How the year runs" />
        </Band>

        <Band>
          <Head title="How you get in" sub="Two knight’s moves, and you are at the board." />
          <KnightPath steps={MBW_STEPS} style={{ marginTop: 20 }} />
        </Band>

        <Band>
          <Head title="Your champion" sub="Tap to meet her." />
          <ChampionCard
            name="Bavani Sivam"
            role="National C-Suite Champion, Iron Lady"
            about="She walks with every MBW cohort for the whole year, from your admission conversation to your C-suite game plan in Q4. Bring her your toughest move. That is what she is there for."
          />
        </Band>

        <Band>
          <PodcastRow episode={simon} onPlay={onWatch} />
        </Band>

        {guest ? (
          <Band>
            <TicketSpot up={guest.ticketUp}>
              <ProgramTicket id="mbw" />
            </TicketSpot>
          </Band>
        ) : null}

        <Band last style={{ paddingTop: 0 }}>
          <FindCta
            title="Is the C-suite your next move?"
            body="Tell us where you lead today. We’ll show you the fastest route to the top table."
            onPress={onFind}
            ctaLabel="Apply for MBW"
          />
          {guest ? null : <AdvisorCta />}
          <AdvisorNote />
        </Band>
      </RevealBlocks>
    </View>
  );
}

function Headline({ lines, accentLast, light }) {
  const { width } = useWindowDimensions();
  return (
    <View style={{ marginTop: 12 }}>
      {lines.map((line, i) => {
        const accent = accentLast && i === lines.length - 1;
        return (
          <ILText
            key={line}
            role="display"
            color={accent ? (light ? G.pink : G.cta) : light ? '#FFFFFF' : G.ink}
            style={{
              fontFamily: accent ? IL_FONTS.displayBold : IL_FONTS.displayBold,
              fontSize: width < 380 ? 28 : 34,
              lineHeight: 38,
              letterSpacing: -0.6,
            }}
          >
            {line}
          </ILText>
        );
      })}
    </View>
  );
}

function Section({ title, sub }) {
  return (
    <View style={{ marginTop: 24 }}>
      <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 18, lineHeight: 26 }}>
        {title}
      </ILText>
      {sub ? (
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 4, fontSize: 14, lineHeight: 20 }}>
          {sub}
        </ILText>
      ) : null}
    </View>
  );
}

function SlotRow({ label, a, as, b, bs, dark }) {
  const color = dark ? '#FFFFFF' : G.ink;
  const meta = dark ? 'rgba(255,255,255,0.7)' : G.meta;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ flex: 1 }}>
        <ILText role="eyebrow" color={dark ? G.pink : G.cta} style={[af, { fontSize: 12 }]}>
          {label}
        </ILText>
        <View style={{ flexDirection: 'row', marginTop: 8 }}>
          <View style={{ flex: 1 }}>
            <StatNum color={color} size={22}>
              {a}
            </StatNum>
            <ILText role="bodySm" color={meta} style={{ fontSize: 12 }}>
              {as}
            </ILText>
          </View>
          <View style={{ flex: 1 }}>
            <StatNum color={color} size={22}>
              {b}
            </StatNum>
            <ILText role="bodySm" color={meta} style={{ fontSize: 12 }}>
              {bs}
            </ILText>
          </View>
        </View>
      </View>
      <MaterialIcons name="check" size={18} color={color} />
    </View>
  );
}

function StatRow({ items }) {
  return (
    <View style={{ flexDirection: 'row', marginTop: 18 }}>
      {items.map((s, i) => (
        <View key={s[1]} style={{ flex: 1, marginLeft: i ? 8 : 0, borderRadius: 18, paddingVertical: 14, paddingLeft: 9, paddingRight: 4, backgroundColor: '#FFFDF7' }}>
          <StatNum size={20}>{s[0]}</StatNum>
          <ILText role="bodySm" color={G.body} style={{ marginTop: 2, fontSize: 14, lineHeight: 19 }}>
            {s[1]}
          </ILText>
        </View>
      ))}
    </View>
  );
}

function RedCta({ label, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        marginTop: 14,
        backgroundColor: G.cta,
        borderRadius: 999,
        paddingVertical: 14,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
      }}
    >
      <ILText role="label" color="#FFFFFF">
        {label}
      </ILText>
      <MaterialIcons name="arrow-forward" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
    </Pressable>
  );
}

/** A person to call: the same course-support number the app already shows to learners. */
function AdvisorCta() {
  const who = SUPPORT_CONTACTS[0];
  return (
    <Pressable
      onPress={() => Linking.openURL(`tel:${who.tel}`).catch(() => {})}
      accessibilityRole="button"
      accessibilityLabel={`Talk to an advisor. Calls ${who.name}`}
      style={{
        marginTop: 10,
        minHeight: 52,
        borderWidth: 1.5,
        borderColor: G.ink,
        borderRadius: 999,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialIcons name="call" size={18} color={G.ink} />
      <ILText role="label" color={G.ink} style={{ marginLeft: 8, fontSize: 16, lineHeight: 20 }}>
        Talk to an advisor
      </ILText>
    </Pressable>
  );
}

/** A photo, or the initial when we have none: never someone else's face. */
function Portrait({ photo, name, size }) {
  if (photo) return <Image source={photo} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: G.pink, alignItems: 'center', justifyContent: 'center' }}>
      <ILText role="title" color={G.ink} maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: size * 0.42, lineHeight: size * 0.6 }}>
        {name[0]}
      </ILText>
    </View>
  );
}

/** One wide video with its title under it. */
function WideVideo({ img, title, sub, time, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Play ${title}. ${time}`} style={{ width: '100%', borderRadius: 24, overflow: 'hidden', backgroundColor: '#C8161D' }}>
      <View style={{ width: '100%', aspectRatio: 16 / 9, overflow: 'hidden', backgroundColor: '#000000' }}>
        <Image source={img} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name="play-arrow" size={28} color="#C8161D" />
        </View>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 28 }}>
            {title}
          </ILText>
          <ILText role="bodySm" color="#FFFFFF" style={{ fontSize: 14, lineHeight: 20 }}>
            {sub}, {time}
          </ILText>
        </View>
      </View>
    </Pressable>
  );
}

function AdvisorNote() {
  return (
    <ILText role="bodySm" color={G.meta} align="center" style={{ marginTop: 14, fontSize: 14, lineHeight: 18 }}>
      LMS access · 1 year free community · scholarships available
    </ILText>
  );
}

/** One Iron Lady Speaks episode; it plays in the app. */
function PodcastRow({ episode, onPlay }) {
  return (
    <WideVideo
      img={episode.img}
      title={episode.title}
      sub={episode.person.split(' · ')[0]}
      time={episode.min}
      onPress={() => onPlay({ assetKey: episode.assetKey, title: episode.title, sub: episode.person })}
    />
  );
}
