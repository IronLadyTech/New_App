import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../il/ILText';
import Pressable from '../il/Press';
import { G } from '../../constants/guestTheme';
import { OutlineCta, RedCta } from '../../screens/lep/LepBits';
import CoreStorySessionBridge from './CoreStorySessionBridge';
import {
  CORE_STORY_ARC_FIELDS,
  CORE_STORY_GROUPS,
  CORE_STORY_GUIDANCE,
  coreStoryFieldKey,
  coreStoryHint,
  isCoreStoryRowComplete,
} from '../../constants/coreStoryPracticeTemplate';
import {
  clearCoreStorySkipped,
  clearCoreStoryStarted,
  readCoreStorySkipped,
  writeCoreStoryDraft,
  writeCoreStorySkipped,
  writeCoreStoryStarted,
} from '../../utils/coreStorySessionStorage';

const IL_BRAND_ACCENT = '#F7F6E4';
const SURFACE_DIM = '#FAF9F2';
const CONTENT_PAD = 16;
const SESSION_REC_TITLE = 'Core Story Masterclass';

function CoreStoryStickyHeader({ topInset, onBack, onSkip, footer, children }) {
  return (
    <View
      style={{
        backgroundColor: G.dark,
        paddingTop: topInset + 8,
        paddingHorizontal: CONTENT_PAD,
        paddingBottom: 14,
        marginBottom: 12,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, gap: 10 }}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Back"
              style={({ pressed }) => ({
                width: 36,
                height: 36,
                borderRadius: 18,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.15)',
              })}
            >
              <MaterialIcons name="arrow-back" size={20} color="#FFFFFF" />
            </Pressable>
          ) : null}
          <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
        </View>
        {onSkip ? (
          <Pressable
            onPress={onSkip}
            style={({ pressed }) => ({
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: pressed ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.15)',
            })}
          >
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

/**
 * The recording is optional, so it is one quiet row, not a second dark block competing with
 * the header: tap to watch, or "Not now" to hide it. "Optional" is said once.
 */
function SessionRecordingCard({ videoPoster, onWatch, onSkipVideo }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: G.white,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: G.line,
        padding: 12,
        marginBottom: 20,
      }}
    >
      <Pressable
        onPress={onWatch}
        accessibilityRole="button"
        accessibilityLabel={`Watch ${SESSION_REC_TITLE}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minHeight: 44 }}
      >
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 10,
            overflow: 'hidden',
            backgroundColor: G.dark,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {videoPoster ? (
            <Image source={videoPoster} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" />
          ) : null}
          <MaterialIcons name="play-arrow" size={26} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <ILText role="label" color={G.ink} numberOfLines={1} style={{ fontFamily: IL_FONTS.semibold, fontSize: 15 }}>
            {SESSION_REC_TITLE}
          </ILText>
          <ILText role="bodySm" color={G.meta} numberOfLines={2} style={{ fontSize: 13, lineHeight: 18, marginTop: 2 }}>
            Optional. Watch it before you write, if you like.
          </ILText>
        </View>
      </Pressable>
      <Pressable
        onPress={onSkipVideo}
        accessibilityRole="button"
        accessibilityLabel="Hide the recording"
        hitSlop={8}
        style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}
      >
        <ILText role="label" color={G.meta} style={{ fontSize: 13 }}>
          Not now
        </ILText>
      </Pressable>
    </View>
  );
}

function StoryInput({ spec, value, onChange, onFocus }) {
  const single = spec.singleLine !== false;
  return (
    <View style={{ marginTop: 12 }}>
      <ILText role="label" color={G.ink} style={{ fontSize: 13, fontFamily: IL_FONTS.semibold }}>
        {spec.label}
      </ILText>
      <TextInput
        value={value || ''}
        onChangeText={onChange}
        onFocus={onFocus}
        placeholder={spec.placeholder}
        placeholderTextColor="#8F8B80"
        multiline={!single}
        textAlignVertical={single ? 'center' : 'top'}
        style={{
          marginTop: 6,
          minHeight: single ? 46 : spec.tall ? 104 : 72,
          fontFamily: IL_FONTS.regular,
          fontSize: 15,
          color: G.ink,
          borderWidth: 1,
          borderColor: G.line,
          borderRadius: 12,
          paddingHorizontal: 12,
          paddingVertical: 11,
          backgroundColor: '#FAF9F2',
        }}
      />
    </View>
  );
}

export default function CoreStoryPracticeForm({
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
  const [activeStory, setActiveStory] = useState(1);
  const [bridgeOpen, setBridgeOpen] = useState(false);
  const [videoSkipped, setVideoSkipped] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState(null);

  const hasVideo = Boolean(String(videoUri || '').trim());
  const videoWatched = watchMax >= 0.9 || watchUntracked;

  useEffect(() => {
    let alive = true;
    (async () => {
      const skipped = await readCoreStorySkipped(taskId);
      if (!alive) return;
      if (!hasVideo) await writeCoreStoryStarted(taskId);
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
        await writeCoreStorySkipped(taskId);
        setVideoSkipped(true);
      }
      await writeCoreStoryStarted(taskId);
      setBridgeOpen(false);
    },
    [onMarkWatched, taskId]
  );

  const saveDraft = useCallback(async () => {
    const at = await writeCoreStoryDraft(taskId, form);
    if (at) setDraftSavedAt(at);
  }, [form, taskId]);

  const storyDone = useMemo(
    () => ({
      1: isCoreStoryRowComplete(1, form),
      2: isCoreStoryRowComplete(2, form),
      3: isCoreStoryRowComplete(3, form),
    }),
    [form]
  );

  const setField = (n, suffix, value) =>
    setForm((prev) => ({ ...prev, [coreStoryFieldKey(n, suffix)]: value }));

  const showWatchedBar = videoWatched && !videoSkipped;
  const showSkippedBar = videoSkipped && !videoWatched;
  const showSessionCard = !videoSkipped && !videoWatched;

  const openWatch = useCallback(() => {
    setBridgeOpen(true);
  }, []);

  if (bridgeOpen) {
    return (
      <CoreStorySessionBridge
        taskId={taskId}
        videoUri={videoUri}
        videoPoster={videoPoster}
        onBack={() => setBridgeOpen(false)}
        onWatchStart={onWatchStart}
        onWatchProgress={onWatchProgress}
        onContinueWatched={() => enterPractice({ markWatched: true })}
        onContinueSkipped={() => enterPractice({ skipped: true })}
      />
    );
  }

  return (
    <View style={{ marginTop: 0, backgroundColor: SURFACE_DIM }}>
      {/* One progress indicator: the story tabs below. The header's "Skip" only went back,
          and its bars repeated the tabs and the "1 of 3" badge. */}
      <CoreStoryStickyHeader topInset={insets.top} onBack={onBack}>
        <ILText role="eyebrow" color={IL_BRAND_ACCENT} style={{ fontSize: 11 }}>
          100 Board Members · Prep 1
        </ILText>
        <ILText role="displaySm" color="#FFFFFF" style={{ fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26 }}>
          Core Story Practice
        </ILText>
      </CoreStoryStickyHeader>

      <View style={{ paddingHorizontal: CONTENT_PAD }}>

      {showWatchedBar ? (
        <Pressable
          onPress={() => setBridgeOpen(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: G.line,
            backgroundColor: '#F7F6E4',
            marginBottom: 10,
          }}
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
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: G.line,
            backgroundColor: '#F7F6E4',
            marginBottom: 10,
          }}
        >
          <ILText role="label" color={G.dark} style={{ fontSize: 13 }}>
            Session Recording skipped
          </ILText>
          <Pressable
            onPress={async () => {
              await clearCoreStorySkipped(taskId);
              await clearCoreStoryStarted(taskId);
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
          onWatch={openWatch}
          onSkipVideo={async () => {
            await writeCoreStorySkipped(taskId);
            setVideoSkipped(true);
          }}
        />
      ) : null}

      <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 21, lineHeight: 27 }}>
        Your three stories
      </ILText>
      <ILText role="bodySm" color={G.meta} style={{ fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 14 }}>
        {CORE_STORY_GUIDANCE}
      </ILText>

      <View
        style={{
          flexDirection: 'row',
          gap: 4,
          padding: 4,
          borderRadius: 12,
          backgroundColor: '#EAE8DC',
          borderWidth: 1,
          borderColor: G.line,
          marginBottom: 10,
        }}
      >
        {[1, 2, 3].map((n) => (
          <Pressable
            key={n}
            onPress={() => setActiveStory(n)}
            style={{
              flex: 1,
              minHeight: 44,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 4,
              backgroundColor: activeStory === n ? G.dark : 'transparent',
            }}
          >
            {storyDone[n] ? (
              <MaterialIcons name="check-circle" size={15} color={activeStory === n ? '#FFFFFF' : '#1B7A4A'} />
            ) : null}
            <ILText role="label" color={activeStory === n ? '#FFFFFF' : G.dark} style={{ fontSize: 14 }}>
              Story {n}
            </ILText>
          </Pressable>
        ))}
      </View>

      <View style={{ borderRadius: 16, borderWidth: 1, borderColor: G.line, backgroundColor: G.white, padding: 16 }}>
        <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26 }}>
          {String(form[coreStoryFieldKey(activeStory, 'Title')] || '').trim() || `Story ${activeStory}`}
        </ILText>
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, lineHeight: 18, marginTop: 2 }}>
          {String(form[coreStoryFieldKey(activeStory, 'Title')] || '').trim()
            ? `Story ${activeStory} of 3`
            : coreStoryHint(activeStory)}
        </ILText>

        {CORE_STORY_GROUPS.map((group, gi) => {
          const specs = CORE_STORY_ARC_FIELDS.filter((f) => f.group === group.id);
          const inRow = group.id === 'setup';
          return (
            <View
              key={group.id}
              style={{ marginTop: 18, paddingTop: 16, borderTopWidth: 1, borderTopColor: G.line }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: G.dark,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ILText role="label" color="#FFFFFF" style={{ fontSize: 12 }}>
                    {gi + 1}
                  </ILText>
                </View>
                <ILText role="label" color={G.ink} style={{ fontFamily: IL_FONTS.bold, fontSize: 15 }}>
                  {group.title}
                </ILText>
              </View>
              <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, lineHeight: 18, marginTop: 4, marginLeft: 34 }}>
                {group.help}
              </ILText>
              <View style={inRow ? { flexDirection: 'row', gap: 10 } : null}>
                {specs.map((spec) => (
                  <View key={spec.suffix} style={inRow ? { flex: 1 } : null}>
                    <StoryInput
                      spec={spec}
                      value={form[coreStoryFieldKey(activeStory, spec.suffix)]}
                      onChange={(v) => setField(activeStory, spec.suffix, v)}
                      onFocus={onInputFocus}
                    />
                  </View>
                ))}
              </View>
            </View>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, alignItems: 'stretch' }}>
        <OutlineCta label="Save draft" onPress={saveDraft} style={{ alignSelf: 'center' }} />
        {activeStory < 3 ? (
          <RedCta
            label="Save & next story"
            icon="arrow-forward"
            onPress={() => setActiveStory((s) => Math.min(3, s + 1))}
            style={{ flex: 1 }}
          />
        ) : (
          <RedCta
            label={syncing ? 'Saving…' : 'Submit core stories'}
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