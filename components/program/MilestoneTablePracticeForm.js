import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, ScrollView, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../il/ILText';
import Pressable from '../il/Press';
import { G, af } from '../../constants/guestTheme';
import { MILESTONE_TABLE_BRIDGE_COPY } from '../../constants/bmPracticeBridgeCopy';
import {
  DELTA_PRACTICE_FIELDS,
  DELTA_PRACTICE_PLACEHOLDERS,
  DELTA_STITCH_BORDER,
  DELTA_TIMELINES,
  MILESTONE_TABLE_GUIDANCE,
  createDeltaRows,
  deltaTimelineHeading,
  isDeltaRowComplete,
} from '../../constants/deltaTableTemplate';
import { OutlineCta, RedCta } from '../../screens/lep/LepBits';
import CoreStorySessionBridge from './CoreStorySessionBridge';
import {
  clearMilestoneSkipped,
  clearMilestoneStarted,
  readMilestoneSkipped,
  writeMilestoneDraft,
  writeMilestoneSkipped,
  writeMilestoneStarted,
} from '../../utils/milestoneSessionStorage';

const IL_BRAND_ACCENT = '#F7F6E4';
const SURFACE_DIM = '#FAF9F2';
const CONTENT_PAD = 16;
const SESSION_REC_TITLE = MILESTONE_TABLE_BRIDGE_COPY.sessionRecordingTitle;

function PracticeStickyHeader({ topInset, onBack, onSkip, footer, kicker, title }) {
  return (
    <View style={{ backgroundColor: G.dark, paddingTop: topInset + 8, paddingHorizontal: CONTENT_PAD, paddingBottom: 14, marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, gap: 10 }}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Back"
              style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.15)' }}
            >
              <MaterialIcons name="arrow-back" size={20} color="#FFFFFF" />
            </Pressable>
          ) : null}
          <View style={{ flex: 1, minWidth: 0 }}>
            <ILText role="eyebrow" color={IL_BRAND_ACCENT} style={{ fontSize: 11 }}>
              {kicker}
            </ILText>
            <ILText role="displaySm" color="#FFFFFF" style={{ fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26 }}>
              {title}
            </ILText>
          </View>
        </View>
        {onSkip ? (
          <Pressable onPress={onSkip} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.15)' }}>
            <ILText role="label" color="#FFFFFF" style={{ fontSize: 12 }}>
              Skip
            </ILText>
          </Pressable>
        ) : null}
      </View>
      {footer}
    </View>
  );
}

function SessionRecordingCard({ videoPoster, hint, onWatch, onSkipVideo }) {
  return (
    <View style={{ backgroundColor: G.dark, borderRadius: 12, padding: CONTENT_PAD, marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 }}>
          <View style={{ width: 48, height: 48, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(0,0,0,0.35)' }}>
            {videoPoster ? <Image source={videoPoster} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : null}
            <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: videoPoster ? 'rgba(17,55,68,0.4)' : 'transparent' }}>
              <MaterialIcons name="play-circle-filled" size={28} color="#FFFFFF" />
            </View>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <ILText role="label" color={IL_BRAND_ACCENT} style={{ fontSize: 11 }}>
              Session Recording · Optional
            </ILText>
            <ILText role="label" color="#FFFFFF" style={{ fontFamily: IL_FONTS.semibold, fontSize: 14, marginTop: 2 }}>
              {SESSION_REC_TITLE}
            </ILText>
          </View>
        </View>
        <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.15)' }}>
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 10 }}>
            Optional
          </ILText>
        </View>
      </View>
      <ILText role="bodySm" color={IL_BRAND_ACCENT} style={{ fontSize: 12, lineHeight: 17, marginTop: 8 }}>
        {hint}
      </ILText>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        <RedCta label="Watch Session" icon="play-arrow" onPress={onWatch} style={{ flex: 1, paddingVertical: 10 }} />
        <Pressable
          onPress={onSkipVideo}
          style={{ flex: 1, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, backgroundColor: 'rgba(255,255,255,0.15)' }}
        >
          <MaterialIcons name="skip-next" size={16} color="#FFFFFF" />
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 12 }}>
            Skip Video
          </ILText>
        </Pressable>
      </View>
    </View>
  );
}

function MilestoneFieldInput({ spec, placeholder, value, onChange, onFocus, dividerBefore }) {
  return (
    <View
      style={{
        marginTop: dividerBefore ? 12 : 4,
        paddingTop: dividerBefore ? 12 : 0,
        borderTopWidth: dividerBefore ? 1 : 0,
        borderTopColor: DELTA_STITCH_BORDER,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
        <ILText role="label" color={G.dark} style={{ fontSize: 12, fontFamily: IL_FONTS.semibold, flex: 1 }}>
          {spec.label}
        </ILText>
        <ILText role="label" color={G.meta} style={{ fontSize: 12, fontFamily: IL_FONTS.semibold }}>
          {spec.hint}
        </ILText>
      </View>
      <TextInput
        value={value || ''}
        onChangeText={onChange}
        onFocus={onFocus}
        placeholder={placeholder}
        placeholderTextColor="#64748B"
        multiline
        textAlignVertical="top"
        style={{
          minHeight: 80,
          fontFamily: IL_FONTS.regular,
          fontSize: 14,
          lineHeight: 20,
          color: G.ink,
          borderWidth: 1,
          borderColor: DELTA_STITCH_BORDER,
          borderRadius: 8,
          paddingHorizontal: 12,
          paddingVertical: 10,
          backgroundColor: '#FAF9F2',
        }}
      />
    </View>
  );
}

export default function MilestoneTablePracticeForm({
  taskId,
  form,
  setForm,
  videoUri,
  videoPoster,
  watchMax = 0,
  watchUntracked = false,
  onWatchStart,
  onWatchProgress,
  onMarkWatched,
  onSubmit,
  onInputFocus,
  syncing = false,
  onBack,
}) {
  const insets = useSafeAreaInsets();
  const [bridgeOpen, setBridgeOpen] = useState(false);
  const [videoSkipped, setVideoSkipped] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const hasVideo = Boolean(String(videoUri || '').trim());
  const videoWatched = watchMax >= 0.9 || watchUntracked;
  const rows = useMemo(() => (form?.rows?.length ? form.rows : createDeltaRows()), [form?.rows]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const skipped = await readMilestoneSkipped(taskId);
      if (!alive) return;
      if (!hasVideo) await writeMilestoneStarted(taskId);
      setVideoSkipped(skipped);
    })();
    return () => {
      alive = false;
    };
  }, [taskId, hasVideo]);

  const enterPractice = useCallback(
    async ({ skipped, markWatched } = {}) => {
      if (markWatched && onMarkWatched) onMarkWatched();
      if (skipped) {
        await writeMilestoneSkipped(taskId);
        setVideoSkipped(true);
      }
      await writeMilestoneStarted(taskId);
      setBridgeOpen(false);
    },
    [onMarkWatched, taskId]
  );

  const setCell = (rowIdx, key, value) => {
    setForm((prev) => {
      const base = prev?.rows?.length ? prev.rows : createDeltaRows();
      return { rows: base.map((row, i) => (i === rowIdx ? { ...row, [key]: value } : row)) };
    });
  };

  const rowDone = useMemo(
    () => rows.map((row) => isDeltaRowComplete(row)),
    [rows]
  );

  const saveDraft = useCallback(async () => {
    const at = await writeMilestoneDraft(taskId, { rows });
    if (at) setDraftSavedAt(at);
  }, [rows, taskId]);

  const showWatchedBar = videoWatched && !videoSkipped;
  const showSkippedBar = videoSkipped && !videoWatched;
  const showSessionCard = !videoSkipped && !videoWatched;

  const progressFooter = (
    <View style={{ flexDirection: 'row', gap: 4, marginTop: 10 }}>
      {DELTA_TIMELINES.map((_, i) => (
        <View
          key={DELTA_TIMELINES[i]}
          style={{
            flex: 1,
            height: 6,
            borderRadius: 999,
            backgroundColor: i <= activeIndex ? G.cta : 'rgba(255,255,255,0.25)',
          }}
        />
      ))}
    </View>
  );

  if (bridgeOpen) {
    return (
      <CoreStorySessionBridge
        taskId={taskId}
        videoUri={videoUri}
        videoPoster={videoPoster}
        copy={MILESTONE_TABLE_BRIDGE_COPY}
        trackKeyPrefix="milestone-bridge"
        onBack={() => setBridgeOpen(false)}
        onWatchStart={onWatchStart}
        onWatchProgress={onWatchProgress}
        onContinueWatched={() => enterPractice({ markWatched: true })}
        onContinueSkipped={() => enterPractice({ skipped: true })}
      />
    );
  }

  const activeRow = rows[activeIndex] || createDeltaRows()[activeIndex];
  const timelineKey = activeRow?.timeline || DELTA_TIMELINES[activeIndex];
  const timelineHeading = deltaTimelineHeading(timelineKey);
  const lastTimeline = activeIndex >= DELTA_TIMELINES.length - 1;

  return (
    <View style={{ marginTop: 0, backgroundColor: SURFACE_DIM }}>
      <PracticeStickyHeader
        topInset={insets.top}
        onBack={onBack}
        onSkip={onBack}
        kicker={MILESTONE_TABLE_BRIDGE_COPY.practiceKicker}
        title={MILESTONE_TABLE_BRIDGE_COPY.practiceTitle}
        footer={progressFooter}
      />

      <View style={{ paddingHorizontal: CONTENT_PAD, paddingBottom: 24 }}>
        {showWatchedBar ? (
          <Pressable
            onPress={() => setBridgeOpen(true)}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: G.line, backgroundColor: '#F7F6E4', marginBottom: 10 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <MaterialIcons name="check-circle" size={20} color="#10b981" />
              <ILText role="label" color={G.dark} style={{ fontSize: 13 }}>
                Session 1 Recording · Watched
              </ILText>
            </View>
            <ILText role="label" color={G.cta} style={{ fontSize: 12 }}>
              Rewatch
            </ILText>
          </Pressable>
        ) : null}

        {showSkippedBar ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: G.line, backgroundColor: '#F7F6E4', marginBottom: 10 }}>
            <ILText role="label" color={G.dark} style={{ fontSize: 13 }}>
              Session Recording skipped
            </ILText>
            <Pressable
              onPress={async () => {
                await clearMilestoneSkipped(taskId);
                await clearMilestoneStarted(taskId);
                setVideoSkipped(false);
                setBridgeOpen(true);
              }}
            >
              <ILText role="label" color={G.cta} style={{ fontSize: 12 }}>
                Watch anytime
              </ILText>
            </Pressable>
          </View>
        ) : null}

        {showSessionCard ? (
          <SessionRecordingCard
            videoPoster={videoPoster}
            hint={MILESTONE_TABLE_BRIDGE_COPY.sessionHint}
            onWatch={() => setBridgeOpen(true)}
            onSkipVideo={async () => {
              await writeMilestoneSkipped(taskId);
              setVideoSkipped(true);
            }}
          />
        ) : null}

        <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, lineHeight: 18, marginBottom: 10 }}>
          {MILESTONE_TABLE_GUIDANCE}
        </ILText>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 10, flexGrow: 0 }}
          contentContainerStyle={{
            flexDirection: 'row',
            gap: 6,
            padding: 4,
            borderRadius: 12,
            backgroundColor: '#EAE8DC',
            borderWidth: 1,
            borderColor: DELTA_STITCH_BORDER,
          }}
        >
          {DELTA_TIMELINES.map((label, i) => {
            const selected = activeIndex === i;
            return (
              <Pressable
                key={label}
                onPress={() => setActiveIndex(i)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={{
                  minWidth: 92,
                  paddingVertical: 10,
                  paddingHorizontal: 10,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  gap: 4,
                  backgroundColor: selected ? G.dark : '#FFFFFF',
                  borderWidth: selected ? 0 : 1,
                  borderColor: DELTA_STITCH_BORDER,
                }}
              >
                {rowDone[i] && !selected ? <MaterialIcons name="check-circle" size={14} color="#10b981" /> : null}
                <ILText
                  role="label"
                  color={selected ? '#FFFFFF' : G.dark}
                  style={{ fontSize: 12, lineHeight: 16, textAlign: 'center' }}
                >
                  {label}
                </ILText>
              </Pressable>
            );
          })}
        </ScrollView>

        <View
          style={{
            borderRadius: 12,
            borderWidth: 1,
            borderColor: DELTA_STITCH_BORDER,
            backgroundColor: G.white,
            padding: 16,
            marginBottom: 8,
          }}
        >
          <View
            style={{
              marginBottom: 12,
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderBottomColor: DELTA_STITCH_BORDER,
            }}
          >
            <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 11, marginBottom: 4 }]}>
              Horizon {activeIndex + 1} of {DELTA_TIMELINES.length}
            </ILText>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <ILText role="label" color={G.dark} style={{ fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26, flex: 1 }}>
                {timelineHeading}
              </ILText>
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: '#F7F6E4',
                  borderWidth: 1,
                  borderColor: DELTA_STITCH_BORDER,
                }}
              >
                <ILText role="label" color={G.dark} style={{ fontSize: 12, fontFamily: IL_FONTS.semibold }}>
                  3 blocks
                </ILText>
              </View>
            </View>
          </View>
          {DELTA_PRACTICE_FIELDS.map((spec, ci) => {
            const placeholders = DELTA_PRACTICE_PLACEHOLDERS[activeIndex] || DELTA_PRACTICE_PLACEHOLDERS[0];
            return (
              <MilestoneFieldInput
                key={spec.key}
                spec={spec}
                placeholder={placeholders[spec.key]}
                value={activeRow[spec.key]}
                onChange={(v) => setCell(activeIndex, spec.key, v)}
                onFocus={onInputFocus}
                dividerBefore={ci > 0}
              />
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, alignItems: 'stretch' }}>
          <OutlineCta label="Save Draft" onPress={saveDraft} style={{ alignSelf: 'center' }} />
          {!lastTimeline ? (
            <RedCta
              label="Save & Next Timeline"
              icon="arrow-forward"
              onPress={() => setActiveIndex((i) => Math.min(DELTA_TIMELINES.length - 1, i + 1))}
              style={{ flex: 1 }}
            />
          ) : (
            <RedCta
              label={syncing ? 'Saving…' : 'Submit Milestone Table'}
              icon="check"
              onPress={onSubmit}
              disabled={syncing}
              style={{ flex: 1 }}
            />
          )}
        </View>
        {draftSavedAt ? (
          <ILText role="bodySm" color={G.meta} style={{ marginTop: 8, fontSize: 12 }}>
            Draft saved on this device ·{' '}
            {new Date(draftSavedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
          </ILText>
        ) : null}
      </View>
    </View>
  );
}