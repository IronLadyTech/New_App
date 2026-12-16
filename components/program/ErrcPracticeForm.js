import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../il/ILText';
import Pressable from '../il/Press';
import { GlassBackBar } from '../il/GlassHeader';
import { G, af } from '../../constants/guestTheme';
import { useAuth } from '../../context/AuthContext';
import { ERRC_BRIDGE_COPY } from '../../constants/bmPracticeBridgeCopy';
import { DELTA_STITCH_BORDER } from '../../constants/deltaTableTemplate';
import { ERRC_COLUMNS, createErrcGridRows, errcGridRowFilled, errcGridRowStarted, isErrcGridComplete } from '../../constants/lepFormTemplates';
import { OutlineCta, RedCta } from '../../screens/lep/LepBits';
import CoreStorySessionBridge from './CoreStorySessionBridge';
import { SessionRecordingCard } from './MilestoneTablePracticeForm';
import {
  clearMilestoneSkipped,
  readMilestoneDraft,
  readMilestoneSkipped,
  writeMilestoneDraft,
  writeMilestoneSkipped,
} from '../../utils/milestoneSessionStorage';

const SURFACE_DIM = '#FAF9F2';
const CONTENT_PAD = 16;

const COLUMN_HELP = {
  Eliminate: { hint: 'Stop', placeholder: 'What will you stop doing here?' },
  Reduce: { hint: 'Less', placeholder: 'What will you do less of, or hand over?' },
  Raise: { hint: 'More', placeholder: 'What will you do more of, or do better?' },
  Create: { hint: 'New', placeholder: 'What new way will you start?' },
};

/**
 * 100BM Session 2: the ERRC table of the web LMS (daily tasks, each with Eliminate / Reduce /
 * Raise / Create), drawn one task at a time like the Milestone Table screen. The task names
 * start blank: she types her own.
 */
export default function ErrcPracticeForm({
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
  const { user } = useAuth();
  const [bridgeOpen, setBridgeOpen] = useState(false);
  const [videoSkipped, setVideoSkipped] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const tabsRef = useRef(null);
  const tabX = useRef({});

  const draftId = `${taskId}:own-tasks:${user?.uid || 'guest'}`;
  const videoWatched = watchMax >= 0.9 || watchUntracked;
  const rows = useMemo(() => (form?.rows?.length ? form.rows : createErrcGridRows()), [form?.rows]);
  const filled = rows.filter(errcGridRowFilled).length;
  const last = activeIndex >= rows.length - 1;
  const active = rows[activeIndex] || rows[0];

  useEffect(() => {
    let alive = true;
    (async () => {
      const [skipped, draft] = await Promise.all([readMilestoneSkipped(taskId), readMilestoneDraft(draftId)]);
      if (!alive) return;
      setVideoSkipped(skipped);
      // Her saved draft fills an empty table only: never over answers already there.
      if (draft?.form?.rows?.length) {
        setForm((prev) => (prev?.rows?.some(errcGridRowStarted) ? prev : { ...prev, rows: draft.form.rows }));
      }
    })();
    return () => {
      alive = false;
    };
  }, [taskId, draftId, setForm]);

  const setCell = (key, value) => {
    setForm((prev) => {
      const base = prev?.rows?.length ? prev.rows : createErrcGridRows();
      return { ...prev, rows: base.map((row, i) => (i === activeIndex ? { ...row, [key]: value } : row)) };
    });
  };

  const saveDraft = useCallback(async () => {
    const at = await writeMilestoneDraft(draftId, { rows });
    if (at) setDraftSavedAt(at);
  }, [rows, draftId]);

  const openTask = (i) => {
    setActiveIndex(i);
    tabsRef.current?.scrollTo({ x: Math.max(0, (tabX.current[i] || 0) - 40), animated: true });
  };

  const skipVideo = async () => {
    await writeMilestoneSkipped(taskId);
    setVideoSkipped(true);
    setBridgeOpen(false);
  };

  if (bridgeOpen) {
    return (
      <CoreStorySessionBridge
        taskId={taskId}
        videoUri={videoUri}
        videoPoster={videoPoster}
        copy={ERRC_BRIDGE_COPY}
        trackKeyPrefix="errc-bridge"
        onBack={() => setBridgeOpen(false)}
        onWatchStart={onWatchStart}
        onWatchProgress={onWatchProgress}
        onContinueWatched={() => {
          onMarkWatched?.();
          setBridgeOpen(false);
        }}
        onContinueSkipped={skipVideo}
      />
    );
  }

  return (
    <View style={{ backgroundColor: SURFACE_DIM }}>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8), marginBottom: 4 }}>
        <GlassBackBar title={ERRC_BRIDGE_COPY.practiceTitle} sub={ERRC_BRIDGE_COPY.practiceKicker} onBack={onBack} />
      </View>

      <View style={{ paddingHorizontal: CONTENT_PAD, paddingBottom: 24 }}>
        {videoWatched || videoSkipped ? (
          <Pressable
            onPress={async () => {
              if (!videoWatched) {
                await clearMilestoneSkipped(taskId);
                setVideoSkipped(false);
              }
              setBridgeOpen(true);
            }}
            accessibilityRole="button"
            style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: G.line, backgroundColor: '#F7F6E4', marginBottom: 10 }}
          >
            <ILText role="label" color={G.dark} style={{ fontSize: 13 }}>
              {videoWatched ? 'Session 2 · Watched' : 'Session Recording skipped'}
            </ILText>
            <ILText role="label" color={G.cta} style={{ fontSize: 12 }}>
              {videoWatched ? 'Rewatch' : 'Watch anytime'}
            </ILText>
          </Pressable>
        ) : (
          <SessionRecordingCard
            title={ERRC_BRIDGE_COPY.sessionRecordingTitle}
            videoPoster={videoPoster}
            hint={ERRC_BRIDGE_COPY.sessionHint}
            onWatch={() => setBridgeOpen(true)}
            onSkipVideo={skipVideo}
          />
        )}

        <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 21, lineHeight: 27 }}>
          Your ERRC table
        </ILText>
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 14 }}>
          Type your own daily tasks, one in each row. Then write what you will eliminate, reduce, raise and create.
        </ILText>

        <ScrollView
          ref={tabsRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ marginBottom: 10, flexGrow: 0 }}
          contentContainerStyle={{ flexDirection: 'row', gap: 6, padding: 4, borderRadius: 12, backgroundColor: '#EAE8DC', borderWidth: 1, borderColor: DELTA_STITCH_BORDER }}
        >
          {rows.map((row, i) => {
            const selected = activeIndex === i;
            return (
              <Pressable
                key={i}
                onPress={() => openTask(i)}
                onLayout={(e) => {
                  tabX.current[i] = e.nativeEvent.layout.x;
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4, backgroundColor: selected ? G.dark : '#FFFFFF', borderWidth: 1, borderColor: selected ? G.dark : DELTA_STITCH_BORDER }}
              >
                {errcGridRowFilled(row) && !selected ? <MaterialIcons name="check-circle" size={14} color="#10b981" /> : null}
                <ILText role="label" color={selected ? '#FFFFFF' : G.dark} numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, maxWidth: 160 }}>
                  {row.activity?.trim() || `Task ${i + 1}`}
                </ILText>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: DELTA_STITCH_BORDER, backgroundColor: G.white, padding: 16, marginBottom: 8 }}>
          <View style={{ paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: DELTA_STITCH_BORDER }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 11, marginBottom: 4 }]}>
                Row {activeIndex + 1} of {rows.length}
              </ILText>
              <ILText role="label" color={G.meta} style={{ fontSize: 12 }}>
                {filled} of {rows.length} filled
              </ILText>
            </View>
            <ILText role="label" color={G.dark} style={{ fontSize: 13, fontFamily: IL_FONTS.semibold, marginBottom: 6 }}>
              Your task
            </ILText>
            <TextInput
              key={`task-${activeIndex}`}
              value={active.activity || ''}
              onChangeText={(v) => setCell('activity', v)}
              onFocus={onInputFocus}
              placeholder="Type one of your daily tasks"
              placeholderTextColor="#64748B"
              accessibilityLabel={`Row ${activeIndex + 1}, your task`}
              maxLength={80}
              style={{ minHeight: 48, fontFamily: IL_FONTS.semibold, fontSize: 16, color: G.ink, borderWidth: 1, borderColor: DELTA_STITCH_BORDER, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: SURFACE_DIM }}
            />
          </View>
          {ERRC_COLUMNS.map((col) => (
            <View key={col} style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                <ILText role="label" color={G.dark} style={{ fontSize: 13, fontFamily: IL_FONTS.semibold }}>
                  {col}
                </ILText>
                <ILText role="label" color={G.meta} style={{ fontSize: 12 }}>
                  {COLUMN_HELP[col].hint}
                </ILText>
              </View>
              <TextInput
                key={`${activeIndex}-${col}`}
                value={active[col] || ''}
                onChangeText={(v) => setCell(col, v)}
                onFocus={onInputFocus}
                placeholder={COLUMN_HELP[col].placeholder}
                placeholderTextColor="#64748B"
                accessibilityLabel={`${active.activity || `Task ${activeIndex + 1}`}, ${col}`}
                multiline
                textAlignVertical="top"
                style={{ minHeight: 64, fontFamily: IL_FONTS.regular, fontSize: 14, lineHeight: 20, color: G.ink, borderWidth: 1, borderColor: DELTA_STITCH_BORDER, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: SURFACE_DIM }}
              />
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, alignItems: 'stretch' }}>
          <OutlineCta label="Save draft" onPress={saveDraft} style={{ alignSelf: 'center' }} />
          {last ? (
            <RedCta
              label={syncing ? 'Saving…' : 'Submit ERRC table'}
              icon="check"
              onPress={onSubmit}
              disabled={syncing}
              style={{ flex: 1 }}
            />
          ) : (
            <RedCta label="Next row" icon="arrow-forward" onPress={() => openTask(activeIndex + 1)} style={{ flex: 1 }} />
          )}
        </View>
        {/* She may have fewer tasks than rows: no need to walk through the empty ones to submit. */}
        {!last && isErrcGridComplete({ rows }) ? (
          <OutlineCta
            label={syncing ? 'Saving…' : 'Submit ERRC table'}
            onPress={syncing ? undefined : onSubmit}
            style={{ marginTop: 10, alignSelf: 'stretch' }}
          />
        ) : null}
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
