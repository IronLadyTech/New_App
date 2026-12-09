import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../il/ILText';
import { G } from '../../constants/guestTheme';
import { OutlineCta, RedCta } from '../../screens/lep/LepBits';
import PracticeVideo from './PracticeVideo';
import { StatusBar } from 'expo-status-bar';
import { GlassBackBar } from '../il/GlassHeader';
import { CORE_STORY_BRIDGE_COPY } from '../../constants/bmPracticeBridgeCopy';

const IL_BRAND_ACCENT = '#F7F6E4';
const SURFACE_DIM = '#FAF9F2';
const CONTENT_PAD = 16;

function StepRow({ num, accent, title, body, border }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        paddingBottom: border ? 12 : 0,
        marginBottom: border ? 12 : 0,
        borderBottomWidth: border ? 1 : 0,
        borderBottomColor: G.line,
      }}
    >
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: accent ? G.cta : G.dark,
        }}
      >
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 12 }}>
          {num}
        </ILText>
      </View>
      <View style={{ flex: 1 }}>
        <ILText role="label" color={G.dark} style={{ fontSize: 14, lineHeight: 20 }}>
          {title}
        </ILText>
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 12, lineHeight: 17, marginTop: 4 }}>
          {body}
        </ILText>
      </View>
    </View>
  );
}

/**
 * Stitch — Session Recording & Task Connection (SessionToTaskBridge).
 * After Done Watching / Skip → Core Story Practice form.
 */
export default function CoreStorySessionBridge({
  taskId,
  videoUri,
  videoPoster,
  onBack,
  onWatchStart,
  onWatchProgress,
  onContinueWatched,
  onContinueSkipped,
  copy = CORE_STORY_BRIDGE_COPY,
  trackKeyPrefix = 'session-bridge',
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const videoHeight = Math.round((width * 9) / 16);
  const hasVideo = Boolean(String(videoUri || '').trim());

  return (
    <View style={{ backgroundColor: SURFACE_DIM }}>
      {/* Same glass back bar as the practice screen and every other task. "Skip video" is the
          button at the bottom; the header had a second one. */}
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8), marginBottom: 4 }}>
        <GlassBackBar title={copy.sessionRecordingTitle} sub={copy.sessionKicker} onBack={onBack} />
      </View>

      <View style={{ backgroundColor: G.dark }}>
        {hasVideo ? (
          <PracticeVideo
            uri={videoUri}
            poster={videoPoster}
            height={videoHeight}
            trackKey={`${trackKeyPrefix}:${taskId}`}
            onStart={onWatchStart}
            onProgress={onWatchProgress}
          />
        ) : (
          <View
            style={{
              height: Math.min(videoHeight, 200),
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: CONTENT_PAD,
            }}
          >
            <ILText role="bodySm" color={IL_BRAND_ACCENT} style={{ textAlign: 'center', fontSize: 14 }}>
              Your batch session recording will appear here when it is ready.
            </ILText>
            <ILText role="bodySm" color="rgba(255,255,255,0.7)" style={{ textAlign: 'center', marginTop: 6, fontSize: 13 }}>
              You can start the connected task below without waiting.
            </ILText>
          </View>
        )}
      </View>

      <View style={{ paddingHorizontal: CONTENT_PAD, paddingTop: 16, paddingBottom: 8 }}>
        <View
          style={{
            backgroundColor: G.white,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: G.line,
            padding: CONTENT_PAD,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <ILText role="label" color={G.cta} style={{ fontSize: 12 }}>
              How This Session Connects
            </ILText>
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: '#F7F6E4',
                borderWidth: 1,
                borderColor: G.line,
              }}
            >
              <ILText role="label" color={G.dark} style={{ fontSize: 10 }}>
                2 Steps
              </ILText>
            </View>
          </View>
          <StepRow num={1} title={copy.step1Title} body={copy.step1Body} border />
          <StepRow num={2} accent title={copy.step2Title} body={copy.step2Body} />
        </View>

        <View
          style={{
            marginTop: 12,
            backgroundColor: '#F7F6E4',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: G.line,
            padding: CONTENT_PAD,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <ILText role="label" color={G.cta} style={{ fontSize: 11 }}>
              {copy.connectedKicker}
            </ILText>
            <ILText role="label" color={G.dark} style={{ fontFamily: IL_FONTS.display, fontSize: 18, marginTop: 4 }}>
              {copy.connectedName}
            </ILText>
            <ILText role="bodySm" color={G.meta} style={{ fontSize: 12, marginTop: 2 }}>
              {copy.connectedMeta}
            </ILText>
          </View>
          <MaterialIcons name="assignment" size={28} color={G.dark} />
        </View>

        <View style={{ marginTop: 16, gap: 8 }}>
          <RedCta
            label="Done Watching · Complete Task"
            icon="check-circle"
            onPress={onContinueWatched}
          />
          <OutlineCta label="Skip Video & Go to Task" icon="skip-next" onPress={onContinueSkipped} />
        </View>
      </View>
    </View>
  );
}