import React, { useEffect, useMemo, useRef } from 'react';
import EpisodeFoot from '../../components/learn/EpisodeFoot';
import { addToCalendar, calendarKeyFromUrl, isCalendarAdded, useCalendarAdded } from '../../utils/calendarAdd';
import CalendarIconButton from '../../components/il/CalendarIconButton';
import { RevealScrollView } from '../../components/il/RevealScroll';
import { Platform, Pressable as RNPressable, StatusBar as RNStatusBar, View } from 'react-native';
import Pressable from '../../components/il/Press';
import OneByOneRail from '../../components/il/OneByOneRail';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import TopTable from '../../components/guest/TopTable';
import EpisodeShelf from '../../components/guest/EpisodeShelf';
import EventMonth from '../../components/guest/EventMonth';
import ThenNow from '../../components/guest/ThenNow';
import { LEP_WOMEN, LEP_WOMEN_COUNT } from '../../components/lep/lepWomen';
import { HeroPiece, PieceHero } from '../../components/il/ChessHero';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { useAuth } from '../../context/AuthContext';
import { isLepEnrolled } from '../../utils/lepState';
import { CoverThumb, LepHeader, Page, RedCta, SoftChip, WhiteCard } from './LepBits';
import { useLepNav } from './useLepNav';
import { CSUITE_HOME, EPISODES } from '../guest/guestData';
import { CIRCLES_LOCKED, PREWORK } from './lepData';
import { useGlassHeaderPad } from '../../components/il/GlassHeader';
import ILGuideWhisperLep from '../../components/il/ILGuideWhisperLep';
import ILGuideWhisperExtras from '../../components/il/ILGuideWhisperExtras';
import { IL_GUIDE_SURFACES } from '../../constants/ilGuide';
import { useLearnerCmsBatch } from '../../hooks/useLearnerCmsBatch';
import { useLepRitualsUnlocked } from '../../hooks/useLepRitualsUnlocked';
import { filterLepPrework } from '../../utils/lepRitualsUnlock';
import { useArmyEventCalendar } from '../../hooks/useArmyEventCalendar';
import { armyEventCalendarUrl } from '../../utils/armyEventCalendar';
import CmsEngageFeed from '../../components/lep/CmsEngageFeed';
import { useNavigation } from '@react-navigation/native';
import {
  engageIndustryOptions,
  resolveEngageWhisper,
} from '../../utils/ilGuideProfilePrompts';

const STORY_CARD_W = 220;
const STORY_THUMB_H = 124;
const STORY_TITLE_H = 36; // 2 lines @ 18

/** Rounded hero on cream page — avoids Android hairline flicker while scrolling. */
function EngageHeroShell({ children, style }) {
  return (
    <View style={{ alignSelf: 'stretch', backgroundColor: G.page }}>
      {/*
        Teal above the hero: on iPhone a pull-down bounces the page, and without
        this the beige page showed in a gap over the hero. Android does not
        bounce, so there it is never seen.
      */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, top: -1200, height: 1201, backgroundColor: G.dark }}
      />
      <View
        style={{
          width: '100%',
          backgroundColor: G.dark,
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 24,
          overflow: 'hidden',
          ...style,
        }}
      >
        {children}
      </View>
    </View>
  );
}

function Heading({ title, sub }) {
  return (
    <>
      <ILText role="title" color={G.ink} accessibilityRole="header" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 35, letterSpacing: -0.5 }}>
        {title}
      </ILText>
      <ILText role="bodySm" color={G.body} style={{ marginTop: 4, fontSize: 16, lineHeight: 22 }}>
        {sub}
      </ILText>
    </>
  );
}

function SeeAll({ label, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{ marginTop: 14, minHeight: 52, borderRadius: 26, borderWidth: 1.5, borderColor: G.ink, alignItems: 'center', justifyContent: 'center' }}
    >
      <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 20 }}>
        {label}
      </ILText>
    </Pressable>
  );
}

/** Women who did LEP, then and now. */
function LepStories({ nav }) {
  return (
    <View style={{ marginTop: 28 }}>
      <Heading title="They did LEP too" sub="Pull the line to see then and now." />
      <ThenNow
        women={LEP_WOMEN}
        tone={G.tealMid}
        onWatch={nav.goWatch}
        onAll={() => nav.goWomen()}
        allLabel={`See all ${LEP_WOMEN_COUNT} LEP women`}
        style={{ marginTop: 14 }}
      />
    </View>
  );
}

function CsuiteVideos({ nav }) {
  return (
    <View style={{ marginTop: 36 }}>
      <TopTable
        title="Executive stories"
        items={CSUITE_HOME}
        showSeat={false}
        onOpen={(c) => nav.goWatch({ assetKey: c.assetKey, title: c.title, sub: c.who })}
      />
      <SeeAll label={`See all ${CSUITE_HOME.length} C-suite talks`} onPress={() => nav.goEngageMediaList('csuite')} />
    </View>
  );
}

function PodcastLibrary({ nav }) {
  return (
    <View style={{ marginTop: 36 }}>
      <Heading title="Iron Lady Speaks" sub="Our podcast, on a shelf. Tap a name to open it." />
      <EpisodeShelf items={EPISODES} onOpen={(e) => nav.goWatch({ assetKey: e.assetKey, title: e.title, sub: e.person })} style={{ marginTop: 14 }} />
      <SeeAll label={`See all ${EPISODES.length} episodes`} onPress={() => nav.goEngageMediaList('podcast')} />
    </View>
  );
}

export default function LepEngageScreen() {
  const { profile } = useAuth();
  const insets = useSafeAreaInsets();
  const headerPad = useGlassHeaderPad();
  const nav = useLepNav();
  const enrolled = isLepEnrolled(profile);

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    RNStatusBar.setBarStyle('light-content');
    return undefined;
  }, []);

  return (
    <Page>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <LepHeader
        floating
        scrim={false}
        photoUrl={profile?.photoURL}
        onNotifications={nav.goNotifications}
        onProfile={nav.goProfile}
        onCalendar={nav.goSchedule}
      />
      <RevealScrollView
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={false}
        contentContainerStyle={{
          paddingTop: 0,
          paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 8) + 8,
        }}
      >
        {enrolled ? (
          <EnrolledEngage nav={nav} topPad={headerPad} />
        ) : (
          <RegisteredEngage nav={nav} topPad={headerPad} />
        )}
      </RevealScrollView>
    </Page>
  );
}

function openArmyCalendar(event) {
  addToCalendar(armyEventCalendarUrl(event));
}

function EnrolledEngage({ nav, topPad }) {
  const navigation = useNavigation();
  const { profile, user } = useAuth();
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const engageWhisper = useMemo(
    () => resolveEngageWhisper(profile, user?.uid),
    [profile, user?.uid]
  );
  const { nextOffline: chapter } = useArmyEventCalendar();
  const chapterUrl = chapter ? armyEventCalendarUrl(chapter) : '';
  useCalendarAdded(chapterUrl); // re-render on add
  const isNext = (ev) => Boolean(ev && !isCalendarAdded(calendarKeyFromUrl(chapterUrl)));
  const addBar = (ev) => (
    <View style={{ marginTop: 14 }}>
      <RedCta label="Add to calendar" icon="event" onPress={() => openArmyCalendar(ev)} />
    </View>
  );

  return (
    <>
      <EngageHeroShell
        style={{
          paddingTop: topPad + 10,
          paddingBottom: 24,
          paddingHorizontal: 20,
        }}
      >
        <HeroPiece piece="rook" height={116} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <SoftChip onDark icon="groups">
            Iron Lady Army
          </SoftChip>
          <SoftChip onDark>Member till Sep 2027</SoftChip>
        </View>
        <ILText
          role="display"
          color="#FFFFFF"
          style={{
            marginTop: 18,
            marginRight: 72,
            fontFamily: IL_FONTS.displayBold,
            fontSize: 28,
            lineHeight: 36,
            letterSpacing: -0.5,
          }}
        >
          Your Iron Lady Army
        </ILText>
        <ILText role="body" color="rgba(255,255,255,0.72)" style={{ marginTop: 8, marginRight: 72, fontSize: 16, lineHeight: 22 }}>
          Live sessions, chapters, and the women building with you
        </ILText>
      </EngageHeroShell>

      <View style={{ paddingHorizontal: 20 }}>
      <CmsEngageFeed programId="lep" cmsBatch={cmsBatch} navigation={navigation} />
      {/* Order (program team): Executive stories & innovations, Iron Lady Speaks, then events. */}
      <LepStories nav={nav} />
      <CsuiteVideos nav={nav} />
      <PodcastLibrary nav={nav} />
      <View style={{ marginTop: 36 }}>
        <Heading title="Come and meet us" sub="The red days have something on. Tap one." />
        <EventMonth style={{ marginTop: 14 }} />
      </View>

      {chapter ? (
        <WhiteCard
          style={{ marginTop: 12, borderRadius: 22, padding: 16 }}
          onPress={() => nav.goEventDetail(chapter)}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MaterialIcons name="place" size={18} color={G.ink} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <ILText role="label" color={G.ink}>
                {chapter.city ? `${chapter.city} Chapter` : 'Chapter meetup'}
              </ILText>
              <ILText role="bodySm" color={G.meta} style={{ marginTop: 3, fontSize: 12 }} numberOfLines={2}>
                {chapter.title} · {chapter.whenLabel}
              </ILText>
            </View>
            {isNext(chapter) ? null : <CalendarIconButton event={chapter} color={G.cta} />}
          </View>
          {isNext(chapter) ? addBar(chapter) : null}
        </WhiteCard>
      ) : null}

      <ILGuideWhisperLep
        surface={IL_GUIDE_SURFACES.COMMUNITY}
        fallbackQuote={engageWhisper.quote}
        subtitle="Executive Mentor"
      >
        <ILGuideWhisperExtras
          interactive={engageWhisper.interactive}
          mcq={engageWhisper.mcq}
          industryOptions={engageWhisper.interactive === 'industry' ? engageIndustryOptions() : []}
        />
      </ILGuideWhisperLep>
      </View>
    </>
  );
}

function RegisteredEngage({ nav, topPad }) {
  const navigation = useNavigation();
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const { unlocked: ritualsUnlocked } = useLepRitualsUnlocked({ cmsBatch });
  const ritualsLatch = useRef(ritualsUnlocked);
  if (ritualsUnlocked) ritualsLatch.current = true;
  const ritualsEffective = ritualsLatch.current;
  const prework = useMemo(
    () => filterLepPrework(PREWORK, ritualsEffective),
    [ritualsEffective, ritualsUnlocked]
  );

  return (
    <>
      <PieceHero topPad={topPad} piece="rook" kicker="Registered" title="The Iron Lady Army" sub="Open to every member" bleed={0} />

      <View style={{ paddingHorizontal: 20 }}>
      <CmsEngageFeed programId="lep" cmsBatch={cmsBatch} navigation={navigation} />
      {/* Order (program team): Executive stories & innovations, Iron Lady Speaks, then events. */}
      <LepStories nav={nav} />
      <CsuiteVideos nav={nav} />
      <PodcastLibrary nav={nav} />

      <View style={{ marginTop: 36 }}>
        <Heading title="Come and meet us" sub="The red days have something on. Tap one." />
        <EventMonth style={{ marginTop: 14 }} />
      </View>

      <View style={{ marginTop: 26, flexDirection: 'row', alignItems: 'flex-end' }}>
        <ILText role="title" color={G.ink} style={{ flex: 1, fontFamily: IL_FONTS.display, fontSize: 22 }}>
          Prepare for Day 1
        </ILText>
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 12 }}>
          {prework.length} essentials
        </ILText>
      </View>
      <ILText role="bodySm" color={G.meta} style={{ marginTop: 4, fontSize: 12 }}>
        Pre-work videos — not in the podcast library above
      </ILText>
      {prework.map((item) => (
        <WhiteCard
          key={item.practiceId}
          style={{ marginTop: 10, borderRadius: 18, overflow: 'hidden', flexDirection: 'row', alignItems: 'center' }}
          onPress={() => nav.goPractice('lep', item.practiceId)}
        >
          <View style={{ width: 88, height: 56, backgroundColor: G.dark }}>
            <CoverThumb source={item.thumb} play time={item.min} />
          </View>
          <View style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 10 }}>
            <ILText role="label" color={G.ink} numberOfLines={1}>
              {item.title}
            </ILText>
            <ILText role="bodySm" color={G.meta} style={{ marginTop: 3, fontSize: 12 }} numberOfLines={2}>
              {item.sub}
            </ILText>
          </View>
          <MaterialIcons name="chevron-right" size={20} color={G.meta} style={{ marginRight: 10 }} />
        </WhiteCard>
      ))}

      <View style={{ marginTop: 26, flexDirection: 'row', alignItems: 'center' }}>
        <ILText role="eyebrow" color={G.meta} style={[af, { flex: 1, fontSize: 10, letterSpacing: 1 }]}>
          IN-PROGRAM CIRCLES
        </ILText>
        <MaterialIcons name="lock" size={12} color={G.meta} />
        <ILText role="bodySm" color={G.meta} style={{ marginLeft: 4, fontSize: 11 }}>
          Enrolled members only
        </ILText>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 12 }}>
        {CIRCLES_LOCKED.map((item, i) => (
          <View
            key={item.title}
            style={{
              flex: 1,
              marginRight: i === 0 ? 10 : 0,
              borderRadius: 18,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: G.line,
              padding: 14,
              opacity: 0.7,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <MaterialIcons name={item.icon} size={18} color={G.meta} />
              <MaterialIcons name="lock" size={14} color={G.meta} />
            </View>
            <ILText role="label" color={G.meta} style={{ marginTop: 14 }}>
              {item.title}
            </ILText>
            <ILText role="bodySm" color={G.meta} style={{ marginTop: 4, fontSize: 12 }}>
              {item.meta}
            </ILText>
          </View>
        ))}
      </View>
      <ILText role="bodySm" color={G.meta} style={{ textAlign: 'center', marginTop: 16, fontSize: 13 }}>
        Batches & live breakout circles locked.
      </ILText>
      <RNPressable onPress={nav.goEnroll}>
        <ILText role="label" color={G.cta} style={{ textAlign: 'center', marginTop: 6 }}>
          Opens when your enrollment is complete →
        </ILText>
      </RNPressable>
      </View>
    </>
  );
}

function FreeDot() {
  return (
    <View style={{ backgroundColor: G.pink, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
      <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 8 }]}>
        FREE
      </ILText>
    </View>
  );
}

function PlayDot({ small }) {
  const s = small ? 28 : 40;
  return (
    <View
      style={{
        width: s,
        height: s,
        borderRadius: s / 2,
        backgroundColor: G.cta,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialIcons name="play-arrow" size={small ? 16 : 22} color="#FFFFFF" />
    </View>
  );
}
