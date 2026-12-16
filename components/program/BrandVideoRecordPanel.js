import React, { useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { G, af } from '../../constants/guestTheme';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { getVideoPoster } from '../../constants/preworkThumbs';
import { batchRecordingUrl, resolveTaskVideoUrl } from '../../utils/resolveVideoUrl';
import { recordingOpensOutside } from '../../utils/videoSource';
import { openLink } from '../../utils/openLink';
import CoreStorySessionBridge from './CoreStorySessionBridge';
import { BRAND_VIDEO_RECORD_BRIDGE_COPY } from '../../constants/bmPracticeBridgeCopy';
import { SessionRecordingCard } from './MilestoneTablePracticeForm';
import { requireOptionalNativeModule } from 'expo';

/**
 * The in-app camera exists only in app builds that include expo-camera (1.3.0+). Older installs
 * get the same JS through updates: there the module is missing, so Record falls back to the
 * phone's camera app and the recorder file is never loaded (Metro runs a module on first require).
 */
const HAS_IN_APP_CAMERA = (() => {
  try {
    return Boolean(requireOptionalNativeModule('ExpoCamera'));
  } catch {
    return false;
  }
})();
const BrandVideoCameraRecorder = HAS_IN_APP_CAMERA ? require('./BrandVideoCameraRecorder').default : null;

const WHITE_MUTED = 'rgba(255,255,255,0.72)';

/**
 * Brand Creation Video, from the Stitch "Session Record & Teleprompter" screen. A dark recording
 * card holds the task name, a stage with the red record button and "Upload video from phone".
 * Record opens the camera inside this box with her script over the picture
 * (BrandVideoCameraRecorder); the phone's own camera app stays as a fallback link.
 *
 * onRecord is null where there is no camera (web), so only Upload shows.
 */
export default function BrandVideoRecordPanel({
  kicker,
  title,
  hint,
  onRecord,
  onUpload,
  // In-app camera with her script over the picture (record inside this box).
  programId,
  getTaskSubmission,
  onRecorded,
  // Her speaking notes over the camera instead of the brand video script.
  scriptParts = null,
  stageNote = 'Front camera · 2 to 3 min',
}) {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [boxWidth, setBoxWidth] = useState(0);
  const inApp = Boolean(HAS_IN_APP_CAMERA && onRecord && onRecorded);
  return (
    <View style={{ marginTop: 12, borderRadius: 20, backgroundColor: G.dark, padding: 16, overflow: 'hidden' }}>
      <ILText role="eyebrow" color={WHITE_MUTED} style={[af, { fontSize: 11 }]}>
        {kicker}
      </ILText>
      <ILText
        role="display"
        color="#FFFFFF"
        style={{ marginTop: 4, fontFamily: IL_FONTS.display, fontSize: 24, lineHeight: 30 }}
      >
        {title}
      </ILText>

      {cameraOpen ? (
        <View style={{ marginTop: 14 }} onLayout={(e) => setBoxWidth(e.nativeEvent.layout.width)}>
          <BrandVideoCameraRecorder
            programId={programId}
            getTaskSubmission={getTaskSubmission}
            boxWidth={boxWidth || undefined}
            scriptParts={scriptParts}
            onClose={() => setCameraOpen(false)}
            onRecorded={(picked) => {
              setCameraOpen(false);
              onRecorded(picked);
            }}
          />
        </View>
      ) : (
        <View
          style={{
            marginTop: 14,
            borderRadius: 16,
            backgroundColor: 'rgba(255,255,255,0.07)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.12)',
            paddingVertical: 22,
            paddingHorizontal: 16,
            alignItems: 'center',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
            <MaterialIcons name="videocam" size={14} color={WHITE_MUTED} />
            <ILText role="label" color={WHITE_MUTED} style={{ fontSize: 12 }}>
              {stageNote}
            </ILText>
          </View>

          {onRecord ? (
            <Pressable
              onPress={inApp ? () => setCameraOpen(true) : onRecord}
              accessibilityRole="button"
              accessibilityLabel="Record video here, with your script on screen"
              style={{ marginTop: 16, alignItems: 'center' }}
            >
              <View
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 38,
                  borderWidth: 3,
                  borderColor: '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 30,
                    backgroundColor: G.cta,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons name="fiber-manual-record" size={26} color="#FFFFFF" />
                </View>
              </View>
              <ILText role="label" color="#FFFFFF" style={{ marginTop: 10, fontSize: 15 }}>
                Record video
              </ILText>
            </Pressable>
          ) : (
            <MaterialIcons name="video-library" size={40} color={WHITE_MUTED} style={{ marginTop: 14 }} />
          )}

          <ILText
            role="bodySm"
            color={WHITE_MUTED}
            style={{ marginTop: 10, fontSize: 13, lineHeight: 19, textAlign: 'center' }}
          >
            {hint}
          </ILText>
        </View>
      )}
      {inApp && !cameraOpen ? (
        <Pressable
          onPress={onRecord}
          accessibilityRole="button"
          style={{ marginTop: 6, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <ILText role="label" color={WHITE_MUTED} style={{ fontSize: 13 }}>
            Or use the phone's camera app (no script on screen)
          </ILText>
        </Pressable>
      ) : null}

      <Pressable
        onPress={onUpload}
        accessibilityRole="button"
        accessibilityLabel="Upload video from phone. Up to 200 MB"
        style={{
          marginTop: 12,
          minHeight: 48,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.35)',
          backgroundColor: 'rgba(255,255,255,0.06)',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <MaterialIcons name="file-upload" size={20} color="#FFFFFF" />
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 15 }}>
          Upload video from phone
        </ILText>
      </Pressable>
    </View>
  );
}

/**
 * The session recording box, as on Core Story / Milestone / the script task. The video task has
 * no recording of its own, so it shows the Session 1 recording from the script task. Resume
 * Preparation uses the same box with its own `copy`, `hint` and `trackKeyPrefix`.
 */
export function BrandVideoSessionBox({
  task,
  fallbackTask,
  copy = BRAND_VIDEO_RECORD_BRIDGE_COPY,
  hint = 'Watch how the script becomes a video, or skip it and record now.',
  trackKeyPrefix = 'brand-video-bridge',
  placeholder = false,
}) {
  const [uri, setUri] = useState('');
  const [sourceId, setSourceId] = useState('');
  const [mode, setMode] = useState('card'); // card | watching | skipped | done
  const [looked, setLooked] = useState(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    let alive = true;
    (async () => {
      let found = task ? await resolveTaskVideoUrl(task) : '';
      let id = task?.id;
      if (!found && fallbackTask) {
        found = await resolveTaskVideoUrl(fallbackTask);
        id = fallbackTask.id;
      }
      if (alive) {
        setUri(found || '');
        setSourceId(id || '');
        setLooked(true);
      }
      // Her batch's own recording, when CX has added one, takes the place of the standard one.
      const own = await batchRecordingUrl(task);
      if (alive && own && own !== found && modeRef.current !== 'watching') {
        setUri(own);
        setSourceId(task.id);
      }
    })();
    return () => {
      alive = false;
    };
  }, [task, fallbackTask]);

  if (!uri) {
    // No link yet: keep the box, so every task reads the same and she knows it is coming.
    return placeholder && looked ? (
      <View style={{ marginTop: 8 }}>
        <SessionRecordingCard
          title={copy.sessionRecordingTitle}
          hint="The recording will appear here once it is added. You can start the task now."
          pending
        />
      </View>
    ) : null;
  }
  const outside = recordingOpensOutside(uri);
  const poster = getVideoPoster({ taskId: sourceId, uri });

  // Watch Session opens the session screen, as on Core Story: glass header, the video,
  // the two steps and "Done watching" / "Skip video".
  const sessionScreen = (
    <Modal
      visible={mode === 'watching'}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => setMode('card')}
    >
      <ScrollView style={{ flex: 1, backgroundColor: '#FAF9F2' }} showsVerticalScrollIndicator={false}>
        <CoreStorySessionBridge
          taskId={sourceId}
          videoUri={uri}
          videoPoster={poster}
          copy={copy}
          trackKeyPrefix={trackKeyPrefix}
          onBack={() => setMode('card')}
          onContinueWatched={() => setMode('done')}
          onContinueSkipped={() => setMode('skipped')}
        />
      </ScrollView>
    </Modal>
  );

  if (mode === 'skipped' || mode === 'done') {
    const watched = mode === 'done';
    return (
      <View>
        {sessionScreen}
        <Pressable
          onPress={() => (outside ? openLink(uri) : setMode('watching'))}
          accessibilityRole="button"
          style={{ marginTop: 8, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}
        >
          <MaterialIcons name={watched ? 'check-circle' : 'play-circle-outline'} size={20} color={G.dark} />
          <ILText role="label" color={G.dark} style={{ fontSize: 14 }}>
            {watched ? 'Session watched · Rewatch' : 'Session video skipped · Watch anytime'}
          </ILText>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ marginTop: 8 }}>
      {sessionScreen}
      <SessionRecordingCard
        title={copy.sessionRecordingTitle}
        videoPoster={poster}
        hint={hint}
        onWatch={() => (outside ? openLink(uri) : setMode('watching'))}
        onSkipVideo={() => setMode('skipped')}
      />
    </View>
  );
}

const BRAND_VIDEO_STEPS = [
  'Read your script on the teleprompter below, once or twice, out loud.',
  'Tap Record video, or upload a video you have already made.',
  'Tap Submit video at the bottom.',
];

/**
 * "About this task": what the video is and the three steps, in the same cream box as the
 * Core Brand Video Script task.
 */
export function BrandVideoAboutBox({
  description,
  kicker = 'About this task · 2 to 3 min video',
  title = 'Record your brand video',
  steps = BRAND_VIDEO_STEPS,
}) {
  return (
    <View
      style={{
        marginTop: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E4E1C8',
        backgroundColor: '#F7F6E4',
        padding: 14,
      }}
    >
      <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
        {kicker}
      </ILText>
      <ILText role="title" color={G.dark} style={{ marginTop: 6, fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26 }}>
        {title}
      </ILText>
      {description ? (
        <ILText role="bodySm" color={G.dark} style={{ fontSize: 14, lineHeight: 20, marginTop: 6 }}>
          {description}
        </ILText>
      ) : null}
      {steps.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: i ? 8 : 12 }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: G.dark, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
            <ILText role="label" color="#FFFFFF" style={{ fontSize: 12 }}>
              {i + 1}
            </ILText>
          </View>
          <ILText role="bodySm" color={G.ink} style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>
            {t}
          </ILText>
        </View>
      ))}
    </View>
  );
}
