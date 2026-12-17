import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import Pressable from '../../components/il/Press';
import ILText from '../../components/il/ILText';
import AddAllToCalendar from '../../components/il/AddAllToCalendar';
import AddToCalendarButton from '../../components/il/AddToCalendarButton';
import { MONTHS, Month } from '../../components/guest/EventMonth';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { PROGRAMS } from '../../constants/programs';
import { useAuth } from '../../context/AuthContext';
import { useCourseDemo } from '../../context/CourseDemoContext';
import { usePrograms } from '../../context/ProgramsContext';
import { useCmsSessionRecordings } from '../../hooks/useCmsLearnerItems';
import { useLearnerCmsBatch } from '../../hooks/useLearnerCmsBatch';
import { recordSessionJoin } from '../../services/activityTracking';
import { BATCH_CALENDAR_PENDING } from '../../utils/learnerBatchDisplay';
import { buildScheduleFullAgenda, scheduleTodayIso } from '../../utils/lepBatchScheduleView';
import { resolveLepDay1Iso, resolveLepEnrolledCohortPhase } from '../../utils/lepEnrolledCohortPhase';
import { isLepEnrolled } from '../../utils/lepState';
import { openLink } from '../../utils/openLink';
import { openMeetingUrl, resolveMeetingJoinUrl } from '../../utils/openMeetingUrl';
import { learnerBatchLabel } from '../../utils/programAccess';
import { makeTaskDoneChecker } from '../../utils/taskDone';
import { sessionCalendarUrl } from '../../utils/lepEnrolledHomeHint';
import { GuestBackBar } from '../guest/GuestBits';
import { Page } from './LepBits';
import { useLepNav } from './useLepNav';

const OPEN_TO_REGISTERED = new Set(['S0', 'S1', 'S2']);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const RED = '#C8161D';

const startOf = (item) => Date.parse(item.startAt || '') || Date.parse(`${item.dateIso}T09:00:00+05:30`);
const endOf = (item) => Date.parse(item.endAt || '') || startOf(item) + 36e5;
const isDue = (item) => item.tag === 'DEADLINE' || Boolean(item.taskId);

function allowed(item, enrolled) {
  return enrolled || isDue(item) || OPEN_TO_REGISTERED.has(item.code) || /orientation|day\s*[12]\b/i.test(String(item.title || ''));
}

/** The next session with a running countdown, the month with her dates in red, then a ticket for each. */
export default function LepScheduleScreen() {
  const insets = useSafeAreaInsets();
  const nav = useLepNav();
  const navigation = useNavigation();
  const { profile } = useAuth();
  const { batch } = useLearnerCmsBatch('lep');
  const recordings = useCmsSessionRecordings('lep', batch);
  const demo = useCourseDemo();
  const { getTaskSubmission } = usePrograms();
  const taskIsDone = useMemo(
    () => makeTaskDoneChecker({ isDone: demo.isDone, getTaskSubmission }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [demo.isDone, demo.done, getTaskSubmission]
  );
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const day1Iso = resolveLepDay1Iso(profile, batch) || '';
  const enrolled = isLepEnrolled(profile);
  const alumni = enrolled && resolveLepEnrolledCohortPhase(profile, day1Iso) === 'alumni';
  const batchName = batch?.name || learnerBatchLabel(profile, 'lep') || '';

  // Every date of the batch, past ones too. A task she has done is no longer a date to remember.
  const items = useMemo(() => {
    if (!batch?.day1Date && !batch?.orientationDate && !day1Iso) return [];
    const anchor = { ...(batch || {}), day1Date: batch?.day1Date || day1Iso, sessions: batch?.sessions || [], name: batchName || 'LEP' };
    return buildScheduleFullAgenda(anchor, new Date(), day1Iso, '2000-01-01')
      .flatMap((s) => s.items.map((item) => ({ ...item, dateIso: item.dateIso || s.iso })))
      .filter((item) => allowed(item, enrolled) && !(item.taskId && taskIsDone(PROGRAMS.LEP, item.taskId)));
  }, [batch, day1Iso, batchName, enrolled, taskIsDone]);

  const today = scheduleTodayIso();
  const coming = items.filter((item) => (isDue(item) ? item.dateIso >= today : endOf(item) > now));
  const sessions = coming.filter((item) => !isDue(item));
  const next = sessions[0];

  const months = useMemo(() => [...new Set(items.map((i) => i.dateIso.slice(0, 7)))], [items]);
  const [month, setMonth] = useState(null);
  const [day, setDay] = useState(null);
  const home = (coming[0] || items[0])?.dateIso;
  const shown = month && months.includes(month) ? month : home?.slice(0, 7);
  const ofMonth = items.filter((i) => i.dateIso.startsWith(shown || 'x'));
  const picked = day && ofMonth.some((i) => i.dateIso === day) ? day : shown === home?.slice(0, 7) ? home : ofMonth[0]?.dateIso;
  const turn = (by) => {
    setMonth(months[months.indexOf(shown) + by]);
    setDay(null);
  };
  // From the day she picked to the end of the program.
  const list = items.filter((i) => i.dateIso >= (picked || ''));

  return (
    <Page>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8) }}>
        <GuestBackBar title={alumni ? 'Batch calendar' : 'Schedule'} sub={batchName} onBack={() => navigation.goBack()} />
      </View>
      <Reanimated.ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 8) + 16 }}
      >
        {items.length ? (
          <>
            {next ? <NextUp item={next} now={now} /> : null}
            {sessions.length > 1 ? <AddAllToCalendar urls={sessions.map(sessionCalendarUrl)} style={{ marginTop: 12 }} /> : null}

            <View style={{ marginTop: 24, borderRadius: 26, overflow: 'hidden', backgroundColor: '#FFFDF7' }}>
              <Month
                iso={shown}
                events={ofMonth}
                picked={picked}
                onDay={setDay}
                onBack={months.indexOf(shown) > 0 ? () => turn(-1) : null}
                onNext={months.indexOf(shown) < months.length - 1 ? () => turn(1) : null}
              />
            </View>

            {list.map((item, i) => {
              const m = item.dateIso.slice(0, 7);
              return (
                <View key={`${item.dateIso}-${item.id || item.title}`}>
                  {i === 0 || list[i - 1].dateIso.slice(0, 7) !== m ? (
                    <ILText role="title" color={G.ink} accessibilityRole="header" style={{ marginTop: 28, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 29 }}>
                      {MONTHS[Number(m.slice(5)) - 1]}
                    </ILText>
                  ) : null}
                  <Ticket
                    item={item}
                    first={item === next}
                    over={isDue(item) ? item.dateIso < today : endOf(item) <= now}
                    recording={item.code ? recordings?.[item.code] : null}
                    onRecording={(rec) => openLink(rec.url, { navigation, title: item.title })}
                    onTask={() => nav.goCourseTask(PROGRAMS.LEP, item.taskId)}
                  />
                </View>
              );
            })}
          </>
        ) : (
          <View style={{ marginTop: 14, borderRadius: 26, backgroundColor: '#FFFDF7', padding: 22 }}>
            <ILText role="body" color={G.body} style={{ fontSize: 16, lineHeight: 24 }}>
              {BATCH_CALENDAR_PENDING}
            </ILText>
          </View>
        )}
      </Reanimated.ScrollView>
    </Page>
  );
}

function openJoin(item) {
  const url = resolveMeetingJoinUrl(item.joinLink);
  if (!url) return;
  recordSessionJoin(item.code);
  openMeetingUrl(url);
}

/** "See you in": days, hours and minutes on three leaves, like a desk calendar. */
function NextUp({ item, now }) {
  const left = Math.max(0, Math.ceil((startOf(item) - now) / 60000));
  const live = left <= 15;
  const leaves = [
    [Math.floor(left / 1440), 'day'],
    [Math.floor(left / 60) % 24, 'hour'],
    [left % 60, 'minute'],
  ];
  const join = resolveMeetingJoinUrl(item.joinLink);
  return (
    <View style={{ borderRadius: 28, backgroundColor: live ? '#14603A' : G.dark, padding: 20 }}>
      <ILText role="label" color={live ? '#FFFFFF' : G.pink} style={{ fontSize: 16, lineHeight: 21 }}>
        {live ? (left ? 'Starting now' : 'Live now') : 'We meet in'}
      </ILText>
      {live ? null : (
        <View accessible accessibilityLabel={leaves.map(([n, w]) => `${n} ${w}${n === 1 ? '' : 's'}`).join(', ')} style={{ flexDirection: 'row', marginTop: 12 }}>
          {leaves.map(([n, w], i) => (
            <Leaf key={w} n={n} word={n === 1 ? w : `${w}s`} style={{ marginLeft: i ? 10 : 0 }} />
          ))}
        </View>
      )}
      <ILText role="title" color="#FFFFFF" accessibilityRole="header" style={{ marginTop: live ? 8 : 18, fontFamily: IL_FONTS.displayBold, fontSize: 26, lineHeight: 34 }}>
        {item.title}
      </ILText>
      <ILText role="body" color="#DCE6EA" style={{ marginTop: 4, fontSize: 16, lineHeight: 23 }}>
        {longDay(item.dateIso)}, {item.time}
      </ILText>
      {join ? (
        <Pressable
          onPress={() => openJoin(item)}
          accessibilityRole="button"
          style={{ marginTop: 16, minHeight: 52, borderRadius: 26, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name="videocam" size={22} color={ZOOM_GREEN} />
          <ILText role="label" color={G.ink} style={{ marginLeft: 8, fontSize: 16, lineHeight: 21 }}>
            Join on Zoom
          </ILText>
        </Pressable>
      ) : (
        <ILText role="bodySm" color="#DCE6EA" style={{ marginTop: 12, fontSize: 14, lineHeight: 20 }}>
          The Zoom button shows here as soon as your host shares the link.
        </ILText>
      )}
    </View>
  );
}

const ZOOM_GREEN = '#1B7A4A';

function Leaf({ n, word, style }) {
  const reduced = useReducedMotion();
  const first = useRef(true);
  useEffect(() => {
    first.current = false;
  }, []);
  return (
    <View style={[{ flex: 1, borderRadius: 16, backgroundColor: '#FFFDF7', alignItems: 'center', paddingTop: 18, paddingBottom: 12 }, style]}>
      {/* The two rings of the calendar */}
      <View style={{ position: 'absolute', top: -5, left: '28%', width: 6, height: 14, borderRadius: 3, backgroundColor: G.pink }} />
      <View style={{ position: 'absolute', top: -5, right: '28%', width: 6, height: 14, borderRadius: 3, backgroundColor: G.pink }} />
      <Reanimated.View key={n} entering={reduced || first.current ? undefined : FadeIn.duration(320)}>
        <ILText role="display" color={RED} align="center" maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 36, lineHeight: 44 }}>
          {n}
        </ILText>
      </Reanimated.View>
      <ILText role="bodySm" color={G.ink} align="center" maxFontSizeMultiplier={1.1} style={{ fontSize: 14, lineHeight: 18 }}>
        {word}
      </ILText>
    </View>
  );
}

/** 8:30 PM, always in India time like every session. */
const clock = (ms) => {
  const m = Math.floor(ms / 60000 + 330) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const weekdayOf = (iso) => new Date(`${iso}T00:00:00Z`).getUTCDay();
const longDay = (iso) => `${DAYS[weekdayOf(iso)]}, ${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

/** One date as a ticket: the day on the stub, what happens on the rest. */
function Ticket({ item, first, over, recording, onRecording, onTask }) {
  const due = isDue(item);
  const stub = over ? '#B9C6C8' : due ? G.pink : first ? RED : G.dark;
  const onStub = over || due ? G.ink : '#FFFFFF';
  // The Join button comes out on the day itself; until then the calendar is what helps her.
  const join = !due && !over && item.dateIso === scheduleTodayIso() && resolveMeetingJoinUrl(item.joinLink);
  const url = !due && !over ? sessionCalendarUrl(item) : '';
  const ends = !due && item.endAt ? clock(endOf(item)) : '';
  return (
    <View style={{ marginTop: 12, flexDirection: 'row', borderRadius: 22, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
      <View style={{ width: 78, backgroundColor: stub, alignItems: 'center', justifyContent: 'center', paddingVertical: 16 }}>
        <ILText role="label" color={onStub} align="center" maxFontSizeMultiplier={1.1} style={{ fontSize: 14, lineHeight: 18 }}>
          {DAYS[weekdayOf(item.dateIso)]}
        </ILText>
        <ILText role="display" color={onStub} align="center" maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 32, lineHeight: 40 }}>
          {Number(item.dateIso.slice(8))}
        </ILText>
      </View>
      {/* The tear line */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 70, top: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: G.page }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 70, bottom: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: G.page }} />
      <View style={{ flex: 1, padding: 16, paddingLeft: 18 }}>
        <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 18, lineHeight: 25 }}>
          {item.title}
        </ILText>
        <ILText role="bodySm" color={G.body} style={{ marginTop: 3, fontSize: 14, lineHeight: 20 }}>
          {due ? `Finish by ${item.time === 'All day' ? 'the end of the day' : item.time}` : `${item.time}${ends ? ` to ${ends}` : ''}`}
          {over && !due ? '. Done' : ''}
        </ILText>
        {join || url || due || recording?.url ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 12 }}>
            {due ? <Pill label="Open task" icon="arrow-forward" onPress={onTask} /> : null}
            {join ? <Pill label="Join" icon="videocam" color={ZOOM_GREEN} onPress={() => openJoin(item)} /> : null}
            {over && recording?.url ? <Pill label="Watch recording" icon="play-arrow" onPress={() => onRecording(recording)} /> : null}
            {url ? <AddToCalendarButton url={url} variant="outline" align="left" style={{ minHeight: 44 }} /> : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function Pill({ label, icon, onPress, color = '#D3151C' }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{ minHeight: 44, borderRadius: 22, backgroundColor: color, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}
    >
      <MaterialIcons name={icon} size={18} color="#FFFFFF" />
      <ILText role="label" color="#FFFFFF" style={{ marginLeft: 6, fontSize: 14, lineHeight: 19 }}>
        {label}
      </ILText>
    </Pressable>
  );
}
