import React, { useEffect, useMemo } from 'react';
import { RevealScrollView } from '../../components/il/RevealScroll';
import { Platform, Pressable as RNPressable, StatusBar as RNStatusBar, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import TopTable from '../../components/guest/TopTable';
import EpisodeShelf from '../../components/guest/EpisodeShelf';
import EventRoad from '../../components/lep/EventRoad';
import { HeroPiece, PieceHero } from '../../components/il/ChessHero';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { useAuth } from '../../context/AuthContext';
import { isLepEnrolled } from '../../utils/lepState';
import { LepHeader, Page, SoftChip } from './LepBits';
import { SeeAll } from '../guest/GuestBits';
import { useLepNav } from './useLepNav';
import { GUEST_KINDS } from '../../constants/cms';
import { useHomeMedia } from '../../hooks/useGuestCms';
import { CIRCLES_LOCKED } from './lepData';
import { useGlassHeaderPad } from '../../components/il/GlassHeader';
import ILGuideWhisperLep from '../../components/il/ILGuideWhisperLep';
import ILGuideWhisperExtras from '../../components/il/ILGuideWhisperExtras';
import { IL_GUIDE_SURFACES } from '../../constants/ilGuide';
import { useLearnerCmsBatch } from '../../hooks/useLearnerCmsBatch';
import { useArmyEventCalendar } from '../../hooks/useArmyEventCalendar';
import CmsEngageFeed from '../../components/lep/CmsEngageFeed';
import { useNavigation } from '@react-navigation/native';
import {
  engageIndustryOptions,
  resolveEngageWhisper,
} from '../../utils/ilGuideProfilePrompts';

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

function CsuiteVideos({ nav }) {
  const talks = useHomeMedia(GUEST_KINDS.CSUITE);
  return (
    <View style={{ marginTop: 36 }}>
      <TopTable
        title="Executive stories"
        items={talks.items}
        showSeat={false}
        onOpen={(c) => nav.goWatch({ assetKey: c.assetKey, title: c.title, sub: c.who })}
      />
      <SeeAll label={`See all ${talks.total} C-suite talks`} onPress={() => nav.goEngageMediaList('csuite')} />
    </View>
  );
}

function PodcastLibrary({ nav }) {
  const episodes = useHomeMedia(GUEST_KINDS.PODCAST);
  return (
    <View style={{ marginTop: 36 }}>
      <Heading title="Iron Lady Speaks" sub="Our podcast, on a shelf. Tap a name to open it." />
      <EpisodeShelf items={episodes.items} onOpen={(e) => nav.goWatch({ assetKey: e.assetKey, title: e.title, sub: e.person })} style={{ marginTop: 14 }} />
      <SeeAll label={`See all ${episodes.total} episodes`} onPress={() => nav.goEngageMediaList('podcast')} />
    </View>
  );
}

/** The only place for events: the road ahead, with its city filter. */
function LepEvents({ nav }) {
  const { upcoming, loading } = useArmyEventCalendar();
  return (
    <View style={{ marginTop: 36 }}>
      <Heading title="Come and meet us" sub="Tap a date to see it or save it." />
      <EventRoad events={upcoming} loading={loading} onMeet={nav.goEventDetail} style={{ marginTop: 14 }} />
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

function EnrolledEngage({ nav, topPad }) {
  const navigation = useNavigation();
  const { profile, user } = useAuth();
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const engageWhisper = useMemo(
    () => resolveEngageWhisper(profile, user?.uid),
    [profile, user?.uid]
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
      <CsuiteVideos nav={nav} />
      <PodcastLibrary nav={nav} />
      <LepEvents nav={nav} />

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

  return (
    <>
      <PieceHero topPad={topPad} piece="rook" kicker="Registered" title="The Iron Lady Army" sub="Open to every member" bleed={0} />

      <View style={{ paddingHorizontal: 20 }}>
      <CmsEngageFeed programId="lep" cmsBatch={cmsBatch} navigation={navigation} />
      {/* Order (program team): Executive stories & innovations, Iron Lady Speaks, then events. */}
      <CsuiteVideos nav={nav} />
      <PodcastLibrary nav={nav} />

      <LepEvents nav={nav} />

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
