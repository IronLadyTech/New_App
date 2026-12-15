import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RevealScrollView } from '../../components/il/RevealScroll';
import { View } from 'react-native';
import Pressable from '../../components/il/Press';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import PuzzleOfDay from '../../components/lep/PuzzleOfDay';
import SessionShelf from '../../components/lep/SessionShelf';
import PrincipleSky from '../../components/lep/PrincipleSky';
import CaseFile from '../../components/lep/CaseFile';
import BoardBridge from '../../components/lep/BoardBridge';
import { useProgramRoutes } from '../../context/ProgramNavContext';
import { LEP_TOLD, LEP_WOMEN_COUNT } from '../../components/lep/lepWomen';
import ThenNow from '../../components/guest/ThenNow';
import { PieceHero, useHeroBar } from '../../components/il/ChessHero';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import LearnCategoryDock, { LEARN_CATEGORY_DOCK_PAD } from '../../components/learn/LearnCategoryDock';
import { useAuth } from '../../context/AuthContext';
import { isLepEnrolled } from '../../utils/lepState';
import { CoverThumb, LepHeader, Page, SectionHead, WhiteCard } from './LepBits';
import { useLepNav } from './useLepNav';
import { LEARN_CHIPS_ENR, LEARN_CHIPS_REG, LEARN_CITIES, LEARN_CITIES_ENR, LEARN_WHISPER, LEARN_WHISPER_ENR, PREWORK, PRINCIPLES_OPEN } from './lepData';
import { useGlassHeaderPad } from '../../components/il/GlassHeader';
import ILGuideWhisperLep from '../../components/il/ILGuideWhisperLep';
import ILGuideWhisperExtras from '../../components/il/ILGuideWhisperExtras';
import { useLearnerCmsBatch } from '../../hooks/useLearnerCmsBatch';
import { useLepRitualsUnlocked } from '../../hooks/useLepRitualsUnlocked';
import { filterLepPrework } from '../../utils/lepRitualsUnlock';
import { programsOnProfile } from '../../utils/programAccess';
import { IL_GUIDE_SURFACES } from '../../constants/ilGuide';
import { resolveLearnWhisper } from '../../utils/ilGuideProfilePrompts';
import { lepPrincipleWatch } from '../../constants/lepPrincipleWatch';
import { todayPrincipleNumber } from '../../utils/lepHomeMoment';
import { resolveLepDay1Iso } from '../../utils/lepEnrolledCohortPhase';
import { todayIsoIST as practiceTodayIso } from '../../utils/lepDailyPractice';

/** Soft teal section tint behind Explore content (every chip). */

/** Section content sits straight on the page (the tinted panel behind it was removed, 26 Nov 2026). */
function ExploreSectionSurface({ children }) {
  return <View style={{ marginTop: 10 }}>{children}</View>;
}

export default function LepLearnScreen({ route, navigation }) {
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
  // Other pages can open a section here, e.g. Learn at Stories.
  const wanted = route?.params?.chip;
  useEffect(() => {
    if (!wanted) return;
    if (chips.includes(wanted)) setChip(wanted);
    navigation?.setParams?.({ chip: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted]);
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
          piece={chip === 'Stories' ? 'queen' : 'bishop'}
          kicker={head.kicker}
          title={head.title}
          sub={head.sub}
          onLayout={onHero}
        />
        <ExploreSectionSurface key={chip}>
          {chip === 'Principles' ? (
            enrolled ? (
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
            ) : (
              <PrinciplesPane onEnroll={nav.goEnroll} onPractice={nav.goPractice} />
            )
          ) : chip === 'Stories' ? (
            <StoriesPane enrolled={enrolled} onEnroll={nav.goEnroll} nav={nav} />
          ) : (
            <ForYouPane enrolled={enrolled} nav={nav} />
          )}
        </ExploreSectionSurface>
      </RevealScrollView>
      <LearnCategoryDock items={chips} value={chip} onChange={setChip} />
    </Page>
  );
}

const REG_HEAD = {
  'For you': {
    title: 'Learn',
    kicker: 'For you',
    sub: 'Get ready for Day 1, solve an office puzzle, hear from women who did it.',
  },
  Principles: {
    title: 'The 27 Principles',
    kicker: 'Preview',
    sub: 'Start with the foundations open to registered learners. The full 27 unlock when your enrollment completes.',
  },
  Stories: {
    title: 'Stories',
    kicker: 'LEP women',
    sub: 'What they were stuck with, what they did, and what changed.',
  },
};

/** One of each kind, in the order she needs them: prepare, think, watch, hear one talk. */
function ForYouPane({ enrolled, nav }) {
  const { profile, user } = useAuth();
  const learnWhisper = useMemo(
    () => resolveLearnWhisper(profile, user?.uid, enrolled ? LEARN_WHISPER_ENR : LEARN_WHISPER),
    [profile, user?.uid, enrolled]
  );
  const watch = (item) => nav.goWatch({ assetKey: item.assetKey, title: item.title, sub: item.who });

  return (
    <>
      {enrolled ? null : <Day1Videos nav={nav} />}

      <PuzzleOfDay style={{ marginTop: enrolled ? 18 : 28 }} />

      <View style={{ marginTop: 32 }}>
        <SectionHead title="Sessions to practise with" />
      </View>
      <SessionShelf open={enrolled ? undefined : 1} onOpen={watch} onLocked={nav.goEnroll} style={{ marginTop: 14 }} />

      <View style={{ marginTop: 14 }}>
        <ILGuideWhisperLep
          surface={IL_GUIDE_SURFACES.LEARN}
          fallbackQuote={learnWhisper.quote}
          subtitle={enrolled ? 'Executive Mentor' : 'This week'}
        >
          <ILGuideWhisperExtras
            interactive={learnWhisper.interactive}
            mcq={learnWhisper.mcq}
            cityOptions={learnWhisper.interactive === 'city' ? (enrolled ? LEARN_CITIES_ENR : LEARN_CITIES) : []}
          />
        </ILGuideWhisperLep>
      </View>

      {enrolled ? null : <UnlockCard onEnroll={nav.goEnroll} />}
    </>
  );
}

/** Registered: the pre-work videos (they were on Engage, under the podcasts). */
function Day1Videos({ nav }) {
  const { batch } = useLearnerCmsBatch('lep');
  const { unlocked } = useLepRitualsUnlocked({ cmsBatch: batch });
  const items = filterLepPrework(PREWORK, unlocked);
  return (
    <View style={{ marginTop: 18 }}>
      <SectionHead title="Ready for Day 1" />
      <WhiteCard style={{ marginTop: 12, borderRadius: 22, overflow: 'hidden' }}>
        {items.map((item, i) => (
          <Pressable
            key={item.practiceId}
            onPress={() => nav.goPractice('lep', item.practiceId)}
            accessibilityRole="button"
            style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: G.line }}
          >
            <View style={{ width: 104, height: 60, borderRadius: 12, overflow: 'hidden', backgroundColor: G.dark }}>
              <CoverThumb source={item.thumb} height={60} radius={12} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 21 }}>
                {item.title}
              </ILText>
              <ILText role="bodySm" color={G.body} style={{ marginTop: 2, fontSize: 14, lineHeight: 19 }}>
                {item.min}
              </ILText>
            </View>
            <MaterialIcons name="chevron-right" size={22} color={G.meta} />
          </Pressable>
        ))}
      </WhiteCard>
    </View>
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

/** Stories and case studies in one place: first guess one woman's move, then meet the others. */
function StoriesPane({ enrolled, onEnroll, nav }) {
  const { profile } = useAuth();
  const { openBm100HomeOrDetail } = useProgramRoutes();
  const hasBoard = programsOnProfile(profile).some((p) => p.id === '100bm');
  return (
    <>
      <View style={{ marginTop: 18 }}>
        <SectionHead title="Guess her move" />
      </View>
      <CaseFile style={{ marginTop: 12 }} />
      <View style={{ marginTop: 36 }}>
        <SectionHead title="Then and now" />
      </View>
      <ThenNow
        women={LEP_TOLD}
        tone={G.tealMid}
        onWatch={nav.goWatch}
        onAll={() => nav.goWomen()}
        allLabel={`See all ${LEP_WOMEN_COUNT} LEP women`}
        style={{ marginTop: 12 }}
      />
      {!enrolled ? (
        <GateCard
          title="Make your own move"
          body="These women did it with LEP. Complete your enrollment to begin yours."
          onPress={onEnroll}
        />
      ) : hasBoard ? null : (
        <BoardBridge onWoman={(w) => nav.goStories(w.id, 'p:100bm')} onOpen={openBm100HomeOrDetail} style={{ marginTop: 36 }} />
      )}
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

const ENR_HEAD = {
  'For you': {
    kicker: 'For you',
    title: 'Learn',
    sub: 'An office puzzle, and sessions to practise with.',
  },
  Principles: {
    kicker: 'Full access',
    title: 'The 27 Principles',
    sub: '27 stars to steer by. One a day: watch it, then say it in your own words.',
  },
  Stories: {
    title: 'Stories',
    kicker: 'LEP women',
    sub: 'What they were stuck with, what they did, and what changed.',
  },
};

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
