import React, { useMemo, useState } from 'react';
import AddToCalendarButton, { InCalendarChip } from '../../components/il/AddToCalendarButton';
import { addToCalendar, useCalendarAdded } from '../../utils/calendarAdd';
import { Image, Linking, ScrollView, TextInput, View } from 'react-native';
import Pressable from '../../components/il/Press';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { useNavigation } from '@react-navigation/native';
import { GuestBackBar } from '../guest/GuestBits';
import { LepHeader, Page, ProgressDark, RedCta, Seal, SoftChip, WhisperCard, WhiteCard } from './LepBits';
import LepYourProgressContent from '../../components/lep/LepYourProgressContent';
import { useLepNav } from './useLepNav';
import { PROGRAMS } from '../../constants/programs';
import { isLepEnrolled, lepFirstName } from '../../utils/lepState';
import { useAuth } from '../../context/AuthContext';
import { useCourseDemo } from '../../context/CourseDemoContext';
import { usePrograms } from '../../context/ProgramsContext';
import { makeTaskDoneChecker } from '../../utils/taskDone';
import { useProgramRoutes } from '../../context/ProgramNavContext';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { lepFlowContextFromBatch } from '../../utils/lepFlowGates';
import { daysFromDay1, todayIsoIST } from '../../utils/lepDailyPractice';
import { useEnrolledDailyPractice, useRegisteredDailyPractice } from '../../hooks/useLepDailyPractice';
import { useLepBatchGroup } from '../../hooks/useLepBatchGroup';
import { useLepGraduationChecklist } from '../../utils/lepGraduation';
import { learnerBatchLabel, learnerProgramDates } from '../../utils/programAccess';
import { inferLepDay1FromZohoRaw } from '../../utils/lepDeskBatchDate';
import {
  lepAlumniBatchShort,
  lepTimeGreeting,
  LEP_ALUMNI_SCHEDULE_SUB_SUFFIX,
} from '../../utils/lepAlumniUi';
import { BATCH_CALENDAR_PENDING } from '../../utils/learnerBatchDisplay';
import { resolveLepDay1Iso, resolveLepEnrolledCohortPhase } from '../../utils/lepEnrolledCohortPhase';
import AlumniMonthlyChallengeCard from '../../components/lep/AlumniMonthlyChallengeCard';
import { useCmsSessionRecordings } from '../../hooks/useCmsLearnerItems';
import { useLearnerCmsBatch } from '../../hooks/useLearnerCmsBatch';
import CourseCurriculum from './CourseCurriculum';
import {
  GUIDE_FACE,
  QUIZ_Q,
  ROAD,
} from './lepData';
import {
  buildScheduleFullAgenda,
  buildScheduleWeekStrip,
  markDaysWithSessions,
  scheduleAddDaysIso,
  scheduleTodayIso,
  weekMondayIso,
} from '../../utils/lepBatchScheduleView';
import { resolveCmsBatchSessions } from '../../utils/cmsBatchSessions';
import { lepSessionCalendarUrl } from '../../utils/registeredHomeData';
import { recordSessionJoin } from '../../services/activityTracking';
import { openMeetingUrl, resolveMeetingJoinUrl } from '../../utils/openMeetingUrl';
import { openLink } from '../../utils/openLink';
import { useArmyEventSelection } from '../../hooks/useArmyEventSelection';
import {
  armyEventCalendarUrl,
  armyEventLongDateLine,
  armyEventTicketWhen,
  chapterMeetupHeadline,
} from '../../utils/armyEventCalendar';
import { HERO } from './lepData';

const ALUMNI_COMPLETE_GREEN = '#1F7A4D';

function Shell({ title, sub, right, children, scrollBottomExtra = 0 }) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  return (
    <Page>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8) }}>
        <GuestBackBar title={title} sub={sub} onBack={() => navigation.goBack()} right={right} />
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 8) + scrollBottomExtra,
        }}
      >
        {children}
      </ScrollView>
    </Page>
  );
}

function scheduleItemAllowed(item, enrolled, registeredCodes) {
  if (enrolled) return true;
  if (item.tag === 'DEADLINE') return true;
  if (item.code && registeredCodes.has(item.code)) return true;
  return /orientation|day\s*1|day\s*2/i.test(String(item.title || ''));
}

function ScheduleRow({ item, nav, alumniArchive = false, recordings = {}, navigation }) {
  const openJoin = () => {
    const joinTarget = resolveMeetingJoinUrl(item.joinLink);
    if (joinTarget) {
      recordSessionJoin(item.code);
      openMeetingUrl(joinTarget);
      return;
    }
    if (item.taskId) nav.goCourseTask(PROGRAMS.LEP, item.taskId);
    else nav.goCheckin();
  };
  const sessionCalUrl = item.dateIso
    ? lepSessionCalendarUrl({
        iso: item.dateIso,
        clockLabelText: item.startTime || item.time,
        title: item.title || 'LEP session',
        durationHours: item.durationHours || 1,
      })
    : '';
  const sessionInCal = useCalendarAdded(sessionCalUrl);
  const openCalendar = () => {
    if (!item.dateIso) {
      nav.goSchedule?.();
      return;
    }
    addToCalendar(sessionCalUrl);
  };
  const isDeadline = item.tag === 'DEADLINE' || Boolean(item.taskId);
  // Red left rail only when live or starting soon (matches Schedule mockup).
  const isLive = Boolean(item.live) || /\bIN\s+\d/i.test(String(item.tag || ''));
  const showActions = !isDeadline && !alumniArchive;
  const alumniSession = alumniArchive && !isDeadline;
  const rec = alumniSession && item.code ? recordings[item.code] : null;

  const openRecording = () => {
    if (!rec?.url) return;
    openLink(rec.url, { navigation, title: item.title || rec.title || 'Session recording' });
  };

  return (
    <View style={{ flexDirection: 'row', marginTop: 12, alignItems: 'flex-start' }}>
      <ILText
        role="label"
        color={G.ink}
        style={{ width: 64, fontSize: 12, marginTop: 16, fontWeight: '600' }}
      >
        {item.time}
      </ILText>
      <View
        style={{
          flex: 1,
          backgroundColor: G.white,
          borderRadius: 18,
          padding: 16,
          borderLeftWidth: isLive && !alumniSession ? 4 : 0,
          borderLeftColor: G.cta,
          shadowColor: '#113744',
          shadowOpacity: 0.06,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 2,
          flexDirection: alumniSession ? 'row' : 'column',
          alignItems: alumniSession ? 'center' : 'stretch',
        }}
      >
        <View style={{ flex: 1 }}>
          <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10, letterSpacing: 0.8 }]}>
            {alumniSession ? 'YOUR BATCH' : item.tag}
          </ILText>
          <ILText role="label" color={G.ink} style={{ marginTop: 8, fontSize: 16, fontWeight: '700' }}>
            {item.title}
          </ILText>
          {item.meta ? (
            <ILText role="bodySm" color={G.meta} style={{ marginTop: 4, fontSize: 13 }}>
              {item.meta}
            </ILText>
          ) : null}
        </View>
        {alumniSession ? (
          <View style={{ alignItems: 'flex-end', marginLeft: 10, alignSelf: 'center' }}>
            {rec ? (
              <Pressable
                onPress={openRecording}
                style={{
                  backgroundColor: G.ink,
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                }}
              >
                <ILText role="label" color="#FFFFFF" style={[af, { fontSize: 11 }]}>
                  Watch recording
                </ILText>
              </Pressable>
            ) : null}
            <ILText
              role="label"
              color={ALUMNI_COMPLETE_GREEN}
              style={{ marginTop: rec ? 6 : 0, fontSize: 11, fontWeight: '600' }}
            >
              Completed
            </ILText>
          </View>
        ) : null}
        {showActions ? (
          <View style={{ flexDirection: 'row', marginTop: 14, flexWrap: 'wrap' }}>
            <Pressable
              onPress={openJoin}
              style={{
                backgroundColor: G.cta,
                borderRadius: 999,
                paddingHorizontal: 16,
                paddingVertical: 10,
                marginRight: 8,
                marginBottom: 4,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <MaterialIcons name="videocam" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
              <ILText role="label" color="#FFFFFF" style={{ fontSize: 13 }}>
                Join
              </ILText>
            </Pressable>
            {sessionInCal ? (
              <InCalendarChip url={sessionCalUrl} style={{ marginBottom: 4 }} />
            ) : (
              <Pressable
                onPress={openCalendar}
                style={{
                  borderRadius: 999,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  marginBottom: 4,
                  borderWidth: 1,
                  borderColor: G.dash,
                  backgroundColor: G.white,
                }}
              >
                <ILText role="label" color={G.ink} style={{ fontSize: 13 }}>
                  Add to calendar
                </ILText>
              </Pressable>
            )}
          </View>
        ) : item.taskId ? (
          <Pressable onPress={openJoin} style={{ marginTop: 12, alignSelf: 'flex-start' }}>
            <ILText role="label" color={G.cta}>
              Open task →
            </ILText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "December 2026", or "Nov – Dec 2026" / "Dec 2026 – Jan 2027" when the week crosses a month. */
export function weekMonthLabel(weekDays = []) {
  const isos = weekDays.map((d) => String(d?.iso || '')).filter((iso) => /^\d{4}-\d{2}-\d{2}/.test(iso));
  if (!isos.length) return '';
  const part = (iso) => ({ y: iso.slice(0, 4), m: Number(iso.slice(5, 7)) - 1 });
  const a = part(isos[0]);
  const b = part(isos[isos.length - 1]);
  if (a.y === b.y && a.m === b.m) return `${MONTH_NAMES[a.m]} ${a.y}`;
  const short = (x) => MONTH_NAMES[x.m].slice(0, 3);
  return a.y === b.y ? `${short(a)} – ${short(b)} ${b.y}` : `${short(a)} ${a.y} – ${short(b)} ${b.y}`;
}

export function LepScheduleScreen() {
  const nav = useLepNav();
  const navigation = useNavigation();
  const { profile } = useAuth();
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const recordings = useCmsSessionRecordings('lep', cmsBatch);
  const todayIso = scheduleTodayIso();
  const [selectedIso, setSelectedIso] = useState(todayIso);
  const [weekStartIso, setWeekStartIso] = useState(() => weekMondayIso(todayIso));

  const batchLabel = learnerBatchLabel(profile, 'lep');
  const lepAccess = profile?.programAccess?.lep || {};
  const day1Iso =
    (cmsBatch?.day1Date && String(cmsBatch.day1Date).slice(0, 10)) ||
    learnerProgramDates(profile, 'lep').start ||
    String(lepAccess.day1Date || '').slice(0, 10) ||
    inferLepDay1FromZohoRaw(
      lepAccess.zohoRawBatch || lepAccess.zohoBatchKey || batchLabel || ''
    ) ||
    '';

  const batchAnchor = useMemo(() => {
    if (!cmsBatch && !day1Iso) return null;
    return {
      ...(cmsBatch || {}),
      day1Date: cmsBatch?.day1Date || day1Iso,
      sessions: cmsBatch?.sessions || [],
      name: cmsBatch?.name || batchLabel || 'LEP',
    };
  }, [cmsBatch, day1Iso, batchLabel]);

  const hasBatch = Boolean(batchAnchor?.day1Date || batchAnchor?.orientationDate);
  const enrolled = isLepEnrolled(profile);
  const alumniArchive =
    enrolled && resolveLepEnrolledCohortPhase(profile, day1Iso) === 'alumni';
  const registeredCodes = useMemo(() => new Set(['S0', 'S1', 'S2']), []);
  // A task she has done / submitted is no longer a deadline: it leaves the calendar.
  const demo = useCourseDemo();
  const { getTaskSubmission } = usePrograms();
  const taskIsDone = useMemo(
    () => makeTaskDoneChecker({ isDone: demo.isDone, getTaskSubmission }),
    [demo.isDone, demo.done, getTaskSubmission]
  );

  const weekDays = useMemo(() => {
    const strip = buildScheduleWeekStrip(new Date(), weekStartIso, 0).map((d) => ({
      ...d,
      on: d.iso === selectedIso,
    }));
    if (!hasBatch) return strip.map((d) => ({ ...d, hasSession: false }));
    const marked = markDaysWithSessions(strip, batchAnchor, day1Iso);
    if (enrolled) return marked;
    const allowed = new Set(
      resolveCmsBatchSessions(batchAnchor, { day1Iso })
        .filter((s) => registeredCodes.has(s.code))
        .map((s) => s.date)
    );
    return marked.map((d) => ({ ...d, hasSession: allowed.has(d.iso) }));
  }, [batchAnchor, day1Iso, selectedIso, weekStartIso, hasBatch, enrolled, registeredCodes]);

  // Full program list from selected day forward (not limited to one week).
  const visibleSections = useMemo(() => {
    if (!hasBatch) return [];
    return buildScheduleFullAgenda(batchAnchor, new Date(), day1Iso, selectedIso)
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            scheduleItemAllowed(item, enrolled, registeredCodes) &&
            !(item.taskId && taskIsDone(PROGRAMS.LEP, item.taskId))
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [batchAnchor, day1Iso, selectedIso, hasBatch, enrolled, registeredCodes, taskIsDone]);

  const shiftWeek = (delta) => {
    const nextStart = scheduleAddDaysIso(weekStartIso, delta * 7);
    setWeekStartIso(nextStart);
    const idx = weekDays.findIndex((d) => d.iso === selectedIso);
    setSelectedIso(scheduleAddDaysIso(nextStart, idx < 0 ? 0 : idx));
  };

  const sub = alumniArchive
    ? cmsBatch?.name
      ? `${cmsBatch.name}${LEP_ALUMNI_SCHEDULE_SUB_SUFFIX}`
      : batchLabel
        ? `${batchLabel}${LEP_ALUMNI_SCHEDULE_SUB_SUFFIX}`
        : `LEP batch${LEP_ALUMNI_SCHEDULE_SUB_SUFFIX}`
    : cmsBatch?.name
      ? `${cmsBatch.name} · full schedule`
      : batchLabel
        ? `${batchLabel} · full schedule`
        : 'All programs · full schedule';

  return (
    <Shell title={alumniArchive ? 'Batch calendar' : 'Schedule'} sub={sub}>
      {/* The week strip shows only weekday and date: without this she could not tell which month
          (or year, for an earlier cohort) she had moved to. */}
      <ILText
        role="title"
        color={G.ink}
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        style={{ fontFamily: IL_FONTS.display, fontSize: 18, marginTop: 14, textAlign: 'center' }}
      >
        {weekMonthLabel(weekDays)}
      </ILText>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
        <Pressable
          onPress={() => shiftWeek(-1)}
          accessibilityLabel="Previous week"
          hitSlop={8}
          style={{ width: 28, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name="chevron-left" size={22} color={G.ink} />
        </Pressable>
        {/* Seven equal pills that share the width between the arrows (fixed 40-wide pills
            overflowed on 360dp phones and pushed the right arrow off-centre). */}
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {weekDays.map((d) => {
            const on = d.iso === selectedIso;
            return (
              <Pressable
                key={d.iso}
                onPress={() => d.iso && setSelectedIso(d.iso)}
                style={{
                  flex: 1,
                  marginHorizontal: 1,
                  alignItems: 'center',
                  paddingVertical: 10,
                  borderRadius: 16,
                  backgroundColor: on ? G.dark : 'transparent',
                }}
              >
                <ILText role="eyebrow" color={on ? 'rgba(255,255,255,0.55)' : G.meta} style={[af, { fontSize: 9 }]}>
                  {d.w}
                </ILText>
                <ILText
                  role="title"
                  color={on ? '#FFFFFF' : G.ink}
                  style={{ fontFamily: IL_FONTS.display, fontSize: 17, marginTop: 4 }}
                >
                  {d.d}
                </ILText>
                {/* The dot's space is always kept, so every pill has the same height. */}
                <View
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: d.hasSession ? (on ? '#FFFFFF' : G.cta) : 'transparent',
                    marginTop: 4,
                  }}
                />
              </Pressable>
            );
          })}
        </View>
        <Pressable
          onPress={() => shiftWeek(1)}
          accessibilityLabel="Next week"
          hitSlop={8}
          style={{ width: 28, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name="chevron-right" size={22} color={G.ink} />
        </Pressable>
      </View>

      {visibleSections.length === 0 ? (
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 22, fontSize: 14, lineHeight: 20 }}>
          {hasBatch
            ? alumniArchive
              ? 'Browse earlier weeks with the arrows to see when your cohort met. Session recordings are under My Program → Sessions.'
              : 'Nothing left on your batch calendar from this day. Use the arrows to jump weeks, or open My Program → Sessions.'
            : BATCH_CALENDAR_PENDING}
        </ILText>
      ) : (
        visibleSections.map((section) => (
          <View key={section.iso} style={{ marginTop: 22 }}>
            <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 11, letterSpacing: 1 }]}>
              {section.heading}
            </ILText>
            {section.items.map((item) => (
              <ScheduleRow
                key={`${section.iso}-${item.id || item.title}`}
                item={item}
                nav={nav}
                alumniArchive={alumniArchive}
                recordings={recordings}
                navigation={navigation}
              />
            ))}
          </View>
        ))
      )}
    </Shell>
  );
}

export function LepGuideChatScreen() {
  const nav = useLepNav();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(17,55,68,0.45)' }}>
      <Pressable style={{ flex: 1 }} onPress={() => navigation.goBack()} />
      <View
        style={{
          backgroundColor: G.page,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          padding: 20,
          paddingBottom: Math.max(insets.bottom, 16) + 12,
        }}
      >
        <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 22 }}>
          IL Guide · quick chat
        </ILText>
        <View style={{ marginTop: 14 }}>
          <WhisperCard quote="You have 10 minutes. Open the ERRC Grid — four boxes, one honest answer each. I will not submit it for you." />
        </View>
        <View style={{ marginTop: 16 }}>
          <RedCta label="Open ERRC Grid" onPress={nav.goAssignment} />
        </View>
        <Pressable onPress={() => navigation.goBack()} style={{ marginTop: 12, alignItems: 'center', paddingVertical: 10 }}>
          <ILText role="label" color={G.meta}>
            Remind me at 8 AM
          </ILText>
        </Pressable>
      </View>
    </View>
  );
}

export function LepMilestoneScreen() {
  const nav = useLepNav();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: G.dark }}>
      <StatusBar style="light" />
      <View
        style={{
          flex: 1,
          paddingTop: Math.max(insets.top, 24),
          paddingBottom: Math.max(insets.bottom, 20) + 20,
          paddingHorizontal: 28,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <SoftChip onDark>Phase 03 complete</SoftChip>
        <View style={{ marginTop: 20 }}>
          <Seal />
        </View>
        <ILText
          role="display"
          color="#FFFFFF"
          style={{ marginTop: 24, fontFamily: IL_FONTS.display, fontSize: 40, lineHeight: 46, textAlign: 'center' }}
        >
          Day 1 — done.
        </ILText>
        <ILText role="body" color="rgba(248,214,212,0.88)" style={{ marginTop: 14, fontSize: 16, lineHeight: 24, textAlign: 'center' }}>
          Personal Transformation, all six tasks. You’re 3 phases into 11 — Day 2 unlocks tonight at 6:30.
        </ILText>
        <WhiteCard style={{ marginTop: 22, borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center' }}>
          <Image source={GUIDE_FACE} style={{ width: 36, height: 36, borderRadius: 18 }} />
          <ILText role="bodySm" color={G.body} style={{ flex: 1, marginLeft: 10, fontSize: 13, lineHeight: 18 }}>
            “Crucibles of Leadership was the hardest one. You did it on a Monday night.” — IL Guide
          </ILText>
        </WhiteCard>
        <View style={{ marginTop: 24, alignSelf: 'stretch' }}>
          <RedCta label="Continue to Day 2 →" onPress={nav.goPhase} />
        </View>
      </View>
    </View>
  );
}

export function LepPhaseDetailScreen() {
  const { profile } = useAuth();
  const enrolled = isLepEnrolled(profile);
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const lepFlow = { ...lepFlowContextFromBatch({ cmsBatch, day1Iso: resolveLepDay1Iso(profile, cmsBatch) }), todayIso: todayIsoIST() };
  const batchLabel = cmsBatch?.name ? String(cmsBatch.name) : 'Your batch';
  return (
    <Shell title="Leadership Essentials" sub={`LEP · ${batchLabel} · Course`}>
      <CourseCurriculum programId={PROGRAMS.LEP} enrolled={enrolled} lepFlow={lepFlow} />
    </Shell>
  );
}

export function LepAssignmentScreen() {
  const [e, setE] = useState('');
  const [r, setR] = useState('');
  const [ra, setRa] = useState('');
  const [c, setC] = useState('');
  const navigation = useNavigation();
  return (
    <Shell title="Day 2 Assignment" sub="LEP · Assignment" right={<SoftChip onDark>In progress</SoftChip>}>
      <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
        Self-paced · ~15 minutes
      </ILText>
      <ILText role="display" color={G.ink} style={{ marginTop: 8, fontFamily: IL_FONTS.display, fontSize: 32 }}>
        ERRC Grid
      </ILText>
      <ILText role="body" color={G.body} style={{ marginTop: 10, fontSize: 15, lineHeight: 22 }}>
        Eliminate, Reduce, Raise, Create — map your leadership habit before Session 3. You’ll compare grids with your cohort live, so bring a real answer to each box, not a perfect one.
      </ILText>
      <View style={{ marginTop: 14, backgroundColor: G.dark, borderRadius: 18, padding: 14 }}>
        <ILText role="body" color="#FFFFFF" style={{ fontSize: 14, lineHeight: 20 }}>
          Due before this week’s live Q&A — your cohort will compare grids on the call.
        </ILText>
      </View>
      <ILText role="title" color={G.ink} style={{ marginTop: 22, fontFamily: IL_FONTS.display, fontSize: 20 }}>
        Your grid
      </ILText>
      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        <GridBox label="Eliminate" hint="Habits that no longer serve how you lead" value={e} onChange={setE} />
        <View style={{ width: 10 }} />
        <GridBox label="Reduce" hint="Habits to scale back, not drop entirely" value={r} onChange={setR} />
      </View>
      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        <GridBox label="Raise" hint="What you will do more of, on purpose" value={ra} onChange={setRa} />
        <View style={{ width: 10 }} />
        <GridBox label="Create" hint="The new habit the room will notice" value={c} onChange={setC} />
      </View>
      <View style={{ marginTop: 20 }}>
        <RedCta label="Submit" onPress={() => navigation.goBack()} />
      </View>
    </Shell>
  );
}

function GridBox({ label, hint, value, onChange }) {
  return (
    <WhiteCard style={{ flex: 1, borderRadius: 16, padding: 12 }}>
      <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
        {label}
      </ILText>
      <ILText role="bodySm" color={G.meta} style={{ marginTop: 4, fontSize: 11, lineHeight: 15 }}>
        {hint}
      </ILText>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Tap to add"
        placeholderTextColor="#B8B4A8"
        multiline
        style={{
          marginTop: 10,
          minHeight: 64,
          borderWidth: 1,
          borderStyle: 'dashed',
          borderColor: G.dash,
          borderRadius: 12,
          padding: 8,
          fontFamily: IL_FONTS.regular,
          fontSize: 13,
          color: G.ink,
        }}
      />
    </WhiteCard>
  );
}

export function LepQuizScreen() {
  const [pick, setPick] = useState(1);
  return (
    <Shell title="27 Principles Quiz" sub="LEP · 10 · Final Evaluation">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
          Question {QUIZ_Q.n} of {QUIZ_Q.total}
        </ILText>
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 12 }}>
          No timer
        </ILText>
      </View>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: G.line, marginTop: 12, overflow: 'hidden' }}>
        <View style={{ width: '40%', height: 4, backgroundColor: G.cta }} />
      </View>
      <ILText
        role="title"
        color={G.ink}
        style={{ marginTop: 22, fontFamily: IL_FONTS.display, fontSize: 24, lineHeight: 30 }}
      >
        {QUIZ_Q.q}
      </ILText>
      {QUIZ_Q.options.map((opt, i) => {
        const on = pick === i;
        return (
          <Pressable
            key={opt}
            onPress={() => setPick(i)}
            style={{
              marginTop: 10,
              borderRadius: 18,
              padding: 16,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: on ? G.white : G.white,
              borderWidth: on ? 2 : 1,
              borderColor: on ? G.dark : G.line,
            }}
          >
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: on ? G.dark : G.mutedFill,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}
            >
              <ILText role="label" color={on ? '#FFFFFF' : G.ink}>
                {String.fromCharCode(65 + i)}
              </ILText>
            </View>
            <ILText role="label" color={G.ink} style={{ flex: 1 }}>
              {opt}
            </ILText>
            {on ? <MaterialIcons name="check-circle" size={20} color={G.ink} /> : null}
          </Pressable>
        );
      })}
      <View style={{ marginTop: 24 }}>
        <RedCta label="Check answer" onPress={() => {}} />
      </View>
    </Shell>
  );
}

/** Day 1 as "14 Nov". */
function shortDay(iso) {
  const [y, m, d] = String(iso || '').split('-').map(Number);
  if (!y || !m || !d) return '';
  return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]}`;
}

/**
 * Today's checklist — her real plan for today (the same list as Home), never sample data:
 * the count is only what she completed, and the day / week line follows her own Day 1
 * (before Day 1 it says when the programme starts, never "Week 2").
 */
export function LepTodayChecklistScreen() {
  const { profile } = useAuth();
  const name = lepFirstName(profile);
  const nav = useLepNav();
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const group = useLepBatchGroup(profile);
  const enrolled = isLepEnrolled(profile);
  const enrolledItems = useEnrolledDailyPractice(group, cmsBatch);
  const registeredItems = useRegisteredDailyPractice(group, cmsBatch);
  const items = (enrolled ? enrolledItems : registeredItems) || [];
  const day1Iso = resolveLepDay1Iso(profile, cmsBatch);
  const offset = daysFromDay1(todayIsoIST(), day1Iso);

  const done = items.filter((i) => i.done).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;
  const next = items.find((i) => !i.done) || null;
  const sub =
    offset == null
      ? 'Before your program'
      : offset < 0
        ? `Program starts ${shortDay(day1Iso)} · ${-offset} day${offset === -1 ? '' : 's'} to go`
        : `Day ${offset + 1} of your program · Week ${Math.floor(offset / 7) + 1}`;

  return (
    <Shell title={`Today, ${name}`} sub={sub}>
      <ProgressDark
        kicker={`${done} of ${items.length} done`}
        title={items.length && done === items.length ? 'All done for today' : 'Your plan for today'}
        percent={percent}
        right=" "
      />
      {next ? (
        <View style={{ marginTop: 14 }}>
          <WhisperCard quote={`Next, ${name}: ${next.title}.`} onPress={() => nav.goPracticeItem(next)} />
        </View>
      ) : null}
      <WhiteCard style={{ marginTop: 14, borderRadius: 22, paddingHorizontal: 16 }}>
        {items.length ? (
          items.map((item, i) => (
            <Pressable
              key={item.id || item.title}
              onPress={() => nav.goPracticeItem(item)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                paddingVertical: 14,
                borderBottomWidth: i === items.length - 1 ? 0 : 1,
                borderBottomColor: G.line,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <MaterialIcons
                name={item.done ? 'check-circle' : 'radio-button-unchecked'}
                size={22}
                color={item.done ? G.ink : '#C8C4B6'}
              />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <ILText role="label" color={G.ink}>
                  {item.title}
                </ILText>
                {item.meta ? (
                  <ILText role="bodySm" color={G.meta} style={{ marginTop: 2, fontSize: 12 }}>
                    {item.meta}
                  </ILText>
                ) : null}
              </View>
            </Pressable>
          ))
        ) : (
          <View style={{ paddingVertical: 18 }}>
            <ILText role="body" color={G.meta}>
              Nothing due today.
            </ILText>
          </View>
        )}
      </WhiteCard>
    </Shell>
  );
}

export function LepSessionCheckinScreen() {
  const [att, setAtt] = useState('attended');
  const [note, setNote] = useState('');
  const navigation = useNavigation();
  return (
    <Shell title="Session check-in" sub="30 seconds · no manual tracking">
      <ILText role="body" color={G.body} style={{ fontSize: 15, lineHeight: 22 }}>
        How did this session go?
      </ILText>
      {['attended', 'missed', 'issue'].map((k) => (
        <Pressable
          key={k}
          onPress={() => setAtt(k)}
          style={{
            marginTop: 10,
            borderRadius: 16,
            padding: 16,
            borderWidth: att === k ? 2 : 1,
            borderColor: att === k ? G.dark : G.line,
            backgroundColor: G.white,
          }}
        >
          <ILText role="label" color={G.ink}>
            {k === 'attended' ? 'Attended' : k === 'missed' ? 'Missed' : 'Issue'}
          </ILText>
        </Pressable>
      ))}
      <ILText role="label" color={G.ink} style={{ marginTop: 22 }}>
        One thing I’ll do differently
      </ILText>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Write one line"
        placeholderTextColor="#B8B4A8"
        multiline
        style={{
          marginTop: 10,
          minHeight: 90,
          backgroundColor: G.white,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: G.line,
          padding: 14,
          fontFamily: IL_FONTS.regular,
          fontSize: 15,
          color: G.ink,
        }}
      />
      <View style={{ marginTop: 20 }}>
        <RedCta label="Save check-in" onPress={() => navigation.goBack()} />
      </View>
    </Shell>
  );
}

export function LepFirstMonthScreen() {
  return (
    <Shell title="Road to graduation" sub="LEP · Batch 42">
      <View style={{ backgroundColor: G.dark, borderRadius: 24, padding: 20 }}>
        <ILText role="eyebrow" color={G.pink} style={[af, { fontSize: 10 }]}>
          Graduation in 16 days · Week 4
        </ILText>
        <ILText role="display" color="#FFFFFF" style={{ marginTop: 10, fontFamily: IL_FONTS.display, fontSize: 28 }}>
          You’re on track.
        </ILText>
        <ILText role="body" color="rgba(255,255,255,0.7)" style={{ marginTop: 8 }}>
          Attendance 5 of 6
        </ILText>
      </View>
      <View style={{ marginTop: 20 }}>
        {ROAD.map((r, i) => (
          <View key={r.title} style={{ flexDirection: 'row' }}>
            <View style={{ width: 28, alignItems: 'center' }}>
              <View
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: r.done ? G.dark : r.now ? G.cta : G.line,
                  borderWidth: r.now ? 4 : 0,
                  borderColor: G.pink,
                }}
              />
              {i < ROAD.length - 1 ? <View style={{ width: 2, flex: 1, backgroundColor: G.line }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: 18, marginLeft: 8 }}>
              <ILText role="label" color={G.ink}>
                {r.title}
              </ILText>
              <ILText role="bodySm" color={G.meta} style={{ marginTop: 4, fontSize: 12 }}>
                {r.sub}
              </ILText>
            </View>
          </View>
        ))}
      </View>
    </Shell>
  );
}

export function LepEventDetailScreen() {
  const nav = useLepNav();
  const { profile } = useAuth();
  const { event, loading } = useArmyEventSelection();
  const name = profile?.displayName || lepFirstName(profile) || 'Guest';
  const batch = lepAlumniBatchShort(profile);
  const headline = chapterMeetupHeadline(event);
  const { weekdayDate, timeRange } = armyEventLongDateLine(event || {});
  const cityLine = event?.city ? `${event.city} · Indiranagar` : 'In person';

  if (!event && loading) {
    return (
      <Shell title="Event" sub="Community">
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 12 }}>
          Loading the latest meetup…
        </ILText>
      </Shell>
    );
  }

  if (!event) {
    return (
      <Shell title="Event" sub="Community">
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 12 }}>
          No upcoming chapter meetups on the calendar yet. Check again soon.
        </ILText>
      </Shell>
    );
  }

  return (
    <Shell title="Event" sub="Community" scrollBottomExtra={24}>
      <WhiteCard style={{ borderRadius: 24, overflow: 'hidden', padding: 0 }}>
        <View style={{ height: 200, backgroundColor: G.dark }}>
          <Image source={HERO} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          <View
            style={{
              position: 'absolute',
              left: 14,
              top: 14,
              backgroundColor: G.cta,
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 5,
            }}
          >
            <ILText role="eyebrow" color="#FFFFFF" style={[af, { fontSize: 9 }]}>
              CHAPTER MEETUP · IN PERSON
            </ILText>
          </View>
          <View style={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
            <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.display, fontSize: 26, lineHeight: 32 }}>
              {headline}
            </ILText>
          </View>
        </View>
      </WhiteCard>

      <WhiteCard style={{ marginTop: 14, borderRadius: 22, padding: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <MaterialIcons name="event" size={20} color={G.ink} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <ILText role="label" color={G.ink}>
              {weekdayDate}
            </ILText>
            <ILText role="bodySm" color={G.meta} style={{ marginTop: 4, fontSize: 13 }}>
              {timeRange}
            </ILText>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 16 }}>
          <MaterialIcons name="place" size={20} color={G.ink} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <ILText role="label" color={G.ink}>
              Venue shared after RSVP
            </ILText>
            <ILText role="bodySm" color={G.meta} style={{ marginTop: 4, fontSize: 13 }}>
              {cityLine}
            </ILText>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 16 }}>
          <MaterialIcons name="groups" size={20} color={G.ink} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <ILText role="label" color={G.ink}>
              42 going
            </ILText>
            <ILText role="bodySm" color={G.meta} style={{ marginTop: 4, fontSize: 13 }}>
              3 from your circle
            </ILText>
          </View>
        </View>
      </WhiteCard>

      <Pressable onPress={() => nav.goTicket(event)}>
        <WhiteCard style={{ marginTop: 14, borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialIcons name="check-circle" size={18} color={ALUMNI_COMPLETE_GREEN} />
              <ILText role="label" color={G.cta} style={{ marginLeft: 6, fontSize: 13 }}>
                YOU&apos;RE GOING
              </ILText>
            </View>
            <ILText role="title" color={G.ink} style={{ marginTop: 10, fontFamily: IL_FONTS.display, fontSize: 22 }}>
              {name}
            </ILText>
            <ILText role="bodySm" color={G.meta} style={{ marginTop: 4, fontSize: 13 }}>
              LEP · {batch}
            </ILText>
          </View>
          <View
            style={{
              width: 88,
              height: 88,
              borderRadius: 12,
              backgroundColor: G.mutedFill,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="qr-code-2" size={72} color={G.ink} />
          </View>
        </WhiteCard>
      </Pressable>
      <ILText role="bodySm" color={G.meta} style={{ marginTop: 10, textAlign: 'center', fontSize: 12 }}>
        Show at the door · works offline
      </ILText>
      <AddToCalendarButton url={armyEventCalendarUrl(event)} style={{ marginTop: 18 }} />
    </Shell>
  );
}

export function LepEventTicketScreen() {
  const { profile } = useAuth();
  const { event, loading } = useArmyEventSelection();
  const name = profile?.displayName || lepFirstName(profile) || 'Guest';
  const headline = chapterMeetupHeadline(event);
  const when = armyEventTicketWhen(event);

  if (!event && loading) {
    return (
      <Shell title="Event ticket" sub="Loading…">
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 12 }}>
          Loading your ticket…
        </ILText>
      </Shell>
    );
  }

  if (!event) {
    return (
      <Shell title="Event ticket" sub="No upcoming meetup">
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 12 }}>
          No chapter meetup is scheduled yet.
        </ILText>
      </Shell>
    );
  }

  return (
    <Shell title="Event ticket" sub={headline}>
      <WhiteCard style={{ borderRadius: 24, padding: 20, alignItems: 'center' }}>
        <SoftChip>QR ticket · works offline</SoftChip>
        <View
          style={{
            width: 180,
            height: 180,
            marginTop: 20,
            backgroundColor: G.mutedFill,
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialIcons name="qr-code-2" size={120} color={G.ink} />
        </View>
        <ILText role="title" color={G.ink} style={{ marginTop: 18, fontFamily: IL_FONTS.display, fontSize: 22 }}>
          {name}
        </ILText>
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 6, textAlign: 'center' }}>
          {when || event.whenLabel}
        </ILText>
      </WhiteCard>
      <AddToCalendarButton url={armyEventCalendarUrl(event)} style={{ marginTop: 18 }} />
    </Shell>
  );
}

export function LepProgressScreen() {
  const nav = useLepNav();
  return (
    <Shell title="Your progress" sub="Across all programs" scrollBottomExtra={24}>
      <LepYourProgressContent
        onOpenRitualsWeek={nav.goRitualsDashboard}
        onOpenWeeklyBrief={nav.goWeeklyBrief}
        onOpenPhase={(phaseId) => nav.goCoursePhase('lep', phaseId)}
      />
    </Shell>
  );
}

function Row({ k, v }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}>
      <ILText role="label" color={G.ink}>
        {k}
      </ILText>
      <ILText role="label" color={G.cta}>
        {v}
      </ILText>
    </View>
  );
}

export function LepCertificateScreen() {
  const { profile } = useAuth();
  const name = lepFullNameSafe(profile);
  return (
    <Shell title="Certificate" sub="LEP · 11 Certificate">
      <WhiteCard style={{ borderRadius: 24, padding: 24, alignItems: 'center' }}>
        <View style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: G.cta }} />
        <ILText role="eyebrow" color={G.cta} style={[af, { marginTop: 16, fontSize: 10 }]}>
          Certificate of completion
        </ILText>
        <ILText role="display" color={G.ink} style={{ marginTop: 10, fontFamily: IL_FONTS.display, fontSize: 28, textAlign: 'center' }}>
          {name}
        </ILText>
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 8 }}>
          has completed the
        </ILText>
        <ILText role="title" color={G.ink} style={{ marginTop: 6, fontFamily: IL_FONTS.display, fontSize: 22, textAlign: 'center' }}>
          Leadership Essentials Program
        </ILText>
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 14, fontSize: 12 }}>
          Batch 42 · Issued on completion · ID IL-LEP-042-01733
        </ILText>
      </WhiteCard>
      <ILText role="bodySm" color={G.meta} style={{ marginTop: 16, fontSize: 13 }}>
        Preview — unlocks after Attendance and the Final Evaluation.
      </ILText>
      <View style={{ marginTop: 18 }}>
        <RedCta label="Add to LinkedIn profile +" />
      </View>
    </Shell>
  );
}

function lepFullNameSafe(profile) {
  return profile?.displayName || 'Ananya Rao';
}

export function LepNudgeSettingsScreen() {
  return (
    <Shell title="Nudges & reminders" sub="You control the volume">
      {['Push', 'WhatsApp', 'Email'].map((c) => (
        <WhiteCard key={c} style={{ marginTop: 10, borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
          <ILText role="label" color={G.ink}>
            {c}
          </ILText>
          <ILText role="label" color={G.cta}>
            On
          </ILText>
        </WhiteCard>
      ))}
      <ILText role="bodySm" color={G.meta} style={{ marginTop: 16, fontSize: 13, lineHeight: 18 }}>
        Quiet hours 9 PM – 7 AM · max 2 nudges a day · IL Guide’s tone: Gentle
      </ILText>
      <View style={{ marginTop: 20 }}>
        <RedCta label="Save" />
      </View>
    </Shell>
  );
}

/**
 * Graduation is earned: until every required step is done (utils/lepGraduation.js), she sees
 * what stands between her and the certificate — each step one tap away — not the celebration.
 */
function GraduationPending({ name, checklist }) {
  const nav = useLepNav();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: G.dark }}>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: Math.max(insets.top, 8) + 48,
          paddingHorizontal: 24,
          paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 20),
        }}
      >
        <SoftChip onDark>Leadership Essentials Program</SoftChip>
        <ILText
          role="display"
          color="#FFFFFF"
          style={{ marginTop: 18, fontFamily: IL_FONTS.display, fontSize: 30, lineHeight: 36 }}
        >
          {checklist.missing.length === 1
            ? `One step to your certificate, ${name}.`
            : `${checklist.missing.length} steps to your certificate, ${name}.`}
        </ILText>
        <ILText role="body" color="rgba(248,214,212,0.88)" style={{ marginTop: 10, fontSize: 15, lineHeight: 22 }}>
          {`${checklist.doneCount} of ${checklist.total} done. Tap a step to finish it.`}
        </ILText>
        <View style={{ marginTop: 18, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)' }}>
          <View
            style={{
              width: `${Math.round((checklist.doneCount / Math.max(1, checklist.total)) * 100)}%`,
              height: 6,
              borderRadius: 3,
              backgroundColor: G.cta,
            }}
          />
        </View>
        <View style={{ marginTop: 18 }}>
          {checklist.items.map((item) => (
            <Pressable
              key={item.taskId}
              onPress={item.done ? undefined : () => nav.goCourseTask(PROGRAMS.LEP, item.taskId)}
              disabled={item.done}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 14,
                paddingHorizontal: 14,
                marginBottom: 8,
                borderRadius: 16,
                backgroundColor: item.done ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)',
              }}
            >
              <MaterialIcons
                name={item.done ? 'check-circle' : 'radio-button-unchecked'}
                size={22}
                color={item.done ? '#8FD3A8' : '#FFFFFF'}
              />
              <ILText
                role="label"
                color={item.done ? 'rgba(255,255,255,0.55)' : '#FFFFFF'}
                style={{ flex: 1, marginLeft: 12, fontSize: 14.5 }}
              >
                {item.title}
              </ILText>
              {item.done ? null : <MaterialIcons name="chevron-right" size={20} color="rgba(255,255,255,0.7)" />}
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

export function LepGraduationScreen({ onCelebrated }) {
  const { profile } = useAuth();
  const name = lepFirstName(profile);
  const nav = useLepNav();
  const insets = useSafeAreaInsets();
  const batchShort = lepAlumniBatchShort(profile);
  const checklist = useLepGraduationChecklist();

  const joinAlumni = () => {
    if (typeof onCelebrated === 'function') onCelebrated();
    else nav.goAlumni();
  };

  const viewCert = () => {
    nav.goCourseTask(PROGRAMS.LEP, 'lep-certification', { fromGraduation: true });
  };

  const addLinkedIn = () => {
    Linking.openURL('https://www.linkedin.com/').catch(() => {});
  };

  if (!checklist.eligible) return <GraduationPending name={name} checklist={checklist} />;

  return (
    <View style={{ flex: 1, backgroundColor: G.dark }}>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <LepHeader
        floating
        scrim={false}
        photoUrl={profile?.photoURL}
        onNotifications={nav.goNotifications}
        onProfile={nav.goProfile}
        onCalendar={nav.goSchedule}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: Math.max(insets.top, 8) + 72,
          paddingHorizontal: 24,
          paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 20),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <SoftChip onDark>Leadership Essentials Program</SoftChip>
        <View style={{ marginTop: 24 }}>
          <Seal icon="school" />
        </View>
        <ILText
          role="display"
          color="#FFFFFF"
          style={{
            marginTop: 22,
            fontFamily: IL_FONTS.display,
            fontSize: 34,
            lineHeight: 40,
            textAlign: 'center',
          }}
        >
          You’ve graduated, {name}.
        </ILText>
        <ILText
          role="body"
          color="rgba(248,214,212,0.88)"
          style={{ marginTop: 14, fontSize: 16, lineHeight: 24, textAlign: 'center' }}
        >
          Every step done. Your LEP certificate is ready.
        </ILText>

        <WhiteCard
          style={{
            marginTop: 28,
            alignSelf: 'stretch',
            borderRadius: 20,
            padding: 16,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: 'rgba(255,255,255,0.08)',
            borderColor: 'rgba(255,255,255,0.12)',
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor: 'rgba(237,29,36,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="emoji-events" size={24} color={G.pink} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <ILText role="label" color="#FFFFFF">LEP Certification</ILText>
            <ILText role="bodySm" color="rgba(255,255,255,0.65)" style={{ marginTop: 2, fontSize: 13 }}>
              {batchShort}
            </ILText>
          </View>
          <Pressable onPress={viewCert} accessibilityRole="button">
            <ILText role="label" color={G.pink}>View</ILText>
          </Pressable>
        </WhiteCard>

        <View style={{ marginTop: 24, alignSelf: 'stretch' }}>
          <RedCta label="Join the Iron Lady Alumni →" onPress={joinAlumni} />
        </View>
        <Pressable
          onPress={addLinkedIn}
          style={{
            marginTop: 12,
            alignSelf: 'stretch',
            borderRadius: 999,
            paddingVertical: 14,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.35)',
          }}
        >
          <ILText role="label" color="#FFFFFF">Add to LinkedIn +</ILText>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function AlumniMediaRow({ icon, title, sub, onPress }) {
  return (
    <WhiteCard
      onPress={onPress}
      style={{
        marginTop: 10,
        borderRadius: 18,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          backgroundColor: G.pink,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name={icon} size={22} color={G.cta} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <ILText role="label" color={G.ink}>{title}</ILText>
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 2, fontSize: 12 }}>{sub}</ILText>
      </View>
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: G.cta,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name="play-arrow" size={22} color="#FFFFFF" />
      </View>
    </WhiteCard>
  );
}

export function LepAlumniHomeScreen() {
  const { profile } = useAuth();
  const name = lepFirstName(profile);
  const nav = useLepNav();
  const routes = useProgramRoutes();
  const insets = useSafeAreaInsets();
  const batchShort = lepAlumniBatchShort(profile);
  const greeting = lepTimeGreeting();
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const recordings = useCmsSessionRecordings('lep', cmsBatch);
  const gradRec = recordings.S8;
  const gradSub = gradRec?.url ? 'Graduation day film · your batch' : 'Coming soon · we’ll notify you on Engage';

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
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: Math.max(insets.top, 8) + 72,
          paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 16),
        }}
      >
        <View style={{ backgroundColor: G.dark, borderRadius: 28, padding: 20 }}>
          <SoftChip onDark>LEP Graduate · {batchShort}</SoftChip>
          <ILText
            role="display"
            color="#FFFFFF"
            style={{ marginTop: 16, fontFamily: IL_FONTS.display, fontSize: 32, lineHeight: 38 }}
          >
            {greeting}, {name}.
          </ILText>
          <View style={{ marginTop: 16, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20, padding: 16 }}>
            <AlumniMonthlyChallengeCard
              onDark
              onOpenTask={(taskId) => nav.goCourseTask('lep', taskId, { alumniPractice: true })}
            />
          </View>
        </View>

        <ILText
          role="title"
          color={G.ink}
          style={{ marginTop: 24, fontFamily: IL_FONTS.display, fontSize: 22 }}
        >
          Celebrations
        </ILText>
        <AlumniMediaRow
          icon="movie"
          title={`${batchShort} graduation film`}
          sub={gradSub}
          onPress={nav.goAlumniGraduationFilm}
        />
        <AlumniMediaRow
          icon="mic"
          title="Iron Lady Speaks"
          sub="Podcast · on Engage"
          onPress={nav.goEngage}
        />

        <Pressable onPress={nav.goAlumniCommunity}>
          <WhiteCard style={{ marginTop: 10, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center' }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: G.pink,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="groups" size={22} color={G.cta} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <ILText role="label" color={G.ink}>Alumni circle</ILText>
              <ILText role="bodySm" color={G.meta} style={{ marginTop: 2, fontSize: 12 }}>
                Community space · opening soon
              </ILText>
            </View>
            <ILText role="label" color={G.cta}>Explore</ILText>
          </WhiteCard>
        </Pressable>

        <View style={{ marginTop: 20, backgroundColor: G.dark, borderRadius: 22, padding: 18 }}>
          <ILText role="eyebrow" color={G.pink} style={[af, { fontSize: 10 }]}>
            Your next step
          </ILText>
          <ILText
            role="title"
            color="#FFFFFF"
            style={{ marginTop: 8, fontFamily: IL_FONTS.display, fontSize: 22, lineHeight: 28 }}
          >
            100 Board Members
          </ILText>
          <ILText role="body" color="rgba(255,255,255,0.72)" style={{ marginTop: 8, fontSize: 14, lineHeight: 20 }}>
            Six months online, built on what you did in LEP.
          </ILText>
          <Pressable
            onPress={routes.openBm100HomeOrDetail}
            style={{
              marginTop: 16,
              borderRadius: 999,
              paddingVertical: 14,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.35)',
            }}
          >
            <ILText role="label" color="#FFFFFF">See the 100BM journey →</ILText>
          </Pressable>
        </View>

        <Pressable onPress={nav.goGraduation} style={{ marginTop: 16, alignItems: 'center', paddingVertical: 8 }}>
          <ILText role="bodySm" color={G.meta} style={{ fontSize: 13 }}>
            View graduation & certificate again
          </ILText>
        </Pressable>
      </ScrollView>
    </Page>
  );
}
