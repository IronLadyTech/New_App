import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { G, af } from '../../constants/guestTheme';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { getVideoPoster } from '../../constants/preworkThumbs';
import { resolveTaskVideoUrl } from '../../utils/resolveVideoUrl';
import PracticeVideo from './PracticeVideo';
import { SessionRecordingCard } from './MilestoneTablePracticeForm';

const WHITE_MUTED = 'rgba(255,255,255,0.72)';

/**
 * Brand Creation Video, from the Stitch "Session Record & Teleprompter" screen (design b: no
 * in-app camera). A dark recording card holds the task name, a stage with the red record button
 * (the phone's camera opens) and "Upload video from phone". The teleprompter goes under it.
 *
 * onRecord is null where there is no camera (web), so only Upload shows.
 */
export default function BrandVideoRecordPanel({ kicker, title, hint, onRecord, onUpload }) {
  return (
    <View style={{ marginTop: 8, borderRadius: 20, backgroundColor: G.dark, padding: 16, overflow: 'hidden' }}>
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
            Front camera · 2 to 3 min
          </ILText>
        </View>

        {onRecord ? (
          <Pressable
            onPress={onRecord}
            accessibilityRole="button"
            accessibilityLabel="Record video. Opens your phone's camera"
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
 * no recording of its own, so it shows the Session 1 recording from the script task.
 */
export function BrandVideoSessionBox({ task, fallbackTask, programId }) {
  const [uri, setUri] = useState('');
  const [sourceId, setSourceId] = useState('');
  const [mode, setMode] = useState('card'); // card | watching | skipped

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
      }
    })();
    return () => {
      alive = false;
    };
  }, [task, fallbackTask]);

  if (!uri) return null;
  const poster = getVideoPoster({ taskId: sourceId, uri });

  if (mode === 'skipped') {
    return (
      <Pressable
        onPress={() => setMode('watching')}
        accessibilityRole="button"
        style={{ marginTop: 8, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}
      >
        <MaterialIcons name="play-circle-outline" size={20} color={G.dark} />
        <ILText role="label" color={G.dark} style={{ fontSize: 14 }}>
          Session video skipped · Watch anytime
        </ILText>
      </Pressable>
    );
  }

  if (mode === 'watching') {
    return (
      <View style={{ marginTop: 8 }}>
        <PracticeVideo uri={uri} poster={poster} trackKey={`${programId}:${sourceId}`} autoPlay />
        <Pressable
          onPress={() => setMode('skipped')}
          accessibilityRole="button"
          style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <ILText role="label" color={G.meta} style={{ fontSize: 13 }}>
            Hide video
          </ILText>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ marginTop: 8 }}>
      <SessionRecordingCard
        title="Core Brand Video Session"
        videoPoster={poster}
        hint="Watch how the script becomes a video, or skip it and record now."
        onWatch={() => setMode('watching')}
        onSkipVideo={() => setMode('skipped')}
      />
    </View>
  );
}
