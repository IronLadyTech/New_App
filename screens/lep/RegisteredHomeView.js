import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addToCalendar, calendarKeyFromUrl, isCalendarAdded, useCalendarAdded } from '../../utils/calendarAdd';
import { InCalendarChip } from '../../components/il/AddToCalendarButton';
import { Image, View, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { openMeetingUrl, resolveMeetingJoinUrl } from '../../utils/openMeetingUrl';
import { useIsFocused } from '@react-navigation/native';
import Pressable from '../../components/il/Press';
import Reanimated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import { af } from '../../constants/guestTheme';
import WomenStage from '../../components/lep/WomenStage';
import SpeakStack from '../../components/lep/SpeakStack';
import { videoLength } from '../../constants/videoDurations';
import { PREWORK_THUMBS } from '../../constants/preworkThumbs';
import { LearnerMasterclassCard } from '../../components/guest/MasterclassTicket';
import BrandBackdrop from '../../components/guest/BrandBackdrop';
import { useBlockEntered } from '../../components/il/RevealScroll';
import ILGuideWhisperLep from '../../components/il/ILGuideWhisperLep';
import { IL_GUIDE_SURFACES } from '../../constants/ilGuide';
import { GuideFace } from './LepBits';
import { PODCASTS } from './lepData';
import { GUEST_KINDS } from '../../constants/cms';
import { useHomeMedia } from '../../hooks/useGuestCms';
import { ROLE_OPTIONS } from '../../utils/registeredHomeData';
import { recordSessionJoin } from '../../services/activityTracking';
import { isLoudNudge } from '../../utils/lepNudgePlan';

const speakCards = (list) => list.map((ep) => ({ key: ep.assetKey, img: ep.img, title: ep.title, who: ep.who, time: videoLength(ep.assetKey) }));

const T = {
  bg: '#F4F1E8',
  surface: '#FFFFFF',
  teal: '#12343F',
  red: '#C8202A',
  redText: '#B3202A',
  redSoft: '#F8DADB',
  ink: '#1B2B30',
  muted: '#5B6669',
  line: '#EEEAE0',
  chip: '#EEEAE0',
  chipInk: '#55595A',
  todo: '#B9B6A8',
  done: '#1B7A4A',
  doneSoft: '#D8F0E3',
};

/** Morning / afternoon / evening from India time (same clock as LEP sessions). */
function dayGreeting(date = new Date()) {
  const hourPart = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  })
    .formatToParts(date)
    .find((p) => p.type === 'hour');
  const h = Number(hourPart?.value || date.getHours());
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function StatusIcon({ state }) {
  if (state === 'done') {
    return (
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          backgroundColor: T.done,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name="check" size={16} color="#FFFFFF" />
      </View>
    );
  }
  if (state === 'now') {
    return (
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          borderWidth: 2,
          borderColor: T.red,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: T.red }} />
      </View>
    );
  }
  return (
    <View
      style={{
        width: 26,
        height: 26,
        borderRadius: 13,
        borderWidth: 1.6,
        borderColor: T.todo,
      }}
    />
  );
}

function Fact({ label, value }) {
  return (
    <View style={{ flex: 1, backgroundColor: T.bg, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 }}>
      <ILText role="label" color={T.muted} style={[af, { fontSize: 11 }]}>
        {label}
      </ILText>
      <ILText role="label" color={T.ink} style={{ marginTop: 2, fontSize: 14 }}>
        {value}
      </ILText>
    </View>
  );
}

/** The line from one step to the next: it draws itself as the card scrolls up. */
function PathLine({ i, done }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const draw = useAnimatedStyle(() => ({
    transform: [{ scaleY: reduced || !entered ? 1 : interpolate(entered.value, [110 + i * 62, 190 + i * 62], [0, 1], Extrapolation.CLAMP) }],
  }));
  return (
    <Reanimated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: 12, top: '50%', height: '120%', width: 2, borderRadius: 1, backgroundColor: done ? T.done : '#E9B4B0', transformOrigin: 'center top' }, draw]}
    />
  );
}

/** "Your next steps" — the same card on the registered and the enrolled home. */
export function NextStepsCard({ countText, note, tasks, onTask, title = 'Your next steps', more = 0, onMore }) {
  return (
    <View style={{ backgroundColor: T.surface, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 18 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <ILText role="title" color={T.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 21, lineHeight: 26 }}>
          {title}
        </ILText>
        <ILText role="label" color={T.teal} style={{ fontSize: 13 }}>
          {countText}
        </ILText>
      </View>
      <ILText role="bodySm" color={T.muted} style={{ marginTop: 4, fontSize: 12.5, lineHeight: 18 }}>
        {note}
      </ILText>
      {tasks.map((task, i) => (
        <Pressable
          key={task.id}
          accessibilityRole="button"
          accessibilityLabel={`${task.title}. ${task.meta}`}
          onPress={() => onTask(task)}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingVertical: 12,
            minHeight: 44,
            marginTop: i ? 0 : 8,
          }}
        >
          {i < tasks.length - 1 ? <PathLine i={i} done={task.state === 'done'} /> : null}
          <View style={{ borderRadius: 13, backgroundColor: T.surface }}>
            <StatusIcon state={task.state} />
          </View>
          <View style={{ flex: 1 }}>
            <ILText role="label" color={task.state === 'done' ? T.muted : T.ink} style={{ fontSize: 14.5 }}>
              {task.title}
            </ILText>
            <ILText role="bodySm" color={T.muted} style={{ marginTop: 2, fontSize: 12.5 }}>
              {task.meta}
            </ILText>
          </View>
          <View
            style={{
              backgroundColor: task.chip === 'Catch up' ? T.redSoft : task.required ? '#DCE6EA' : T.chip,
              borderRadius: 999,
              paddingHorizontal: 8,
              paddingVertical: 4,
            }}
          >
            <ILText
              role="label"
              color={task.chip === 'Catch up' ? T.redText : task.required ? T.teal : T.chipInk}
              style={{ fontSize: 11 }}
            >
              {task.chip || (task.required ? 'Required' : 'Optional')}
            </ILText>
          </View>
        </Pressable>
      ))}
      {more > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${more} more steps. Open My Program`}
          onPress={onMore}
          style={{ minHeight: 44, marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
        >
          <ILText role="label" color={T.redText} style={{ fontSize: 14, lineHeight: 19 }}>
            {`See ${more} more in My Program`}
          </ILText>
          <MaterialIcons name="chevron-right" size={20} color={T.redText} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Part-paid learner, orientation close: one clear ask above everything else on Home. */
export function EnrolmentNudgeBanner({ nudge, onEnrol }) {
  if (!nudge) return null;
  const hot = nudge.level !== 'firm';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${nudge.title}. ${nudge.body}`}
      onPress={onEnrol}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: hot ? T.red : T.redSoft,
        borderRadius: 18,
        paddingHorizontal: 16,
        paddingVertical: 14,
      }}
    >
      <MaterialIcons name="event-available" size={22} color={hot ? '#FFFFFF' : T.redText} />
      <View style={{ flex: 1 }}>
        <ILText role="label" color={hot ? '#FFFFFF' : T.redText} style={{ fontSize: 15 }}>
          {nudge.title}
        </ILText>
        <ILText
          role="bodySm"
          color={hot ? 'rgba(255,255,255,0.88)' : T.ink}
          style={{ marginTop: 2, fontSize: 12.5, lineHeight: 17 }}
        >
          {nudge.body}
        </ILText>
      </View>
      <ILText role="label" color={hot ? '#FFFFFF' : T.redText} style={{ fontSize: 13 }}>
        Enrol →
      </ILText>
    </Pressable>
  );
}

/** Enrolled: where she is in the batch — last step done, this one, the next. */
export function JourneyRail({ rail, onOpen }) {
  if (!rail?.steps?.length) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`You are in ${rail.current?.title || 'your program'}. See its tasks in My Program.`}
      onPress={onOpen}
      style={{ marginTop: 18 }}
    >
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {rail.steps.map((s) => (
          <View
            key={`bar-${s.id}`}
            style={{
              flex: 1,
              height: 5,
              borderRadius: 3,
              backgroundColor:
                s.state === 'current' ? '#E8585E' : s.state === 'done' ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.22)',
            }}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
        {rail.steps.map((s) => (
          <ILText
            key={`lbl-${s.id}`}
            role="label"
            color={s.state === 'current' ? '#FFFFFF' : s.state === 'done' ? '#DCE6EA' : '#9FB3B9'}
            style={{ flex: 1, fontSize: 11, fontWeight: s.state === 'current' ? '800' : '600' }}
          >
            {s.state === 'done' ? `✓ ${s.label}` : s.label}
          </ILText>
        ))}
      </View>
      {/* What the highlighted step is, and that tapping opens it: "Pre-work" alone did not say
          which tasks it means. */}
      {rail.current?.title ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, minHeight: 24 }}>
          <ILText role="bodySm" color="#DCE6EA" numberOfLines={1} style={{ flexShrink: 1, fontSize: 12 }}>
            {`Now: ${rail.current.title}`}
          </ILText>
          <ILText role="label" color="#FFFFFF" style={{ marginLeft: 8, fontSize: 12 }}>
            See tasks ›
          </ILText>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Registered: see the whole LEP journey (what unlocks on enrolment) before enrolling. */
function JourneyPreviewCard({ onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="See the full LEP journey"
      style={({ pressed }) => ({
        backgroundColor: T.surface,
        borderRadius: 22,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: T.teal,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name="map" size={20} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
        <ILText role="label" color={T.ink} style={{ fontSize: 14 }}>
          See the full LEP journey
        </ILText>
        <ILText role="bodySm" color={T.muted} style={{ marginTop: 2, fontSize: 12.5 }}>
          Day 1 and Day 2, then 4 weeks to your certificate. Locked parts open on enrolment.
        </ILText>
      </View>
      <MaterialIcons name="chevron-right" size={22} color={T.muted} />
    </Pressable>
  );
}

export default function RegisteredHomeView({
  model,
  guideContext,
  onCta,
  onPhaseCta,
  onTask,
  onVideo,
  onStory,
  onRsvp,
  role,
  roleOn,
  onRole,
  onDismissRole,
  bhag,
  onBhag,
  topPad,
  upcomingSession,
  onOpenSchedule,
  nudge,
  onEnrol,
  onJourney,
  onWoman,
  onAllEpisodes,
  onMe,
}) {
  const { items: episodes } = useHomeMedia(GUEST_KINDS.PODCAST, PODCASTS);
  const speaks = useMemo(() => speakCards(episodes), [episodes]);
  return (
    <View style={{ gap: 16 }}>
      <View
        accessibilityRole="summary"
        style={{
          backgroundColor: T.teal,
          marginHorizontal: -20,
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 24,
          paddingTop: topPad + 10,
          paddingBottom: 20,
        }}
      >
        <PhaseSlider
          firstName={model.firstName}
          phases={model.phases || []}
          lockerStep={model.lockerStep ?? 0}
          onPhaseCta={onPhaseCta || onCta}
          onWoman={onWoman}
          onMe={onMe}
        />
      </View>

      {isLoudNudge(nudge) ? <EnrolmentNudgeBanner nudge={nudge} onEnrol={onEnrol} /> : null}

      <ILGuideWhisperLep
        surface={IL_GUIDE_SURFACES.HOME}
        guideContext={guideContext}
        fallbackQuote={model.guide}
        subtitle="Your next step"
        style={{ borderRadius: 18 }}
      />

      <LearnerMasterclassCard />

      <NextStepsCard
        countText={`${model.doneCount} of ${model.taskCount} done`}
        note={model.note}
        // Enrolment's line follows the batch calendar: "3 days to orientation", "Orientation tomorrow"…
        tasks={
          nudge
            ? model.tasks.map((t) => (t.id === 'enroll' && t.state !== 'done' ? { ...t, meta: nudge.short } : t))
            : model.tasks
        }
        onTask={onTask}
      />

      {onJourney ? <JourneyPreviewCard onPress={onJourney} /> : null}

      {roleOn ? (
        <View
          style={{
            backgroundColor: T.surface,
            borderRadius: 22,
            padding: 16,
            borderLeftWidth: 3,
            borderLeftColor: T.red,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <GuideFace size={44} />
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <ILText role="label" color={T.ink} style={{ fontSize: 13 }}>
                IL Guide · help us personalise your journey
              </ILText>
              <ILText role="bodySm" color={T.muted} style={{ marginTop: 2, fontSize: 12.5 }}>
                Same field of work as on your profile
              </ILText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss"
              onPress={onDismissRole}
              hitSlop={8}
            >
              <MaterialIcons name="close" size={18} color={T.muted} />
            </Pressable>
          </View>
          <ILText role="label" color={T.ink} style={{ marginTop: 14, fontSize: 15 }}>
            Which best describes your field of work?
          </ILText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {ROLE_OPTIONS.map((option) => {
              const selected = String(role || '').toLowerCase() === option.toLowerCase();
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={option}
                  onPress={() => onRole(option)}
                  style={{
                    minHeight: 40,
                    paddingHorizontal: 14,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: selected ? T.teal : '#D9D4C5',
                    backgroundColor: selected ? T.teal : T.bg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ILText role="label" color={selected ? '#FFFFFF' : T.ink} style={{ fontSize: 13.5 }}>
                    {option}
                  </ILText>
                </Pressable>
              );
            })}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Not now" onPress={onDismissRole}>
            <ILText role="label" color={T.muted} style={{ fontSize: 13, paddingTop: 12 }}>
              Not now
            </ILText>
          </Pressable>
        </View>
      ) : null}

      {model.showBring ? (
        <View style={{ backgroundColor: T.surface, borderRadius: 22, padding: 18 }}>
          <ILText role="title" color={T.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 21, lineHeight: 26 }}>
            Bring to Day 1
          </ILText>
          {['Laptop with camera on', 'A notebook', 'Your B-HAG'].map((line) => (
            <ILText key={line} role="body" color={T.ink} style={{ marginTop: 8, fontSize: 14, lineHeight: 20 }}>
              {`•  ${line}`}
            </ILText>
          ))}
        </View>
      ) : null}

      <View style={{ backgroundColor: T.surface, borderRadius: 22, padding: 16 }}>
        <ILText role="label" color={T.redText} style={[af, { fontSize: 11, letterSpacing: 1.2 }]}>
          START HERE
        </ILText>
        <ILText
          role="title"
          color={T.ink}
          style={{ marginTop: 6, fontFamily: IL_FONTS.display, fontSize: 21, lineHeight: 26 }}
        >
          What is Leadership Essentials?
        </ILText>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Fact label="DURATION" value="1 month" />
          <Fact label="FORMAT" value="2-day intensive + weekly" />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <Fact label="CURRICULUM" value="27 Principles" />
          <Fact label="ON COMPLETION" value="Certification" />
        </View>
        <ILText role="body" color={T.ink} style={{ marginTop: 12, fontSize: 14, lineHeight: 21 }}>
          The 27 Principles are the leadership ideas the whole program is built on, like your B-HAG, shameless pitching and differentiated branding. Here is how your month goes.
        </ILText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Play What is LEP, 75 seconds"
          onPress={onVideo}
          style={{ marginTop: 14, borderRadius: 18, overflow: 'hidden', backgroundColor: '#C8161D' }}
        >
          <View style={{ width: '100%', aspectRatio: 16 / 9 }}>
            <Image source={PREWORK_THUMBS['lep:what-is']} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} resizeMode="cover" />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingLeft: 16, paddingRight: 8, backgroundColor: T.teal }}>
            <ILText role="label" color="#FFFFFF" style={{ flex: 1, fontSize: 16, lineHeight: 21 }}>
              Watch, 75 seconds
            </ILText>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: T.red, alignItems: 'center', justifyContent: 'center' }}>
              <MaterialIcons name="play-arrow" size={24} color="#FFFFFF" />
            </View>
          </View>
        </Pressable>
      </View>

      <SpeakStack
        title="Iron Lady Speaks"
        items={speaks}
        onOpen={(ep) => onStory?.({ assetKey: ep.key, title: ep.title, meta: ep.who })}
        onAll={onAllEpisodes}
      />

      {upcomingSession ? <JoinChecklist /> : null}

      {upcomingSession ? (
        <RegisteredNextSessionCard
          upcoming={upcomingSession}
          onAddCalendar={() => {
            if (upcomingSession.calendarUrl) openDay1Calendar(upcomingSession.calendarUrl);
            else onOpenSchedule?.();
          }}
          onOpenSchedule={onOpenSchedule}
        />
      ) : null}

      <BhagHomeCard bhag={bhag} onBhag={onBhag} />
    </View>
  );
}

/** Her B-HAG — last card on Home, registered and enrolled alike. */
export function BhagHomeCard({ bhag, onBhag, style }) {
  return (
    <View style={[{ borderRadius: 24, padding: 22 }, style]}>
      <BrandBackdrop look="pink" radius={24} />
      <ILText role="label" color={T.ink} style={{ fontSize: 14, lineHeight: 19 }}>
        Your B-HAG (Big Hairy Audacious Goal)
      </ILText>
      <ILText
        role="title"
        color={T.ink}
        style={{ marginTop: 10, fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 36 }}
      >
        {bhag || 'Name the goal big enough to scare you'}
      </ILText>
      <ILText role="bodySm" color={T.ink} style={{ marginTop: 8, fontSize: 13, lineHeight: 18 }}>
        {bhag
          ? 'Calibrated during your initial leadership assessment'
          : 'Write it in one sentence. We build on it together on Day 2.'}
      </ILText>
      {/* On the left: the guide's round button floats over the right edge of Home. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={bhag ? 'Refine your B-HAG' : 'Write your B-HAG'}
        onPress={onBhag}
        style={{ alignSelf: 'flex-start', minHeight: 46, marginTop: 16, paddingLeft: 20, paddingRight: 14, borderRadius: 23, backgroundColor: '#D3151C', flexDirection: 'row', alignItems: 'center' }}
      >
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 15, lineHeight: 20 }}>
          {bhag ? 'Refine it' : 'Write it'}
        </ILText>
        <MaterialIcons name="chevron-right" size={22} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

function RegisteredNextSessionCard({ upcoming, onAddCalendar, onOpenSchedule }) {
  const joinTarget = resolveMeetingJoinUrl(upcoming.joinLink);
  const canJoin = Boolean(joinTarget);
  // Once this session is in her calendar: a green tick, and the button moves to the next one.
  const added = useCalendarAdded(upcoming.calendarUrl) && Boolean(upcoming.calendarUrl);
  const next = (upcoming.later || []).find((s) => !isCalendarAdded(calendarKeyFromUrl(s.calendarUrl)));
  return (
    <View style={{ backgroundColor: T.surface, borderRadius: 22, padding: 18 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <ILText role="label" color={T.muted} style={[af, { fontSize: 11, letterSpacing: 1.1 }]}>
          {upcoming.kicker}
        </ILText>
        <MaterialIcons name="event" size={20} color={T.teal} />
      </View>
      <ILText
        role="title"
        color={T.ink}
        style={{ marginTop: 8, fontFamily: IL_FONTS.display, fontSize: 22, lineHeight: 28 }}
      >
        {upcoming.title}
      </ILText>
      <ILText role="body" color={T.muted} style={{ marginTop: 8, fontSize: 14, lineHeight: 20 }}>
        {upcoming.when}
      </ILText>
      {upcoming.hours ? (
        <ILText role="bodySm" color={T.muted} style={{ marginTop: 4, fontSize: 13 }}>
          {upcoming.hours}
        </ILText>
      ) : null}
      {added ? (
        <>
          <InCalendarChip url={upcoming.calendarUrl} align="left" style={{ marginTop: 14 }} />
          {next ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Add ${next.title} to calendar`}
                onPress={() => addToCalendar(next.calendarUrl)}
                style={{
                  marginTop: 12,
                  minHeight: 48,
                  borderRadius: 999,
                  backgroundColor: T.red,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 12,
                }}
              >
                <ILText role="label" color="#FFFFFF" style={{ fontSize: 15 }} numberOfLines={1}>
                  {`Add next: ${next.title}`}
                </ILText>
              </Pressable>
              <ILText role="bodySm" color={T.muted} style={{ marginTop: 6, fontSize: 12, textAlign: 'center' }}>
                {next.when}
              </ILText>
            </>
          ) : null}
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add to calendar"
          onPress={onAddCalendar}
          style={{
            marginTop: 16,
            minHeight: 48,
            borderRadius: 999,
            backgroundColor: T.red,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 16 }}>
            Add to calendar →
          </ILText>
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={canJoin ? 'Join Zoom session' : 'View schedule'}
        onPress={() => {
          if (canJoin) {
            recordSessionJoin(upcoming.code);
            openMeetingUrl(joinTarget);
          } else onOpenSchedule?.();
        }}
        style={{
          marginTop: 10,
          minHeight: 48,
          borderRadius: 999,
          backgroundColor: canJoin ? '#1B7A4A' : T.teal,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {canJoin ? <MaterialIcons name="videocam" size={21} color="#FFFFFF" style={{ marginRight: 8 }} /> : null}
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 15 }}>
            {canJoin ? 'Join Zoom session' : 'View full schedule'}
          </ILText>
        </View>
        {!canJoin ? (
          <ILText role="bodySm" color="rgba(255,255,255,0.65)" style={{ marginTop: 2, fontSize: 11 }}>
            Your host adds the Zoom link in the batch calendar
          </ILText>
        ) : null}
      </Pressable>
    </View>
  );
}

/**
 * Orientation and the intensive are live online sessions: four things to have ready.
 * Its own card right above the session card (as on the enrolled Home), not inside the phase card.
 */
const JOIN_CHECKS_KEY = 'il_before_join_checks_v1';

const JOIN_CHECKS = [
  { id: 'camera', icon: 'videocam', text: 'Camera on' },
  { id: 'network', icon: 'wifi', text: 'Good network' },
  { id: 'early', icon: 'schedule', text: 'Join 5 min early' },
  { id: 'notebook', icon: 'edit-note', text: 'Notebook ready' },
];

function JoinChecklist() {
  const [checked, setChecked] = useState(() => Object.fromEntries(JOIN_CHECKS.map((c) => [c.id, false])));

  useEffect(() => {
    AsyncStorage.getItem(JOIN_CHECKS_KEY)
    .then((raw) => {
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        setChecked((prev) => ({ ...prev, ...saved }));
      }
    })
      .catch(() => {});
  }, []);

  const toggle = useCallback((id) => {
    setChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      AsyncStorage.setItem(JOIN_CHECKS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return (
    <View style={{ backgroundColor: T.surface, borderRadius: 22, padding: 18 }}>
      <ILText role="title" color={T.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 22, lineHeight: 28 }}>
        Before you join
      </ILText>
      <ILText role="bodySm" color={T.muted} style={{ marginTop: 4, fontSize: 13, lineHeight: 18 }}>
        Sessions are live on Zoom. Tap each item when you are ready.
      </ILText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, marginHorizontal: -4 }}>
        {JOIN_CHECKS.map((c) => {
          const on = !!checked[c.id];
          return (
            <View key={c.id} style={{ width: '50%', padding: 4 }}>
              <Pressable
                onPress={() => toggle(c.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={c.text}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: on ? T.doneSoft : T.redSoft,
                  borderRadius: 14,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  borderWidth: on ? 1 : 0,
                  borderColor: on ? T.done : 'transparent',
                }}
              >
                <MaterialIcons name={on ? 'check-circle' : c.icon} size={18} color={on ? T.done : T.redText} />
                <ILText
                  role="label"
                  color={on ? T.done : T.ink}
                  style={{ marginLeft: 8, fontSize: 13.5, flex: 1 }}
                >
                  {c.text}
                </ILText>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function DateTile({ label, value }) {
  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 }}>
      <ILText role="label" color="#C9D6DA" style={[af, { fontSize: 11 }]}>
        {label}
      </ILText>
      <ILText role="label" color="#FFFFFF" style={{ marginTop: 2, fontSize: 14 }}>
        {value}
      </ILText>
    </View>
  );
}

/**
 * Bars / caption / CTA still slide Registered → Pre-work → Day 1.
 * The chip above “Good morning” stays fixed on Registered.
 */
/** Phase card: how fast a tapped phase slides in, and how long it stays before returning. */
const PHASE_SLIDE_MS = 220;
const PHASE_HOLD_MS = 90 * 1000;
/** The card moves on to the next phase by itself this often (paused while a tapped one is held). */
const PHASE_AUTO_MS = 6000;

function PhaseSlider({ firstName, phases, lockerStep, onPhaseCta, onWoman, onMe }) {
  const { width: screen } = useWindowDimensions();
  const stageW = Math.round(Math.min(screen * 0.42, 190));
  const count = Math.max(phases.length, 1);
  const [index, setIndex] = useState(lockerStep);
  const [trackW, setTrackW] = useState(0);
  // UI thread (Reanimated): red bar, cross-fade, and spring rotation stay smooth while JS is busy.
  const slide = useSharedValue(lockerStep);
  const segW = useSharedValue(0);
  const indexRef = useRef(lockerStep);
  const gap = 6;
  const seg = trackW > 0 ? (trackW - gap * (count - 1)) / count : 0;

  useEffect(() => {
    segW.value = seg;
  }, [seg, segW]);

  // A phase she taps stays on screen long enough to read and act on, then the card returns to
  // her current phase. Each tap restarts the wait.
  const holdTimer = useRef(null);
  const clearHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };
  useEffect(() => clearHold, []);

  useEffect(() => {
    clearHold();
    indexRef.current = lockerStep;
    setIndex(lockerStep);
    slide.value = lockerStep;
  }, [lockerStep, slide]);

  // Moves to `next`. A phase she taps (held) stays for PHASE_HOLD_MS, then her own phase returns.
  const goTo = (next) => {
    if (next === indexRef.current) return;
    indexRef.current = next;
    setIndex(next); // labels + which button takes taps; the visible cross-fade does not wait for it
    // Quick and settled (the old spring took ~0.8 s to come to rest and felt slow).
    slide.value = withTiming(next, { duration: PHASE_SLIDE_MS, easing: Easing.out(Easing.cubic) });
  };
  const show = (next) => {
    clearHold();
    if (next !== lockerStep) holdTimer.current = setTimeout(() => show(lockerStep), PHASE_HOLD_MS);
    goTo(next);
  };

  // Slides on by itself again. The card now keeps the height of its tallest slide (CrossFadeStack
  // `steady`), so moving on no longer pushes the page below up and down — the reason it was
  // stopped. Paused while she holds a tapped phase, and while Home is not on screen.
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused || count < 2) return undefined;
    const timer = setInterval(() => {
      if (holdTimer.current) return;
      goTo((indexRef.current + 1) % count);
    }, PHASE_AUTO_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, count]);
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slide.value * (segW.value + gap) }],
  }));

  const phase = phases[index] || phases[0];
  if (!phase) return null;

  const registeredDone = Boolean(phases[0]?.done || lockerStep > 0);
  const datedPhase = phases.find((p) => p?.dated && p.orientation) || null;

  return (
    <View style={{ paddingHorizontal: 20, gap: 8 }}>
      <View style={{ minHeight: 216, justifyContent: 'center' }}>
      <View style={{ marginRight: stageW, gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View
          style={{
            backgroundColor: 'rgba(255,255,255,0.12)',
            borderRadius: 999,
            paddingHorizontal: 10,
            paddingVertical: 6,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          {registeredDone ? (
            <MaterialIcons name="check-circle" size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
          ) : null}
          <ILText role="label" color="#FFFFFF" style={[af, { fontSize: 11, letterSpacing: 0.4 }]}>
            LEP registered
          </ILText>
        </View>
      </View>

      <ILText
        role="display"
        color="#FFFFFF"
        style={{ fontFamily: IL_FONTS.display, marginTop: 2, fontSize: screen < 380 ? 24 : 27, lineHeight: screen < 380 ? 31 : 35 }}
      >
        {`${dayGreeting()}, ${firstName}.`}
      </ILText>

      <CrossFadeStack
        count={count}
        slide={slide}
        index={index}
        minHeight={40}
        layoutKey={lockerStep}
        steady
        render={(i) => (
          <ILText role="body" color="#DCE6EA" style={{ fontSize: 14, lineHeight: 20 }}>
            {phases[i]?.body}
          </ILText>
        )}
      />
      </View>
      <WomenStage width={stageW} height={216} me={firstName} onOpen={onWoman} onMe={onMe} style={{ position: 'absolute', right: -8, bottom: 0 }} />
      </View>

      <View style={{ marginTop: 6 }}>
        <View
          onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
          style={{ height: 5, justifyContent: 'center' }}
        >
          <View style={{ flexDirection: 'row', gap, height: 5 }}>
            {phases.map((p) => (
              <View
                key={`rail-${p.key}`}
                style={{
                  flex: 1,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: p.done ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.22)',
                }}
              />
            ))}
          </View>
          {seg > 0 ? (
            <Reanimated.View
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: seg,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: '#E8585E',
                },
                thumbStyle,
              ]}
            />
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', gap, marginTop: 8 }}>
          {phases.map((p, i) => (
            <Pressable
              key={p.key}
              onPress={() => show(i)}
              pressFeedback={false}
              hitSlop={{ top: 10, bottom: 10 }}
              accessibilityRole="tab"
              accessibilityState={{ selected: i === index }}
              accessibilityLabel={`${p.label} phase`}
              style={{ flex: 1 }}
            >
              <ILText
                role="label"
                color={i === index ? '#FFFFFF' : p.done ? '#DCE6EA' : '#9FB3B9'}
                style={{ fontSize: 11, fontWeight: i === index ? '800' : '600' }}
              >
                {p.label}
              </ILText>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Her dates stay put on every slide. Inside the sliding stack only one slide carried
          them, and the stack is as tall as its tallest slide, so the others showed an empty
          band under the button. */}
      {datedPhase ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <DateTile label="ORIENTATION" value={datedPhase.orientation} />
          <DateTile label="SAT – SUN" value={datedPhase.day1When || ''} />
        </View>
      ) : null}

      <CrossFadeStack
        count={count}
        slide={slide}
        index={index}
        minHeight={50}
        layoutKey={lockerStep}
        steady
        render={(i) => {
          const p = phases[i];
          if (!p) return null;
          const press = p.unlocked && !p.ctaBlocked;
          return (
            <View style={{ gap: 8 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={p.cta}
                disabled={!press}
                onPress={() => press && onPhaseCta?.(p)}
                style={{
                  minHeight: 50,
                  borderRadius: 999,
                  backgroundColor: press ? T.red : 'rgba(255,255,255,0.16)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 16,
                  opacity: press ? 1 : 0.7,
                }}
              >
                <ILText role="label" color="#FFFFFF" style={{ fontSize: 16 }}>
                  {press ? `${p.cta} →` : p.ctaBlocked ? `${p.cta} · Locked` : p.cta}
                </ILText>
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}

/**
 * Every phase's content stacked in one spot, each faded by how close the slide is to it
 * (UI thread). The rotation never waits on JS to swap text in, so there is no blank frame.
 * Height = the tallest layer; only the phase in front takes taps.
 */
function CrossFadeStack({ count, slide, index, minHeight, layoutKey, render, steady = false }) {
  // Heights come from a copy that is not inside the clipped box. Measuring the visible
  // layer reported the clipped height, so a taller slide (date tiles + button) was cut in half.
  const heights = useSharedValue([]);
  const onLayerHeight = (i, h) => {
    const next = heights.value.slice();
    if (next[i] === h) return;
    next[i] = h;
    heights.value = next;
  };
  const boxStyle = useAnimatedStyle(() => {
    const hs = heights.value;
    // steady: as tall as the tallest slide, so the page below never moves while it slides.
    if (steady) {
      let tallest = minHeight;
      for (let k = 0; k < count; k += 1) if ((hs[k] || 0) > tallest) tallest = hs[k];
      return { height: tallest + 8 };
    }
    const s = Math.max(0, Math.min(count - 1, slide.value));
    const lo = Math.floor(s);
    const hi = Math.min(count - 1, lo + 1);
    const t = s - lo;
    const hLo = hs[lo] || minHeight;
    const hHi = hs[hi] || hLo;
    return { height: hLo + (hHi - hLo) * t + 8 };
  });
  return (
    <View>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', left: 0, right: 0, top: 0, opacity: 0, zIndex: -1 }}
      >
        {Array.from({ length: count }, (_, i) => (
          <View
            key={`measure-${layoutKey}-${i}`}
            collapsable={false}
            onLayout={(e) => onLayerHeight(i, Math.ceil(e.nativeEvent.layout.height))}
          >
            {render(i)}
          </View>
        ))}
      </View>
      <Reanimated.View style={[{ overflow: 'hidden' }, boxStyle]}>
        {Array.from({ length: count }, (_, i) => (
          <FadeLayer key={i} i={i} slide={slide} active={i === index}>
            {render(i)}
          </FadeLayer>
        ))}
      </Reanimated.View>
    </View>
  );
}

function FadeLayer({ i, slide, active, children }) {
  const style = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, 1 - Math.abs(slide.value - i) * 1.6)),
  }));
  return (
    <Reanimated.View
      pointerEvents={active ? 'auto' : 'none'}
      style={[{ position: 'absolute', left: 0, right: 0, top: 0 }, style]}
    >
      <View collapsable={false}>{children}</View>
    </Reanimated.View>
  );
}

export function openDay1Calendar(url) {
  addToCalendar(url);
}
