import React, { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { VIDEO_SECONDS } from '../../constants/videoDurations';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import Pressable from '../../components/il/Press';
import ILText from '../../components/il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G, af } from '../../constants/guestTheme';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { GuestBackBar } from '../guest/GuestBits';
import AskSheet from '../../components/il/AskSheet';
import { RitualsAsk } from '../../components/lep/RitualsSave';
import PracticeVideo from '../../components/program/PracticeVideo';
import PracticeAudioRecorder from '../../components/program/PracticeAudioRecorder';
import { Page, WhiteCard } from '../lep/LepBits';
import { useAuth } from '../../context/AuthContext';
import { useCourseDemo } from '../../context/CourseDemoContext';
import {
  DAILY_RESET_PRACTICE_IDS,
  PRACTICE,
  practiceDailyKey,
  practiceKey,
} from '../../constants/practice';
import { todayIsoIST } from '../../utils/lepDailyPractice';
import { useLearnerCmsBatch } from '../../hooks/useLearnerCmsBatch';
import { useLepRitualsUnlocked } from '../../hooks/useLepRitualsUnlocked';
import { isLepEnrolled } from '../../utils/lepState';
import { isLepRitualsPracticeId } from '../../utils/lepRitualsUnlock';
import { LEP_FIVE_RITUALS } from '../../constants/lepFiveRituals';
import { lepRitualMarkKey } from '../../utils/lepRitualsTracker';
import { getPracticeVideoUrl } from '../../utils/resolveVideoUrl';
import { LEP_PRINCIPLE_TITLES, lepPrincipleWatch } from '../../constants/lepPrincipleWatch';
import { cmsPracticeItem } from '../../hooks/useCmsLearnerItems';

/** A practice item CX added in the CMS, in the shape of the built-in PRACTICE entries. */
function fromCms(practiceId, programId) {
  const item = cmsPracticeItem(practiceId);
  if (!item) return null;
  return {
    programId: programId || item.program || 'lep',
    title: item.title,
    kind: 'Daily practice',
    steps: [item.how || 'Do it once today, then mark it done.'],
    videoUrl: item.videoUrl || null,
    videoLabel: item.videoUrl ? 'Watch first' : undefined,
  };
}

const TAG = { lep: 'LEP', '100bm': '100BM', mbw: 'MBW' };

export default function PracticeScreen() {
  const navigation = useNavigation();
  const { params = {} } = useRoute();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const demo = useCourseDemo();
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const { unlocked: ritualsUnlocked } = useLepRitualsUnlocked({ cmsBatch });
  const p = PRACTICE[params.practiceId] || fromCms(params.practiceId, params.programId);
  const fromCmsItem = !PRACTICE[params.practiceId] && !!p;
  const programId = p?.programId || params.programId;
  const practiceId = params.practiceId;
  const lepEnrolled = programId === 'lep' ? isLepEnrolled(profile) : true;
  const principleN = params.principleN;
  const principleWatch =
    practiceId === 'lep-principle' && principleN ? lepPrincipleWatch(principleN) : null;
  const videoUri = principleWatch?.uri
    ? principleWatch.uri
    : p?.videoUrl
      ? getPracticeVideoUrl(practiceId, lepEnrolled) || p.videoUrl
      : null;
  const videoPoster = principleWatch?.thumb || p?.thumb;
  const videoLabel =
    principleWatch && practiceId === 'lep-principle'
      ? `Watch · ${principleWatch.title}`
      : p?.videoLabel || 'Watch first';
  const pKey = practiceId ? practiceKey(practiceId) : '';
  const today = todayIsoIST();
  const dailyKey = practiceId && (DAILY_RESET_PRACTICE_IDS.has(practiceId) || fromCmsItem)
    ? practiceDailyKey(practiceId, today)
    : null;
  const done = p
    ? !!params.seededDone ||
      (dailyKey ? demo.isDoneOnDay(programId, dailyKey) : demo.isDone(programId, pKey))
    : false;
  const saved = p ? demo.getSubmission(programId, pKey) : null;
  const [ticks, setTicks] = useState({});
  const [ask, setAsk] = useState(false);
  const [note, setNote] = useState(saved?.data?.note || '');
  const [recordingUri, setRecordingUri] = useState(saved?.data?.audioUri || null);
  // Watch time for practices that ask for some (27 Principles: 10 minutes). Kept on the phone,
  // so watching in two sittings still counts.
  const minWatch = p?.minWatchSeconds || 0;
  const watchStoreKey = minWatch ? `il_watch_sec_${practiceId}` : null;
  const [watchedSec, setWatchedSec] = useState(0);
  useEffect(() => {
    if (!watchStoreKey) return;
    AsyncStorage.getItem(watchStoreKey)
      .then((v) => setWatchedSec((prev) => Math.max(prev, Number(v) || 0)))
      .catch(() => {});
  }, [watchStoreKey]);
  const lastSavedSec = useRef(0);
  const onVideoProgress = (fraction) => {
    if (!minWatch) return;
    const total = VIDEO_SECONDS[practiceId] || 0;
    if (!total || !(fraction > 0)) return;
    const sec = Math.round(fraction * total);
    setWatchedSec((prev) => (sec > prev ? sec : prev));
    if (sec - lastSavedSec.current >= 15) {
      lastSavedSec.current = sec;
      AsyncStorage.setItem(watchStoreKey, String(sec)).catch(() => {});
    }
  };

  const lepRitualsLocked =
    isLepRitualsPracticeId(practiceId) &&
    !ritualsUnlocked &&
    (params.programId === 'lep' || p?.programId === 'lep');

  if (!p || lepRitualsLocked) {
    return (
      <Page>
        <View style={{ paddingTop: Math.max(insets.top, 8) }}>
          <GuestBackBar title="Practice" onBack={() => navigation.goBack()} />
        </View>
        <ILText role="body" color={G.meta} align="center" style={{ marginTop: 40, paddingHorizontal: 24 }}>
          {isLepRitualsPracticeId(practiceId) && !ritualsUnlocked
            ? 'The 5 Daily Rituals unlock after your Day 1 and Day 2 sessions (from Monday of Week 1).'
            : 'This practice is not available.'}
        </ILText>
      </Page>
    );
  }

  const displayTitle =
    practiceId === 'lep-principle' && principleN
      ? `Revise Principle ${String(principleN).padStart(2, '0')}${LEP_PRINCIPLE_TITLES[principleN] ? ` · ${LEP_PRINCIPLE_TITLES[principleN]}` : ''}`
      : p.title;
  const dedicatedPrincipleFilm =
    principleWatch?.assetKey &&
    principleWatch.assetKey !== 'lep-principles-video' &&
    principleWatch.assetKey !== 'lep-principles-video-preview';
  const displaySteps =
    practiceId === 'lep-principle' && principleN
      ? principleWatch
        ? dedicatedPrincipleFilm
          ? [
              'Watch the LEP session above — it matches this principle.',
              'Say the principle in your own words.',
              'Name one place you will use it today.',
            ]
          : [
              `Watch the Principle ${principleN} segment above (or scrub to it in the full recording).`,
              'Say the principle in your own words.',
              'Name one place you will use it today.',
            ]
        : [
            `Open the 27 Principles in Learn and find Principle ${principleN}.`,
            'Read it once, then say it in your own words.',
            'Name one place you will use it today.',
          ]
      : p.steps;

  // The 5 Rituals: each step IS a ritual, ticked straight into the same marks as Home's tracker.
  // Only the ones she ticks count. All five save the day by themselves; with one to four she
  // is asked whether she wants to do the others now, and can save the day as it is.
  const isRituals = isLepRitualsPracticeId(practiceId) && programId === 'lep';
  const ritualKey = (i) => (LEP_FIVE_RITUALS[i] ? lepRitualMarkKey(LEP_FIVE_RITUALS[i].id, today) : null);
  const ritualOn = (i) => Boolean(ritualKey(i) && demo.isDoneOnDay('lep', ritualKey(i)));
  const stepOn = (i) => (isRituals ? ritualOn(i) : ticks[i] || done);
  const toggleRitualStep = (i) => {
    const key = ritualKey(i);
    if (!key) return;
    if (ritualOn(i)) {
      demo.clearDone('lep', key);
      const others = LEP_FIVE_RITUALS.some((_, k) => k !== i && ritualOn(k));
      if (dailyKey && !others) demo.clearDone(programId, dailyKey);
      return;
    }
    demo.markDoneOnDay('lep', key);
    demo.recordLepActiveDay(today);
    const allNow = LEP_FIVE_RITUALS.every((_, k) => k === i || ritualOn(k));
    if (allNow) {
      if (dailyKey) demo.markDoneOnDay(programId, dailyKey);
      demo.markDone(programId, pKey);
    }
  };
  const stepsDone = displaySteps.filter((_, i) => stepOn(i)).length;
  const audioUri = recordingUri || saved?.data?.audioUri || null;
  const watchedEnough = !minWatch || watchedSec >= minWatch;
  const canFinish =
    (p.noteRequired ? !!note.trim() : true) &&
    (!p.audioRecord || !!audioUri) &&
    watchedEnough &&
    (!isRituals || stepsDone > 0);
  // Steps she has not ticked: ask before it is marked as done.
  const submit = () => {
    if (!canFinish) return;
    if (stepsDone < displaySteps.length) setAsk(true);
    else finish();
  };
  const finish = () => {
    if (!canFinish) return;
    const data = {};
    if (p.audioRecord && audioUri) data.audioUri = audioUri;
    if (p.note && note.trim()) data.note = note.trim();
    if (Object.keys(data).length) {
      demo.saveSubmission(programId, pKey, data);
    }
    // Always stamp done so home practice / dues / IL Guide update immediately.
    if (dailyKey) demo.markDoneOnDay(programId, dailyKey);
    demo.markDone(programId, pKey);
    if (programId === 'lep') demo.recordLepActiveDay(today);
  };

  return (
    <Page>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8) }}>
        <GuestBackBar title="Today’s practice" sub={`${TAG[programId] || ''} · ${p.kind}`} onBack={() => navigation.goBack()} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 8) }}
        >
          <View style={{ marginTop: 6, backgroundColor: G.dark, borderRadius: 24, padding: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
                <ILText role="eyebrow" color={G.pink} style={[af, { fontSize: 10 }]}>
                  {p.kind}
                </ILText>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MaterialIcons name="schedule" size={14} color={G.pink} />
                <ILText role="label" color="#FFFFFF" style={{ marginLeft: 4, fontSize: 12 }}>
                  {p.minutes} min
                </ILText>
              </View>
            </View>
            <ILText
              role="display"
              color="#FFFFFF"
              style={{ marginTop: 14, fontFamily: IL_FONTS.display, fontSize: 26, lineHeight: 32 }}
            >
              {displayTitle}
            </ILText>
            <ILText role="body" color="rgba(255,255,255,0.75)" style={{ marginTop: 10, fontSize: 14, lineHeight: 21 }}>
              {p.why}
            </ILText>
            <View style={{ flexDirection: 'row', marginTop: 16 }}>
              {displaySteps.map((_, i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    height: 4,
                    borderRadius: 2,
                    marginRight: i < displaySteps.length - 1 ? 6 : 0,
                    backgroundColor: stepOn(i) ? G.cta : 'rgba(255,255,255,0.18)',
                  }}
                />
              ))}
            </View>
            <ILText role="bodySm" color="rgba(255,255,255,0.6)" style={{ marginTop: 8, fontSize: 12 }}>
              {stepsDone} of {displaySteps.length} steps
            </ILText>
          </View>

          {videoUri ? (
            <View style={{ marginTop: 20 }}>
              <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 22 }}>
                {videoLabel}
              </ILText>
              <PracticeVideo
                uri={videoUri}
                poster={videoPoster}
                height={210}
                trackKey={`${programId}:${practiceId}:${principleN || ''}`}
                onProgress={minWatch ? onVideoProgress : undefined}
              />
            </View>
          ) : null}

          <ILText role="title" color={G.ink} style={{ marginTop: 24, fontFamily: IL_FONTS.display, fontSize: 22 }}>
            How to do it
          </ILText>
          <WhiteCard style={{ marginTop: 12, borderRadius: 22, paddingHorizontal: 16 }}>
            {displaySteps.map((step, i) => {
              const on = stepOn(i);
              return (
                <Pressable
                  key={step}
                  onPress={() => {
                    if (isRituals) toggleRitualStep(i);
                    else if (!done) setTicks((t) => ({ ...t, [i]: !t[i] }));
                  }}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: !!on }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 14,
                    borderBottomWidth: i === p.steps.length - 1 ? 0 : 1,
                    borderBottomColor: G.line,
                  }}
                >
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: on ? G.dark : G.pink,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {on ? (
                      <MaterialIcons name="check" size={16} color="#FFFFFF" />
                    ) : (
                      <ILText role="label" color={G.cta} style={{ fontSize: 12 }}>
                        {i + 1}
                      </ILText>
                    )}
                  </View>
                  <ILText role="body" color={on ? G.meta : G.ink} style={{ flex: 1, marginLeft: 12, fontSize: 14, lineHeight: 20 }}>
                    {step}
                  </ILText>
                </Pressable>
              );
            })}
          </WhiteCard>

          {p.audioRecord ? (
            <>
              <ILText role="title" color={G.ink} style={{ marginTop: 24, fontFamily: IL_FONTS.display, fontSize: 22 }}>
                {p.audioLabel || 'Record your pitch'}
              </ILText>
              <PracticeAudioRecorder uri={audioUri} onUriChange={setRecordingUri} disabled={done} />
            </>
          ) : null}

          {p.note && !done ? (
            <>
              <ILText role="label" color={G.ink} style={{ marginTop: 22 }}>
                {p.note}
              </ILText>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={p.notePlaceholder || (p.noteRequired ? 'One sentence — make it scary' : 'Optional · one line')}
                placeholderTextColor={G.meta}
                multiline
                style={{
                  marginTop: 8,
                  minHeight: 72,
                  backgroundColor: G.white,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: G.line,
                  padding: 14,
                  fontSize: 15,
                  color: G.ink,
                  textAlignVertical: 'top',
                }}
              />
            </>
          ) : null}

          {done ? (
            <View style={{ marginTop: 22, backgroundColor: G.cta, borderRadius: 24, padding: 20, alignItems: 'center' }}>
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="check" size={28} color={G.cta} />
              </View>
              <ILText role="title" color="#FFFFFF" style={{ marginTop: 10, fontFamily: IL_FONTS.display, fontSize: 22 }}>
                Done for today
              </ILText>
              <ILText role="bodySm" color="rgba(255,255,255,0.85)" style={{ marginTop: 4, fontSize: 13 }}>
                {isRituals && stepsDone < displaySteps.length
                  ? `${stepsDone} of ${displaySteps.length} rituals. Tick another one above whenever you do it.`
                  : 'Ticked on your Today’s practice list.'}
              </ILText>
              <Pressable
                onPress={() => navigation.goBack()}
                accessibilityRole="button"
                style={{
                  marginTop: 16,
                  alignSelf: 'stretch',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 999,
                  paddingVertical: 14,
                  alignItems: 'center',
                }}
              >
                <ILText role="label" color={G.cta}>
                  ← Back to Home
                </ILText>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={submit}
              disabled={!canFinish}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canFinish }}
              style={{
                marginTop: 22,
                backgroundColor: canFinish ? G.cta : G.dash,
                borderRadius: 999,
                paddingVertical: 15,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: canFinish ? 1 : 0.7,
              }}
            >
              <MaterialIcons name="check" size={18} color="#FFFFFF" />
              <ILText role="label" color="#FFFFFF" style={{ marginLeft: 6 }}>
                Mark as done
              </ILText>
            </Pressable>
          )}
          {!done && isRituals && !stepsDone ? (
            <ILText role="bodySm" color={G.meta} align="center" style={{ marginTop: 10, fontSize: 14, lineHeight: 20 }}>
              Tick the ones you did. One or two are enough for today.
            </ILText>
          ) : null}
          {!done && minWatch && !canFinish ? (
            <ILText role="bodySm" color={G.meta} align="center" style={{ marginTop: 10, fontSize: 12 }}>
              {[
                watchedEnough ? null : `Watch at least ${Math.round(minWatch / 60)} minutes (${Math.floor(watchedSec / 60)} so far)`,
                p.noteRequired && !note.trim() ? 'write about one principle' : null,
              ]
                .filter(Boolean)
                .join(' and ')
                .replace(/^w/, 'W')}
            </ILText>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
      {isRituals ? (
        <RitualsAsk
          visible={ask}
          doneIds={LEP_FIVE_RITUALS.filter((_, i) => ritualOn(i)).map((r) => r.id)}
          onClose={() => setAsk(false)}
          onSave={finish}
        />
      ) : (
        <AskSheet
          visible={ask}
          onClose={() => setAsk(false)}
          icon="self-improvement"
          title={stepsDone ? `You ticked ${stepsDone} of ${displaySteps.length} steps` : 'Did you practise it?'}
          body={stepsDone ? 'Do the rest now, or mark today as done with what you did.' : 'No step is ticked yet. It only helps you when you do it.'}
          yes={{ label: 'I will do it now', onPress: () => setAsk(false) }}
          no={{
            label: stepsDone ? 'Mark as done with these' : 'Yes, I did it. Mark as done',
            onPress: () => {
              setAsk(false);
              finish();
            },
          }}
        />
      )}
    </Page>
  );
}
