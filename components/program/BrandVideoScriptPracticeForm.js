import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GlassBackBar } from '../il/GlassHeader';
import Pressable from '../il/Press';
import CoreStorySessionBridge from './CoreStorySessionBridge';
import { SessionRecordingCard } from './MilestoneTablePracticeForm';
import { BRAND_VIDEO_BRIDGE_COPY } from '../../constants/bmPracticeBridgeCopy';
import {
  clearMilestoneSkipped,
  clearMilestoneStarted,
  readMilestoneSkipped,
  writeMilestoneSkipped,
  writeMilestoneStarted,
} from '../../utils/milestoneSessionStorage';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../il/ILText';
import { G, af } from '../../constants/guestTheme';
import { OutlineCta, RedCta } from '../../screens/lep/LepBits';
import {
  BRAND_VIDEO_SCRIPT_DEFINITION,
  BRAND_VIDEO_SCRIPT_WIZARD,
  BRAND_VIDEO_TASK_HEADLINE,
  buildBrandVideoScriptPreview,
  groupsForWizardStep,
} from '../../constants/brandVideoScriptTemplate';
import { DELTA_STITCH_BORDER } from '../../constants/deltaTableTemplate';
import { writeBrandVideoDraft } from '../../utils/brandVideoSessionStorage';
import { shareBrandScript } from '../../utils/shareBrandScript';
import { teleprompterParts } from './BrandVideoTeleprompter';

const SURFACE_DIM = '#FAF9F2';
const CONTENT_PAD = 16;
const BORDER = DELTA_STITCH_BORDER;

function LiveScriptPreview({ form, duration }) {
  const preview = useMemo(() => buildBrandVideoScriptPreview(form || {}), [form]);
  const snippet = preview.lines.slice(0, 3);

  return (
    <View
      style={{
        marginTop: 12,
        borderRadius: 12,
        backgroundColor: G.dark,
        padding: 14,
        overflow: 'hidden',
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
          LIVE SCRIPT PREVIEW
        </ILText>
        {duration ? (
          <ILText role="label" color="rgba(255,255,255,0.75)" style={{ fontSize: 11 }}>
            {duration.replace('~', '')}
          </ILText>
        ) : null}
      </View>
      {snippet.length ? (
        snippet.map((line, i) => (
          <ILText key={i} role="bodySm" color="#FFFFFF" style={{ fontSize: 14, lineHeight: 21, marginTop: i ? 6 : 0 }}>
            {line.text}
          </ILText>
        ))
      ) : (
        <ILText role="bodySm" color="rgba(255,255,255,0.65)" style={{ fontSize: 13, lineHeight: 19 }}>
          Hi, I&apos;m… I am a… I support orgs in…
        </ILText>
      )}
    </View>
  );
}

function ScriptField({ field, value, onChange, onFocus }) {
  const single = field.type === 'text';
  return (
    <View style={{ marginTop: 14 }}>
      <ILText role="label" color={G.dark} style={{ fontSize: 13, fontFamily: IL_FONTS.semibold, marginBottom: 6 }}>
        {field.label}
      </ILText>
      <TextInput
        value={value || ''}
        onChangeText={onChange}
        onFocus={onFocus}
        placeholder={field.hint}
        placeholderTextColor="#64748B"
        multiline={!single}
        maxLength={field.maxLength}
        textAlignVertical={single ? 'center' : 'top'}
        style={{
          minHeight: single ? 44 : 88,
          fontFamily: IL_FONTS.regular,
          fontSize: 14,
          lineHeight: 20,
          color: G.ink,
          borderWidth: 1,
          borderColor: BORDER,
          borderRadius: 8,
          paddingHorizontal: 12,
          paddingVertical: 10,
          backgroundColor: '#FAF9F2',
        }}
      />
    </View>
  );
}

/** Short names so four tabs fit on a phone. */
const PART_TAB_LABELS = ['Intro', 'Stories', 'Vision', 'Review'];

export default function BrandVideoScriptPracticeForm({
  taskId,
  form,
  setForm,
  onSubmit,
  onInputFocus,
  syncing = false,
  onBack,
  footer = null,
  videoUri = '',
  videoPoster = null,
  watchMax = 0,
  watchUntracked = false,
  onWatchStart,
  onWatchProgress,
  onMarkWatched,
}) {
  const insets = useSafeAreaInsets();
  const [stepIndex, setStepIndex] = useState(0);
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [bridgeOpen, setBridgeOpen] = useState(false);
  const [videoSkipped, setVideoSkipped] = useState(false);

  // The Session 1 recording, the same way Core Story and Milestone Table show theirs.
  const hasVideo = Boolean(String(videoUri || '').trim());
  const videoWatched = watchMax >= 0.9 || watchUntracked;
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

  const steps = BRAND_VIDEO_SCRIPT_WIZARD;
  const activeStep = steps[stepIndex];
  const lastStep = stepIndex >= steps.length - 1;
  const onReview = Boolean(activeStep?.review);

  const groups = useMemo(() => {
    const fields = (BRAND_VIDEO_SCRIPT_DEFINITION.fields || []).filter((f) => !f.legacy);
    const seen = new Set();
    return fields.reduce((acc, field) => {
      const section = field.section || 'Details';
      if (!seen.has(section)) {
        seen.add(section);
        acc.push({
          section,
          fields: fields.filter((f) => (f.section || 'Details') === section),
        });
      }
      return acc;
    }, []);
  }, []);

  const visibleGroups = useMemo(
    () => groupsForWizardStep(groups, activeStep),
    [groups, activeStep]
  );

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const saveDraft = useCallback(async () => {
    const at = await writeBrandVideoDraft(taskId, form);
    if (at) setDraftSavedAt(at);
  }, [form, taskId]);

  const nextLabel = useMemo(() => {
    if (lastStep) return syncing ? 'Submitting…' : 'Submit video script';
    const n = steps[stepIndex + 1];
    return n?.review ? 'Next: Review & submit' : `Next: ${n?.title || 'Continue'}`;
  }, [lastStep, stepIndex, steps, syncing]);

  const scriptPreview = useMemo(
    () => (onReview ? buildBrandVideoScriptPreview(form || {}) : null),
    [onReview, form]
  );

  if (bridgeOpen) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: SURFACE_DIM }}>
        <CoreStorySessionBridge
          taskId={taskId}
          videoUri={videoUri}
          videoPoster={videoPoster}
          copy={BRAND_VIDEO_BRIDGE_COPY}
          trackKeyPrefix="brand-script-bridge"
          onBack={() => setBridgeOpen(false)}
          onWatchStart={onWatchStart}
          onWatchProgress={onWatchProgress}
          onContinueWatched={() => enterPractice({ markWatched: true })}
          onContinueSkipped={() => enterPractice({ skipped: true })}
        />
      </ScrollView>
    );
  }

  const showWatchedBar = hasVideo && videoWatched && !videoSkipped;
  const showSkippedBar = hasVideo && videoSkipped && !videoWatched;
  const showSessionCard = hasVideo && !videoSkipped && !videoWatched;

  return (
    <View style={{ flex: 1, backgroundColor: SURFACE_DIM }}>
      {/* Same glass back bar as the other 100BM practice screens. Which part she is on is in
          the bar and in "About this task" below. */}
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8), marginBottom: 4 }}>
        <GlassBackBar
          title={BRAND_VIDEO_TASK_HEADLINE}
          sub={`Session 1 · Part ${stepIndex + 1} of ${steps.length}`}
          onBack={onBack}
        />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: CONTENT_PAD, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 8) + 16 }}
        showsVerticalScrollIndicator={false}
      >
        {showSessionCard ? (
          <SessionRecordingCard
            title={BRAND_VIDEO_BRIDGE_COPY.sessionRecordingTitle}
            videoPoster={videoPoster}
            hint={BRAND_VIDEO_BRIDGE_COPY.sessionHint}
            onWatch={() => setBridgeOpen(true)}
            onSkipVideo={async () => {
              await writeMilestoneSkipped(taskId);
              setVideoSkipped(true);
            }}
          />
        ) : null}
        {showWatchedBar || showSkippedBar ? (
          <Pressable
            onPress={async () => {
              if (showSkippedBar) {
                await clearMilestoneSkipped(taskId);
                await clearMilestoneStarted(taskId);
                setVideoSkipped(false);
              }
              setBridgeOpen(true);
            }}
            accessibilityRole="button"
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: BORDER, backgroundColor: '#F7F6E4', marginBottom: 12 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {showWatchedBar ? <MaterialIcons name="check-circle" size={20} color="#10b981" /> : null}
              <ILText role="label" color={G.dark} style={{ fontSize: 13 }}>
                {showWatchedBar ? 'Core Brand Video Session · Watched' : 'Session Recording skipped'}
              </ILText>
            </View>
            <ILText role="label" color={G.cta} style={{ fontSize: 12 }}>
              {showWatchedBar ? 'Rewatch' : 'Watch anytime'}
            </ILText>
          </Pressable>
        ) : null}

        {/* Every part is one tap away, so she can go back to Part 1 at any time. */}
        <View
          style={{
            flexDirection: 'row',
            gap: 4,
            padding: 4,
            borderRadius: 12,
            backgroundColor: '#EAE8DC',
            borderWidth: 1,
            borderColor: BORDER,
            marginBottom: 12,
          }}
        >
          {steps.map((st, i) => (
            <Pressable
              key={st.step}
              onPress={() => setStepIndex(i)}
              accessibilityRole="tab"
              accessibilityState={{ selected: stepIndex === i }}
              accessibilityLabel={`Part ${i + 1}: ${st.title}`}
              style={{
                flex: 1,
                minHeight: 44,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 2,
                backgroundColor: stepIndex === i ? G.dark : 'transparent',
              }}
            >
              <ILText role="label" color={stepIndex === i ? '#FFFFFF' : G.dark} numberOfLines={1} style={{ fontSize: 12 }}>
                {PART_TAB_LABELS[i] || `Part ${i + 1}`}
              </ILText>
            </Pressable>
          ))}
        </View>

        <View
          style={{
            borderRadius: 12,
            borderWidth: 1,
            borderColor: BORDER,
            backgroundColor: '#F7F6E4',
            padding: 12,
            marginBottom: 12,
          }}
        >
          <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
            About this task · Part {stepIndex + 1} of {steps.length}
            {onReview ? ' · Review' : ' · Script only'}
          </ILText>
          <ILText role="bodySm" color={G.dark} style={{ fontSize: 13, lineHeight: 18, marginTop: 6 }}>
            {activeStep?.hint ||
              'Write your personal brand video script below. Complete each part before you record on camera.'}
          </ILText>
        </View>

        {!onReview ? (
          <>
            <LiveScriptPreview form={form} duration={activeStep?.duration} />
            <View
              style={{
                marginTop: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: BORDER,
                backgroundColor: G.white,
                padding: 14,
              }}
            >
              {activeStep?.partTitle ? (
                <ILText
                  role="label"
                  color={G.dark}
                  style={{ fontFamily: IL_FONTS.display, fontSize: 18, lineHeight: 24, marginBottom: 4 }}
                >
                  {activeStep.partTitle}
                </ILText>
              ) : null}
              {visibleGroups.map((group) =>
                group.fields.map((field) => (
                  <ScriptField
                    key={field.key}
                    field={field}
                    value={form[field.key]}
                    onChange={(v) => setField(field.key, v)}
                    onFocus={onInputFocus}
                  />
                ))
              )}
            </View>
            {activeStep?.stepProTip ? (
              <View
                style={{
                  marginTop: 12,
                  flexDirection: 'row',
                  gap: 8,
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: BORDER,
                  backgroundColor: '#F5F0E0',
                }}
              >
                <MaterialIcons name="push-pin" size={18} color={G.cta} style={{ marginTop: 2 }} />
                <ILText role="bodySm" color={G.dark} style={{ flex: 1, fontSize: 13, lineHeight: 18 }}>
                  {activeStep.stepProTip}
                </ILText>
              </View>
            ) : null}
          </>
        ) : (
          <View
            style={{
              borderRadius: 12,
              borderWidth: 1,
              borderColor: BORDER,
              backgroundColor: G.white,
              padding: 14,
            }}
          >
            <ILText role="label" color={G.dark} style={{ fontFamily: IL_FONTS.semibold, fontSize: 16 }}>
              Review your script
            </ILText>
            <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, marginTop: 4, marginBottom: 10 }}>
              Read it aloud once. When it sounds like you, submit below.
            </ILText>
            {scriptPreview?.lines?.map((line, i) => (
              <ILText key={i} role="bodySm" color={G.ink} style={{ fontSize: 14, lineHeight: 20, marginTop: 8 }}>
                {line.text}
              </ILText>
            ))}
            <OutlineCta
              label="Download script"
              icon="file-download"
              onPress={() => shareBrandScript(teleprompterParts(form || {}), String(form?.introName || '').trim())}
              disabled={!scriptPreview?.hasContent}
              style={{ marginTop: 14, minHeight: 44 }}
            />
          </View>
        )}

        {/* Same order as Core Story and Milestone Table: this task's own buttons first (Save draft,
            next part), then Previous / Next task. They used to sit in a bar pinned to the bottom,
            below the Next task button, so the two "Next" buttons were in the wrong order. */}
        <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 8, marginTop: 18 }}>
          <OutlineCta label="Save draft" onPress={saveDraft} />
          {!lastStep ? (
            <RedCta
              label={nextLabel}
              icon="arrow-forward"
              onPress={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
              style={{ flex: 1 }}
            />
          ) : (
            <RedCta label={nextLabel} icon="check" onPress={onSubmit} disabled={syncing} style={{ flex: 1 }} />
          )}
        </View>
        {draftSavedAt ? (
          <ILText role="bodySm" color={G.meta} style={{ marginTop: 10, fontSize: 12 }}>
            Draft saved · {new Date(draftSavedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
          </ILText>
        ) : null}
        {footer ? <View style={{ marginTop: 14 }}>{footer}</View> : null}
      </ScrollView>
    </View>
  );
}