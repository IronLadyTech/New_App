import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  Animated,
  Linking,
  Modal,
  Platform,
  StatusBar as RNStatusBar,
  View,
} from 'react-native';
import Pressable from '../../components/il/Press';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { useAuth } from '../../context/AuthContext';
import { isLepEnrolled, lepFirstName } from '../../utils/lepState';
import { buildLepEnrolledHero } from '../../utils/lepBatchHero';
import {
  resolveLepDay1Iso,
  resolveLepEnrolledCohortPhase,
} from '../../utils/lepEnrolledCohortPhase';
import LepAlumniGate from './LepAlumniGate';
import { RevealBlocks, RevealProvider } from '../../components/il/RevealScroll';
import { useSharedValue } from 'react-native-reanimated';
import { LEP_GRADUATION_DAY_OFFSET, useLepGraduationChecklist } from '../../utils/lepGraduation';
import {
  buildPreviewRegisteredHome,
  buildRegisteredHome,
  day1CalendarUrl,
  isLepProfileInfoDone,
  orientationCalendarUrl,
} from '../../utils/registeredHomeData';
import { isTaskDoneStatus, PROGRAMS } from '../../constants/programs';
import {
  learnerBatchId,
  learnerBhagText,
  learnerDomainText,
  learnerProgramDates,
  zohoLeadBatchLabel,
} from '../../utils/programAccess';
import { inferLepDay1FromZohoRaw } from '../../utils/lepDeskBatchDate';
import { updateUserProfile } from '../../services/firestore';
import { updateMyWelcomeProfile } from '../../services/functions';
import { lockLepBatchChoice } from '../../utils/lockLepBatch';
import { usePrograms } from '../../context/ProgramsContext';
import RegisteredHomeView, {
  openDay1Calendar,
} from './RegisteredHomeView';
import ChooseBatchDateScreen from '../auth/ChooseBatchDateScreen';
import { buildLepDueWeek } from '../../utils/lepBatchDueWeek';
import { useLearnerCmsBatch } from '../../hooks/useLearnerCmsBatch';
import { useLepBatchGroup } from '../../hooks/useLepBatchGroup';
import {
  LepHeader,
  Page,
  WhiteCard,
} from './LepBits';
import { useLepNav } from './useLepNav';
import { PODCASTS, PREWORK, RITUALS_WATCH } from './lepData';
import { useDaysAway } from '../../utils/appAway';
import { useEnrolledDailyPractice } from '../../hooks/useLepDailyPractice';
import { useLepPracticeStreak } from '../../hooks/useLepPracticeStreak';
import { useLepRitualsUnlocked } from '../../hooks/useLepRitualsUnlocked';
import { filterLepPracticeItems, filterLepPrework, LEP_RITUALS_PRACTICE_ID } from '../../utils/lepRitualsUnlock';
import HelpGuideFab from '../../components/il/HelpGuideFab';
import { useGlassHeaderPad } from '../../components/il/GlassHeader';
import { useCourseDemo } from '../../context/CourseDemoContext';
import { practiceKey } from '../../constants/practice';
import {
  buildUpcomingSessionCard,
} from '../../utils/lepEnrolledHomeHint';
import { isGuideTaskOpen } from '../../utils/ilGuideJourney';
import { phaseFlowFromBatch } from '../../utils/phaseUnlock';
import { enrolmentNudge, journeyNextSteps, journeyRail } from '../../utils/lepNudgePlan';
import { makeTaskDoneChecker } from '../../utils/taskDone';
import ClimbHome from '../../components/lep/home/ClimbHome';
import { useTour, useTourReplay, useTourScroller } from '../../components/il/Tour';
import { enrolledTour, registeredTour } from '../../constants/tours';
import Fold from '../../components/lep/home/Fold';
import { challengeDayLabel } from '../../components/lep/LepChallengeItems';
import SessionToday from '../../components/lep/SessionToday';
import WeekDays from '../../components/lep/WeekDays';
import useTodayThree from '../../hooks/useTodayThree';
import { LEP_PRINCIPLE_TITLES } from '../../constants/lepPrincipleWatch';
import LepHomeTakeAMoment from '../../components/lep/LepHomeTakeAMoment';
import GetReadyChecklistCard from '../../components/lep/GetReadyChecklistCard';
import LepRitualsTodayCard from '../../components/lep/LepRitualsTodayCard';
import LepChallengeCard, { ChallengeToday } from '../../components/lep/LepChallengeCard';
import { LEP_CHALLENGES, lepChallengeState } from '../../utils/lepChallenges';
import { useLepChallengeLog } from '../../hooks/useLepChallengeLog';
import { useLepFiveRitualsTracker } from '../../hooks/useLepFiveRitualsTracker';
import { formatDateIST } from '../../utils/lepBatchSchedule';
import { mergeGetReadyItems, toggleGetReadyItem } from '../../utils/lepGetReadyChecklist';
import { daysFromDay1, todayIsoIST as practiceTodayIso } from '../../utils/lepDailyPractice';
import { recordSessionJoin } from '../../services/activityTracking';
import { openMeetingUrl } from '../../utils/openMeetingUrl';
import {
  cancelLepRitualsNotifications,
  scheduleLepRitualsNotifications,
} from '../../services/lepRitualsNotifications';

function EnrolledRoute({ cmsBatch }) {
  const { profile } = useAuth();
  const day1Iso = useMemo(() => resolveLepDay1Iso(profile, cmsBatch), [profile, cmsBatch]);
  const cohortPhase = useMemo(
    () => resolveLepEnrolledCohortPhase(profile, day1Iso),
    [profile, day1Iso]
  );
  if (cohortPhase === 'alumni') return <LepAlumniGate />;
  return <EnrolledHome cmsBatch={cmsBatch} />;
}

export default function LepHomeScreen() {
  const { profile } = useAuth();
  const { batch } = useLearnerCmsBatch('lep');
  const forced = profile?.labRegStatus || null;
  // Enrolled: alumni cohort → dedicated Alumni home; else pre-launch / in-cohort enrolled home.
  const home =
    !forced && isLepEnrolled(profile) ? (
      <EnrolledRoute cmsBatch={batch} />
    ) : (
      <RegisteredHome cmsBatch={batch} preview={forced} />
    );
  // "Need help?" floats over every LEP home (registered, enrolled, alumni), above the tab bar.
  return (
    <View style={{ flex: 1 }}>
      {home}
      <HelpGuideFab />
    </View>
  );
}

function RegisteredShell({ children, scrollY, headerGone, onScrollY }) {
  // Same scroll, also driving the page's scroll reveal (the header keeps its RN Animated value).
  const revealY = useSharedValue(0);
  const page = useRef(null);
  const at = useRef(0);
  useTourScroller({
    by: (dy) => page.current?.scrollTo({ y: Math.max(0, at.current + dy), animated: true }),
    top: () => page.current?.scrollTo({ y: 0, animated: true }),
  });
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const nav = useLepNav();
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
        scrollY={scrollY}
        inert={headerGone}
      />
      <Animated.ScrollView
        ref={page}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: false,
          listener: (e) => {
            revealY.value = e.nativeEvent.contentOffset.y;
            at.current = e.nativeEvent.contentOffset.y;
            onScrollY?.(e.nativeEvent.contentOffset.y);
          },
        })}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 0,
          paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 8),
        }}
      >
        <RevealProvider scrollY={revealY}>
          <RevealBlocks>{children}</RevealBlocks>
        </RevealProvider>
      </Animated.ScrollView>
    </Page>
  );
}

function RegisteredHome({ cmsBatch, preview }) {
  const { profile, user, patchProfile } = useAuth();
  const nav = useLepNav();
  const demo = useCourseDemo();
  const { getTaskSubmission } = usePrograms();
  const [roleDismissed, setRoleDismissed] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  useTourReplay(useTour({ id: 'lep_registered', steps: registeredTour(lepFirstName(profile)), ready: !batchOpen }));
  const headerPad = useGlassHeaderPad();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [headerGone, setHeaderGone] = useState(false);
  const name = lepFirstName(profile);
  const domain = learnerDomainText(profile);
  const bhag =
    learnerBhagText(profile) ||
    demo.getSubmission('lep', practiceKey('lep-bhag'))?.data?.note ||
    '';
  const model = useMemo(() => {
    if (preview && preview !== 'live') return buildPreviewRegisteredHome(preview, name);
    return buildRegisteredHome({
      profile,
      cmsBatch,
      viaDone: isTaskDoneStatus(getTaskSubmission(PROGRAMS.LEP, 'lep-via-survey')?.status),
      nsdcDone: isTaskDoneStatus(getTaskSubmission(PROGRAMS.LEP, 'lep-prep-nsdc')?.status),
      bhagDone: Boolean(String(bhag).trim()),
      profileDone: isLepProfileInfoDone(profile),
    });
  }, [preview, name, profile, cmsBatch, bhag, getTaskSubmission]);
  const lepAccess = profile?.programAccess?.lep || {};
  const batchLabel = zohoLeadBatchLabel(profile, 'lep');
  const day1Iso = useMemo(() => {
    if (preview && preview !== 'live') return model.day1Iso || '';
    return (
      (cmsBatch?.day1Date && String(cmsBatch.day1Date).slice(0, 10)) ||
      model.day1Iso ||
      learnerProgramDates(profile, 'lep').start ||
      String(lepAccess.day1Date || '').slice(0, 10) ||
      inferLepDay1FromZohoRaw(lepAccess.zohoRawBatch || lepAccess.zohoBatchKey || batchLabel || '') ||
      ''
    );
  }, [preview, cmsBatch?.day1Date, model.day1Iso, profile, lepAccess, batchLabel]);
  // Part-paid: the enrolment ask gets louder as orientation nears (gentle → firm → urgent → last call).
  const enrolNudge = useMemo(
    () => (day1Iso ? enrolmentNudge(profile, day1Iso, practiceTodayIso()) : null),
    [profile, day1Iso]
  );
  const upcomingSession = useMemo(
    () =>
      buildUpcomingSessionCard(cmsBatch, {
        day1Iso,
        registeredIntensiveOnly: true,
      }),
    [cmsBatch, day1Iso]
  );
  const guideContext = useMemo(
    () => ({
      programId: PROGRAMS.LEP,
      regStatus: model.status,
      cmsBatchId: cmsBatch?.id || profile?.cmsBatchId || null,
      day1Date: day1Iso || null,
      lepBatch:
        day1Iso || cmsBatch
          ? {
              nextSessionTitle: upcomingSession.title,
              nextSessionWhen: [upcomingSession.when, upcomingSession.hours].filter(Boolean).join(' · '),
            }
          : null,
    }),
    [
      model.status,
      day1Iso,
      cmsBatch,
      profile?.cmsBatchId,
      upcomingSession.title,
      upcomingSession.when,
      upcomingSession.hours,
    ]
  );

  // Domain already comes from welcome / Zoho profile — only ask when it is missing.
  const roleOn = !roleDismissed && !domain;

  const saveRole = (picked) => {
    const next = { domain: picked, leadershipRole: picked };
    patchProfile(next);
    if (user?.uid && user.uid !== 'preview') {
      updateUserProfile(user.uid, next).catch(() => {});
      updateMyWelcomeProfile({ domain: picked }).catch(() => {});
    }
  };

  const lockBatch = (picked) => {
    setBatchOpen(false);
    lockLepBatchChoice({ user, profile, patchProfile, picked }).catch(() => {});
  };

  const openTask = (task) => {
    if (task.id === 'enroll') nav.goEnroll();
    else if (task.id === 'via') nav.goCourseTask(PROGRAMS.LEP, 'lep-via-survey');
    else if (task.id === 'bhag') nav.goPractice('lep', 'lep-bhag');
    else if (task.id === 'nsdc') nav.goCourseTask(PROGRAMS.LEP, 'lep-prep-nsdc');
    else if (task.id === 'profile') nav.goCompleteProfile();
  };

  const onPhaseCta = (phase) => {
    if (phase?.ctaBlocked) return;
    const taskId = phase?.ctaTaskId;
    if (
      taskId === 'calendar' ||
      taskId === 'day1' ||
      taskId === 'orientation' ||
      (phase?.key === 'day1' && String(phase?.cta || '').toLowerCase().includes('calendar'))
    ) {
      const milestone = model.milestone || phase?.label || 'Day 1';
      const url =
        milestone === 'Orientation'
          ? orientationCalendarUrl(model.orientationIso, model.orientationClock)
          : day1CalendarUrl(model.day1Iso, model.day1Clock);
      if (url) openDay1Calendar(url);
      else nav.goSchedule();
      return;
    }
    if (taskId === 'batch' || String(phase?.cta || '').includes('batch date')) {
      setBatchOpen(true);
      return;
    }
    if (taskId === 'enroll') {
      openTask({ id: 'enroll' });
      return;
    }
    if (phase?.key === 'prework') {
      const pre =
        model.tasks.find(
          (task) => ['via', 'bhag', 'nsdc', 'profile'].includes(task.id) && task.state !== 'done'
        ) || model.tasks.find((task) => task.id === taskId);
      if (pre) openTask(pre);
      return;
    }
    const current =
      model.tasks.find((task) => task.id === taskId) ||
      model.tasks.find((task) => task.state === 'now') ||
      model.tasks[0];
    if (current) openTask(current);
  };

  const onCta = () => {
    const phase = (model.phases || [])[model.lockerStep] || model.phases?.[0];
    if (phase) onPhaseCta(phase);
  };

  return (
    <View style={{ flex: 1 }}>
      <RegisteredShell
        scrollY={scrollY}
        headerGone={headerGone}
        onScrollY={(y) => {
          // Stop the faded floating header from eating taps once it is off-screen.
          const gone = y > 56;
          setHeaderGone((prev) => (prev === gone ? prev : gone));
        }}
      >
        <RegisteredHomeView
          onWoman={(w) => nav.goStories(w.id)}
          onMe={nav.goProfile}
          onAllEpisodes={() => nav.goEngageMediaList('podcast')}
          model={model}
          guideContext={guideContext}
          nudge={enrolNudge}
          onEnrol={nav.goEnroll}
          onJourney={() => nav.goMyProgram('Journey')}
          onCta={onCta}
          onPhaseCta={onPhaseCta}
          onTask={openTask}
          onVideo={() =>
            nav.goWatch({
              assetKey: 'lep:what-is',
              title: 'What is LEP?',
              sub: 'Your month, in 75 seconds',
              autoPlay: true,
            })
          }
          onStory={(story) => nav.goWatch({ assetKey: story.assetKey, title: story.title, sub: story.meta })}
          onRsvp={nav.goEngage}
          role={domain}
          roleOn={roleOn}
          onRole={saveRole}
          onDismissRole={() => setRoleDismissed(true)}
          bhag={String(bhag).trim()}
          onBhag={() => nav.goPractice('lep', 'lep-bhag')}
          topPad={headerPad}
          upcomingSession={day1Iso || model.dated ? upcomingSession : null}
          onOpenSchedule={nav.goSchedule}
        />
      </RegisteredShell>
      {batchOpen ? (
        <Modal
          visible
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={() => setBatchOpen(false)}
        >
          <ChooseBatchDateScreen
            allowChange
            onBack={() => setBatchOpen(false)}
            onLock={lockBatch}
          />
        </Modal>
      ) : null}
    </View>
  );
}

/**
 * Week 4 onward: what still stands between her and graduation, until it is all done — it stays
 * after graduation day too, so nobody quietly misses the certificate.
 */
function GraduationNudge({ day1Iso, onOpen, onAll }) {
  const checklist = useLepGraduationChecklist();
  const off = day1Iso ? daysFromDay1(practiceTodayIso(), day1Iso) : null;
  if (off == null || off < LEP_GRADUATION_DAY_OFFSET - 7 || checklist.eligible) return null;
  const daysLeft = LEP_GRADUATION_DAY_OFFSET - off;
  const when =
    daysLeft > 1 ? `Graduation in ${daysLeft} days` : daysLeft === 1 ? 'Graduation tomorrow' : daysLeft === 0 ? 'Graduation today' : 'Graduation day has passed';
  const left = checklist.missing.length;
  return (
    <WhiteCard style={{ marginTop: 14, borderRadius: 22, padding: 16, borderLeftWidth: 3, borderLeftColor: G.cta }}>
      <ILText role="eyebrow" color={G.cta} style={{ fontSize: 10 }}>
        {`${when} · ${left} step${left === 1 ? '' : 's'} left`}
      </ILText>
      <ILText role="title" color={G.ink} style={{ marginTop: 6, fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26 }}>
        {daysLeft < 0 ? 'Your certificate is waiting for these.' : 'Finish these to graduate.'}
      </ILText>
      <View style={{ marginTop: 8 }}>
        {checklist.missing.slice(0, 4).map((item) => (
          <Pressable
            key={item.taskId}
            onPress={() => onOpen(item.taskId)}
            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9 }}
          >
            <MaterialIcons name="radio-button-unchecked" size={18} color={G.meta} />
            <ILText role="label" color={G.ink} style={{ flex: 1, marginLeft: 10, fontSize: 14 }}>
              {item.title}
            </ILText>
            <MaterialIcons name="chevron-right" size={18} color={G.meta} />
          </Pressable>
        ))}
      </View>
      {left > 4 ? (
        <Pressable onPress={onAll} style={{ paddingTop: 6 }}>
          <ILText role="label" color={G.cta} style={{ fontSize: 13 }}>
            {`See all ${left} steps`}
          </ILText>
        </Pressable>
      ) : null}
    </WhiteCard>
  );
}

const ROW = { borderBottomWidth: 1, borderBottomColor: '#E2DDCC', paddingVertical: 8 };

function EnrolledHome({ cmsBatch }) {
  const { user, profile } = useAuth();
  const name = lepFirstName(profile);
  const nav = useLepNav();
  const demo = useCourseDemo();
  const { getTaskSubmission } = usePrograms();
  const group = useLepBatchGroup(profile);
  const headerPad = useGlassHeaderPad();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [headerGone, setHeaderGone] = useState(false);
  // Live Zoho batch only — empty Zoho must not unlock rituals via a stale group range.
  const liveZohoBatch = zohoLeadBatchLabel(profile, 'lep');
  const { unlocked: ritualsUnlocked } = useLepRitualsUnlocked({
    cmsBatch,
    group,
    zohoRawBatch: liveZohoBatch || null,
  });
  // Always hide 5 Rituals here — this block is pre–Day 1 only (LEP_Flow).
  const prework = useMemo(() => {
    const base = filterLepPrework(PREWORK, false);
    return base.map((item) => ({
      ...item,
      done: Boolean(
        item.practiceId &&
          (demo.isDone('lep', practiceKey(item.practiceId)) ||
            demo.isDone('lep', item.practiceId))
      ),
    }));
  }, [demo.done]);
  const ritualsWatch = useMemo(
    () => ({
      ...RITUALS_WATCH,
      done: Boolean(
        demo.isDone('lep', practiceKey(LEP_RITUALS_PRACTICE_ID)) ||
          demo.isDone('lep', LEP_RITUALS_PRACTICE_ID)
      ),
    }),
    [demo.done]
  );
  const practiceRaw = useEnrolledDailyPractice(group, cmsBatch);
  const practice = useMemo(() => {
    let list = filterLepPracticeItems(practiceRaw, ritualsUnlocked);
    if (ritualsUnlocked && !ritualsWatch.done) {
      list = list.filter((p) => p.practiceId !== LEP_RITUALS_PRACTICE_ID);
    }
    return list;
  }, [practiceRaw, ritualsUnlocked, ritualsWatch.done]);
  // "Practise now" on a streak reminder: open her first unfinished practice once the list is in.
  // All done → she stays on Home, with today's practice in view.
  const route = useRoute();
  const navigation = useNavigation();
  const openPractice = route.params?.openPractice;
  useEffect(() => {
    if (!openPractice || !practice?.length) return;
    navigation.setParams({ openPractice: undefined });
    const next = practice.find((p) => !p.done);
    if (next) nav.goPracticeItem(next);
  }, [openPractice, practice]);
  const day1Iso = useMemo(() => resolveLepDay1Iso(profile, cmsBatch), [cmsBatch, profile]);
  const { today: ritualsToday, model: ritualsModel, toggleRitual, unmarkRitual, save: ritualsSave } =
    useLepFiveRitualsTracker(day1Iso);
  // Batches with automatic reminders get the morning nudge from the scheduler instead.
  const serverDailyRituals = cmsBatch?.status === 'live' && cmsBatch?.automationEnabled === true;
  useEffect(() => {
    if (ritualsUnlocked) {
      scheduleLepRitualsNotifications({ serverDaily: serverDailyRituals }).catch(() => {});
    } else if (day1Iso) {
      // Her batch is known and the rituals are not open (she moved to a later batch): no
      // rituals reminders on this phone until they open.
      cancelLepRitualsNotifications().catch(() => {});
    }
  }, [ritualsUnlocked, serverDailyRituals, day1Iso]);

  const day1Offset = useMemo(
    () => (day1Iso ? daysFromDay1(practiceTodayIso(), day1Iso) : null),
    [day1Iso]
  );
  const cohortPhase = useMemo(
    () => resolveLepEnrolledCohortPhase(profile, day1Iso),
    [profile, day1Iso]
  );
  // Pre–Day 1 blocks only before the cohort starts.
  const showPrelaunchBlocks = cohortPhase === 'prelaunch';
  // Keep “Watch these 2” visible until both videos are done (even on Day 1 launch day).
  const showWatchThese = showPrelaunchBlocks && prework.some((item) => !item.done);
  const showRitualsWatch = ritualsUnlocked && !ritualsWatch.done;
  const showRitualsTracker = ritualsUnlocked && ritualsWatch.done;
  // Weekly challenges: each shows only after its session ends, then 7 days, then the summary.
  const { log: challengeLog, saveDay: saveChallengeDay, saveOnce: saveChallengeOnce } = useLepChallengeLog();
  const openChallengeTask = (taskId) => nav.goCourseTask('lep', taskId);
  const challengeStates = LEP_CHALLENGES.map((c) => lepChallengeState(c, day1Iso)).filter(Boolean);
  const challengeInRituals = challengeStates.find((s) => s.phase === 'daily' && showRitualsTracker) || null;
  const challengeCards = challengeStates
    .map((s) => {
      const sub = getTaskSubmission('lep', s.challenge.taskId);
      const summaryDone = Boolean(
        sub && (String(sub.textValue || '').trim() || ['submitted', 'under_review', 'completed'].includes(sub.status))
      );
      const dailyHere = s.phase === 'daily' && s !== challengeInRituals;
      const summaryDue = s.summaryOpen && !summaryDone && !s.summaryNudgeOver;
      return { state: s, summaryDone, hideDaily: !dailyHere, show: s.phase === 'soon' || dailyHere || summaryDue };
    })
    .filter((c) => c.show)
    // One challenge at a time: the next one waits until this week's is over.
    .filter((c, _, all) => c.state.phase !== 'soon' || !(challengeInRituals || all.some((x) => !x.hideDaily && x.state.phase === 'daily')));
  const streak = useLepPracticeStreak();
  const enrolledBhag = String(
    learnerBhagText(profile) || demo.getSubmission('lep', practiceKey('lep-bhag'))?.data?.note || ''
  ).trim();
  const hero = buildLepEnrolledHero(profile, group);
  const heroChip =
    cohortPhase === 'active' && day1Offset != null && day1Offset >= 0
      ? day1Offset === 0
        ? 'Day 1 · live today'
        : day1Offset === 1
          ? 'Day 2 · live today'
          : `Day ${day1Offset + 1} of your cohort`
      : hero.launchChip;
  const dueWeek = useMemo(() => buildLepDueWeek(cmsBatch || (day1Iso ? { day1Date: day1Iso } : null)), [
    cmsBatch,
    day1Iso,
  ]);
  // Re-checked every minute, so the card turns LIVE (and back) on time while Home is open.
  const [minuteTick, setMinuteTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setMinuteTick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);
  const upcoming = useMemo(
    () => buildUpcomingSessionCard(cmsBatch, { day1Iso }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cmsBatch, day1Iso, minuteTick]
  );
  const taskIsDone = useMemo(
    () => makeTaskDoneChecker({ isDone: demo.isDone, getTaskSubmission }),
    [demo.isDone, demo.done, getTaskSubmission]
  );
  // The guide only nudges what she can open today — a locked phase's task (e.g. Program
  // Access Essentials before Orientation opens) must not be "still open this week".
  // Her own Day 1 as well as the CMS batch: the batch list arrives a moment after the app
  // opens, and without a Day 1 the strip showed Orientation · Day 1 · Day 2 for that moment,
  // then jumped to her real weeks.
  const guideFlow = useMemo(
    () => {
      const flow = phaseFlowFromBatch(PROGRAMS.LEP, cmsBatch, practiceTodayIso());
      return { ...flow, day1Iso: flow.day1Iso || day1Iso || null };
    },
    [cmsBatch, day1Iso]
  );
  // Same batch calendar as My Program: where she is, and what is still open to do.
  const rail = useMemo(() => journeyRail(profile, guideFlow), [profile, guideFlow]);
  const nextSteps = useMemo(
    () => journeyNextSteps(profile, guideFlow, taskIsDone, 99),
    [profile, guideFlow, taskIsDone]
  );
  // Back after 2+ days away: the guide opens with one Iron Lady Speaks episode (a gentle way
  // back in), different each day. Tapping the guide card plays it.
  const daysAway = useDaysAway();
  const welcomeBack = useMemo(() => {
    if (daysAway < 2 || !PODCASTS.length) return null;
    const dayIndex = Math.floor(Date.now() / 86400000);
    const ep = PODCASTS[dayIndex % PODCASTS.length];
    return ep ? { watch: { assetKey: ep.assetKey, title: ep.title, sub: ep.who }, title: ep.title, who: ep.who } : null;
  }, [daysAway]);
  const dueItemsWithDone = useMemo(
    () =>
      // Same check as the task list: submitted counts as done; sent back for changes is due again.
      (dueWeek.items || [])
        // A task whose phase has not opened yet is not due (it cannot be opened): it left the
        // guide's own list but stayed here, and the guide's fallback line read it from here —
        // "Program Access Essentials is still open this week" before Orientation had opened.
        // Due = tasks only. Live sessions are in "Next live session" and the Schedule, and the
        // "Continue Week practice" filler row was not a deadline either.
        .filter((item) => Boolean(item.taskId))
        .filter((item) => !item.taskId || isGuideTaskOpen(PROGRAMS.LEP, profile, guideFlow, item.taskId))
        .map((item) => ({
          ...item,
          done: item.taskId ? taskIsDone(PROGRAMS.LEP, item.taskId) : !!item.done,
        })),
    [dueWeek.items, taskIsDone, profile, guideFlow]
  );
  const firstName = String(name || '').trim().split(/\s+/)[0] || '';

  // Today's three: one task, one ritual, one practice. Before the rituals open, the next thing
  // to prepare stands in their place.
  const threeSlots = useMemo(() => {
    const task = (t, meta) => ({
      key: `task:${t.taskId}`,
      label: 'Task',
      icon: 'edit-note',
      title: t.title,
      meta,
      done: taskIsDone(PROGRAMS.LEP, t.taskId),
      onPress: () => nav.goCourseTask(PROGRAMS.LEP, t.taskId),
    });
    const tasks = [
      ...dueItemsWithDone.filter((d) => !d.done).map((d) => task(d, d.due ? String(d.due).replace(/^\w/, (x) => x.toLowerCase()) : '')),
      ...nextSteps.tasks.filter((t) => t.state !== 'overdue').map((t) => task(t, t.meta)),
      ...nextSteps.tasks.filter((t) => t.state === 'overdue').map((t) => task(t, 'from an earlier week')),
    ];
    const practices = practice
      .filter((p) => p.practiceId !== LEP_RITUALS_PRACTICE_ID)
      .map((p) =>
        p.taskId
          ? task(p, '')
          : {
              key: `practice:${p.practiceId}${p.principleN ? `:${p.principleN}` : ''}`,
              label: 'Practice',
              icon: p.principleN ? 'auto-stories' : 'self-improvement',
              title: p.principleN && LEP_PRINCIPLE_TITLES[p.principleN] ? `Principle ${p.principleN}: ${LEP_PRINCIPLE_TITLES[p.principleN]}` : p.title,
              meta: p.principleN ? '2 min' : '',
              daily: Boolean(p.dailyReset),
              done: p.done,
              onPress: () => nav.goPracticeItem(p),
            }
      )
      // The daily one first: it is the small thing she can finish in minutes.
      .sort((a, b) => Number(Boolean(b.daily)) - Number(Boolean(a.daily)));
    const ritual = showRitualsTracker
      ? [{
          key: 'ritual:daily',
          label: 'Ritual',
          icon: 'wb-sunny',
          title: 'Do your daily rituals',
          meta: 'even one counts',
          daily: true,
          done: ritualsSave.saved,
          onPress: () => nav.goPractice('lep', LEP_RITUALS_PRACTICE_ID),
        }]
      : showRitualsWatch
        ? [{
            key: `practice:${LEP_RITUALS_PRACTICE_ID}`,
            label: 'Ritual',
            icon: 'play-arrow',
            title: 'Learn the 5 Daily Rituals',
            meta: 'watch once',
            cta: 'Watch',
            done: false,
            onPress: () => nav.goPractice('lep', LEP_RITUALS_PRACTICE_ID),
          }]
        : [];
    const watch = showWatchThese
      ? prework.map((p) => ({
          key: `practice:${p.practiceId}`,
          label: 'Watch',
          icon: 'play-arrow',
          title: p.title,
          meta: 'before Day 1',
          cta: 'Watch',
          done: p.done,
          onPress: () => nav.goPractice('lep', p.practiceId),
        }))
      : [];
    return [
      { id: 'task', options: tasks },
      { id: 'ritual', options: ritual.length ? ritual : [...watch, ...practices, ...tasks] },
      { id: 'practice', options: [...practices, ...watch, ...tasks] },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dueItemsWithDone, nextSteps, practice, prework, taskIsDone, showRitualsTracker, showRitualsWatch, showWatchThese, ritualsSave.saved]);
  const threeDoneKey = useCallback(
    (k) => {
      const [kind, id] = k.split(':');
      if (kind === 'task') {
        if (!taskIsDone(PROGRAMS.LEP, id)) return false;
        // Handed in on an earlier day (her saved work arrived after Home opened): not today's.
        const at = getTaskSubmission(PROGRAMS.LEP, id)?.submittedAt;
        const ms = at?.toMillis?.() ?? (at ? Date.parse(at) : NaN);
        return !Number.isFinite(ms) || formatDateIST(new Date(ms)) === practiceTodayIso();
      }
      if (id === 'lep-bhag' && enrolledBhag) return true;
      return Boolean(demo.isDone('lep', practiceKey(id)) || demo.isDone('lep', id));
    },
    [taskIsDone, getTaskSubmission, demo.done, enrolledBhag]
  );
  const three = useTodayThree({
    uid: profile?.uid || user?.uid,
    today: practiceTodayIso(),
    slots: threeSlots,
    isDoneKey: threeDoneKey,
  });
  const picks = three.picks;
  const doneToday = picks.filter((p) => p.done).length;
  const classDay = day1Offset === 0 || day1Offset === 1;
  const dayFull = picks.length > 0 && doneToday === picks.length;
  const heroTitle = !picks.length
    ? `You’re up to date, ${name}.`
    : dayFull
      ? `You made it up today, ${name}.`
      : doneToday
        ? `Keep climbing, ${name}.`
        : classDay
          ? `${name}, Day ${day1Offset + 1} is today.`
          : welcomeBack
            ? `Welcome back, ${name}.`
            : `${name}, today’s climb is a short one.`;
  const openPick = (p) => {
    // One kept from earlier today carries no action of its own, only what it was.
    const [kind, id] = p.key.split(':');
    if (p.onPress) p.onPress();
    else if (kind === 'task') nav.goCourseTask(PROGRAMS.LEP, id);
    else nav.goPractice('lep', id);
  };
  // First visit: the guide shows her what is where. Never over a live class: Join comes first.
  const startTour = useTour({ id: 'lep_enrolled', steps: enrolledTour(name), ready: !upcoming.live });
  useTourReplay(startTour);
  const todayIso = practiceTodayIso();
  const sessionDays = upcoming.iso ? daysFromDay1(upcoming.iso, todayIso) : null;
  const sessionBig = Boolean(upcoming.live) || sessionDays === 0 || sessionDays === 1;
  const savedReady = demo.getSubmission('lep', 'lep-get-ready')?.data?.checked;
  const readyItems = useMemo(() => mergeGetReadyItems(savedReady), [savedReady]);
  const toggleReady = (item) => {
    const { checked, allDone } = toggleGetReadyItem(readyItems, item);
    demo.saveSubmission('lep', 'lep-get-ready', { checked }, { skipMarkDone: true });
    if (allDone) {
      demo.markDone('lep', practiceKey('lep-get-ready'));
      demo.recordLepActiveDay(practiceTodayIso());
    }
  };

  return (
    <RegisteredShell
      scrollY={scrollY}
      headerGone={headerGone}
      onScrollY={(y) => {
        const gone = y > 56;
        setHeaderGone((prev) => (prev === gone ? prev : gone));
      }}
    >
      <ClimbHome
        top={headerPad}
        kicker={cohortPhase === 'active' && day1Offset > 1 ? `Day ${day1Offset + 1} of ${LEP_GRADUATION_DAY_OFFSET + 1}` : heroChip || 'Before Day 1'}
        title={heroTitle}
        bhag={enrolledBhag}
        picks={picks}
        onPick={openPick}
        onBhag={() => nav.goPractice('lep', 'lep-bhag')}
        onMe={nav.goProfile}
        camp="Rest here. A new trail opens tomorrow."
      />

      {/* No dates yet: nothing to add or join, so nothing is shown. */}
      {upcoming.calendarUrl || upcoming.joinLink ? (
        <SessionToday
          upcoming={upcoming}
          big={sessionBig}
          whenWord={sessionDays === 1 ? 'tomorrow' : 'today'}
          onSchedule={nav.goSchedule}
          onJoin={() => {
            recordSessionJoin(upcoming.code);
            openMeetingUrl(upcoming.joinLink);
          }}
          style={{ marginTop: 20 }}
        />
      ) : null}

      {showRitualsTracker ? (
        <LepRitualsTodayCard
          today={ritualsToday}
          model={ritualsModel}
          toggleRitual={toggleRitual}
          unmarkRitual={unmarkRitual}
          save={ritualsSave}
          onOpenTracker={nav.goRitualsDashboard}
          onWatchVideo={() => nav.goPractice('lep', 'lep-rituals')}
        >
          <WeekDays streak={streak} onPress={nav.goProgress} style={{ marginTop: 18, paddingTop: 16, borderTopWidth: 1, borderTopColor: G.line }} />
        </LepRitualsTodayCard>
      ) : null}

      <LepHomeTakeAMoment
        todayIso={practiceTodayIso()}
        day1Iso={day1Iso}
        cmsBatch={cmsBatch}
        skipPrinciple={practice.some((p) => p.principleN)}
        nav={nav}
        navigation={navigation}
      />

      {/* Everything else waits in one quiet list, closed until she wants it. */}
      <View style={{ marginTop: 28 }}>
        {challengeInRituals ? (
          <Fold title={challengeInRituals.challenge.title} note={challengeDayLabel(challengeInRituals)} style={ROW}>
            <ChallengeToday
              state={challengeInRituals}
              log={challengeLog}
              saveDay={saveChallengeDay}
              saveOnce={saveChallengeOnce}
              onOpenTask={openChallengeTask}
            />
          </Fold>
        ) : null}
        {challengeCards.map((c) => (
          <Fold
            key={c.state.challenge.key}
            title={c.state.challenge.title}
            note={c.state.phase === 'daily' || c.state.phase === 'soon' ? challengeDayLabel(c.state) : 'Share how the week went'}
            style={ROW}
          >
            <LepChallengeCard
              state={c.state}
              log={challengeLog}
              saveDay={saveChallengeDay}
              saveOnce={saveChallengeOnce}
              onOpenTask={openChallengeTask}
              summaryDone={c.summaryDone}
              hideDaily={c.hideDaily}
            />
          </Fold>
        ))}

        {showPrelaunchBlocks ? (
          <Fold title="Get ready checklist" note={`${readyItems.filter((i) => i.done).length} of ${readyItems.length} ready`} style={ROW}>
            <GetReadyChecklistCard items={readyItems} onToggleItem={toggleReady} />
          </Fold>
        ) : null}
        <Pressable onPress={() => nav.goMyProgram()} accessibilityRole="button" style={[ROW, { minHeight: 56, flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1 }}>
            <ILText role="label" color={G.ink} style={{ fontSize: 15, lineHeight: 20 }}>
              My Program
            </ILText>
            <ILText role="bodySm" color={G.meta} style={{ marginTop: 1, fontSize: 13, lineHeight: 18 }}>
              All your tasks, when you want them
            </ILText>
          </View>
          <MaterialIcons name="chevron-right" size={24} color={G.meta} />
        </Pressable>
      </View>
      <GraduationNudge day1Iso={day1Iso} onOpen={(taskId) => nav.goCourseTask(PROGRAMS.LEP, taskId)} onAll={nav.goGraduation} />
    </RegisteredShell>
  );
}
