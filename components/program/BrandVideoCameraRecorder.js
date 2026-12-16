import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import Reanimated, {
  runOnJS,
  scrollTo,
  useAnimatedRef,
  useFrameCallback,
  useSharedValue,
} from 'react-native-reanimated';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { G } from '../../constants/guestTheme';
import { MAX_VIDEO_SECONDS } from '../../services/taskUploads';
import {
  BRAND_SCRIPT_TASK_ID,
  CORE_STORY_TASK_ID,
  savedFields,
  teleprompterParts,
} from './BrandVideoTeleprompter';

const WHITE_MUTED = 'rgba(255,255,255,0.75)';
/** Points per second at 1x, for the 20pt script over the camera. */
const BASE_PX_PER_SEC = 30;
const SPEEDS = [0.75, 1, 1.25];

function clock(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Brand Creation Video recorded inside the app: the front camera fills the dark recording box
 * and her script scrolls over the top of the picture, near the lens, so she reads it while
 * looking at the camera. The phone's own camera app could not show the script.
 *
 * The finished clip is handed to `onRecorded(picked)` in the same shape as a video picked from
 * the phone, so it uploads and submits the usual way.
 */
export default function BrandVideoCameraRecorder({ programId, getTaskSubmission, onRecorded, onClose, boxWidth, scriptParts = null }) {
  const focused = useIsFocused();
  const { width: screenW } = useWindowDimensions();
  const width = boxWidth || screenW - 64;
  const height = Math.round(width * 1.3);
  const scriptH = Math.round(height * 0.42);

  const parts = useMemo(
    () =>
      scriptParts ||
      teleprompterParts(
        savedFields(getTaskSubmission?.(programId, BRAND_SCRIPT_TASK_ID)),
        savedFields(getTaskSubmission?.(programId, CORE_STORY_TASK_ID))
      ),
    [scriptParts, getTaskSubmission, programId]
  );

  const [camPerm, askCam] = useCameraPermissions();
  const [micPerm, askMic] = useMicrophonePermissions();
  const granted = Boolean(camPerm?.granted && micPerm?.granted);

  const camera = useRef(null);
  const [ready, setReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [note, setNote] = useState('');
  const [speedLabel, setSpeedLabel] = useState(1);

  // Script scroll on the UI thread, a little each frame while recording.
  const ref = useAnimatedRef();
  const y = useSharedValue(0);
  const maxY = useSharedValue(0);
  const playing = useSharedValue(false);
  const speed = useSharedValue(1);
  useFrameCallback((frame) => {
    'worklet';
    if (!playing.value) return;
    const dt = (frame.timeSincePreviousFrame || 16) / 1000;
    const next = Math.min(maxY.value, y.value + BASE_PX_PER_SEC * speed.value * dt);
    y.value = next;
    scrollTo(ref, 0, next, false);
    if (next >= maxY.value) playing.value = false;
  });

  // One second tick for the clock (not per frame).
  useEffect(() => {
    if (!recording) return undefined;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  // Leaving the screen stops a recording: only one camera preview may run at a time.
  useEffect(() => {
    if (!focused && recording) camera.current?.stopRecording?.();
  }, [focused, recording]);

  const askPermissions = async () => {
    const c = camPerm?.granted ? camPerm : await askCam();
    const m = micPerm?.granted ? micPerm : await askMic();
    if (!c?.granted || !m?.granted) {
      setNote('Allow the camera and microphone in your phone settings to record here, or upload a video instead.');
    }
  };

  const restartScript = () => {
    y.value = 0;
    scrollTo(ref, 0, 0, false);
  };

  const start = async () => {
    if (!ready || recording || !camera.current) return;
    setNote('');
    setSeconds(0);
    restartScript();
    setRecording(true);
    playing.value = true;
    let result = null;
    try {
      // iOS: H.264 (avc1), not the iPhone's default HEVC, so Android phones and the web LMS can play it.
      result = await camera.current.recordAsync({
        maxDuration: MAX_VIDEO_SECONDS,
        ...(Platform.OS === 'ios' ? { codec: 'avc1' } : null),
      });
    } catch (e) {
      setNote(e?.message || 'Recording stopped. Try again.');
    }
    playing.value = false;
    setRecording(false);
    if (result?.uri) {
      onRecorded?.({
        uri: result.uri,
        name: `brand-video-${Date.now()}.mp4`,
        mimeType: 'video/mp4',
        size: null,
        durationSec: null,
      });
    } else if (!note) {
      setNote('That recording was not saved. Tap record to try again.');
    }
  };

  const stop = () => {
    camera.current?.stopRecording?.();
  };

  const pickSpeed = (s) => {
    speed.value = s;
    setSpeedLabel(s);
  };

  if (!focused) return <View style={{ height }} />;

  if (!granted) {
    return (
      <View style={{ height, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.07)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <MaterialIcons name="videocam" size={36} color="#FFFFFF" />
        <ILText role="label" color="#FFFFFF" style={{ marginTop: 10, fontSize: 16, textAlign: 'center' }}>
          Record here with your script on screen
        </ILText>
        <ILText role="bodySm" color={WHITE_MUTED} style={{ marginTop: 6, fontSize: 13, lineHeight: 19, textAlign: 'center' }}>
          {note || 'The app needs your camera and microphone for this.'}
        </ILText>
        <Pressable
          onPress={askPermissions}
          accessibilityRole="button"
          style={{ marginTop: 16, minHeight: 48, paddingHorizontal: 22, borderRadius: 999, backgroundColor: G.cta, alignItems: 'center', justifyContent: 'center' }}
        >
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 15 }}>
            Allow camera and microphone
          </ILText>
        </Pressable>
        <Pressable onPress={onClose} accessibilityRole="button" style={{ marginTop: 8, minHeight: 44, justifyContent: 'center' }}>
          <ILText role="label" color={WHITE_MUTED} style={{ fontSize: 13 }}>
            Not now
          </ILText>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ height, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000' }}>
      <CameraView
        ref={camera}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
        facing="front"
        mode="video"
        videoQuality="720p"
        onCameraReady={() => setReady(true)}
        onMountError={(e) => setNote(e?.message || 'The camera could not start. Upload a video instead.')}
      />

      {/* Her script over the top of the picture, near the lens. */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: scriptH, backgroundColor: 'rgba(17,43,50,0.62)' }}>
        <Reanimated.ScrollView
          ref={ref}
          scrollEnabled={!recording}
          showsVerticalScrollIndicator={false}
          onScroll={(e) => {
            if (!recording) y.value = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={32}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: scriptH * 0.7 }}
          onContentSizeChange={(_, h) => {
            maxY.value = Math.max(0, h - scriptH);
          }}
        >
          {parts.length ? (
            parts.map((p) =>
              p.lines.map((t, k) => (
                <ILText key={`${p.title}-${k}`} role="body" color="#FFFFFF" style={{ fontSize: 20, lineHeight: 29, marginBottom: 10 }}>
                  {t}
                </ILText>
              ))
            )
          ) : (
            <ILText role="body" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 23 }}>
              {scriptParts
                ? 'Your speaking notes show here once you write them. You can still record now.'
                : 'Your script shows here once you write it in “Session 1 Core Brand Video Script”. You can still record now.'}
            </ILText>
          )}
        </Reanimated.ScrollView>
      </View>

      {/* Top-right: close (not while recording). */}
      {!recording ? (
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close the camera"
          style={{ position: 'absolute', right: 6, top: scriptH + 6, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' }}
        >
          <MaterialIcons name="close" size={22} color="#FFFFFF" />
        </Pressable>
      ) : null}

      {/* Bottom controls: clock, record / stop, script speed. */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 14, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.28)' }}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {recording ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: G.cta }} /> : null}
            <ILText role="label" color="#FFFFFF" style={{ fontSize: 15 }}>
              {clock(seconds)}
            </ILText>
          </View>
          <ILText role="bodySm" color={WHITE_MUTED} style={{ fontSize: 11, marginTop: 2 }}>
            {scriptParts ? 'Up to 5 min' : '2 to 3 min'}
          </ILText>
        </View>

        <Pressable
          onPress={recording ? stop : start}
          disabled={!ready}
          accessibilityRole="button"
          accessibilityLabel={recording ? 'Stop recording' : 'Start recording'}
          style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', opacity: ready ? 1 : 0.5 }}
        >
          <View style={{ width: recording ? 28 : 56, height: recording ? 28 : 56, borderRadius: recording ? 6 : 28, backgroundColor: G.cta }} />
        </Pressable>

        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 2 }}>
          {SPEEDS.map((s) => (
            <Pressable
              key={s}
              onPress={() => pickSpeed(s)}
              accessibilityRole="button"
              accessibilityLabel={`Script speed ${s} times`}
              accessibilityState={{ selected: speedLabel === s }}
              style={{ minWidth: 36, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: speedLabel === s ? 'rgba(255,255,255,0.22)' : 'transparent' }}
            >
              <ILText role="label" color="#FFFFFF" style={{ fontSize: 12 }}>
                {`${s}x`}
              </ILText>
            </Pressable>
          ))}
        </View>
      </View>

      {note ? (
        <View style={{ position: 'absolute', left: 12, right: 12, bottom: 104, padding: 10, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.6)' }}>
          <ILText role="bodySm" color="#FFFFFF" style={{ fontSize: 13, lineHeight: 18, textAlign: 'center' }}>
            {note}
          </ILText>
        </View>
      ) : null}
    </View>
  );
}
