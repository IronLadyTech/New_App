import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Reanimated, {
  runOnJS,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useFrameCallback,
  useSharedValue,
} from 'react-native-reanimated';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { G, af } from '../../constants/guestTheme';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { buildBrandVideoScriptPreview } from '../../constants/brandVideoScriptTemplate';
import { shareBrandScript } from '../../utils/shareBrandScript';

/** The task where she writes the script, and the core stories it can fall back on. */
export const BRAND_SCRIPT_TASK_ID = 'bm100-wk1';
export const CORE_STORY_TASK_ID = 'bm100-wk1-4';
/** Video tasks that show the teleprompter. */
export const TELEPROMPTER_TASK_IDS = new Set(['bm100-onb-brand-video', 'bm100-wk2']);

const SPEEDS = [0.75, 1, 1.25, 1.5];
/** Points per second at 1x: about a comfortable speaking pace for 16pt text. */
const BASE_PX_PER_SEC = 26;
const BOX_HEIGHT = 220;

/** Answers saved by the app ({ form }) or the web LMS ({ templateData: { fields } }). */
export function savedFields(sub) {
  return sub?.form || sub?.templateData?.fields || sub?.fields || {};
}

/**
 * Her script in three parts, from the brand video script task. With no script yet, her core
 * stories stand in for Part 2 so there is still something to read.
 */
export function teleprompterParts(scriptFields = {}, coreStoryFields = {}) {
  const merged = { ...scriptFields };
  for (let n = 1; n <= 3; n += 1) {
    const k = `story${n}YearHeading`;
    if (!String(merged[k] || '').trim()) {
      const title = String(coreStoryFields[`story${n}Title`] || '').trim();
      const when = String(coreStoryFields[`story${n}Timeline`] || '').trim();
      if (title || when) merged[k] = [when, title].filter(Boolean).join(': ');
    }
    ['Villain', 'Heroine', 'Methodology', 'Outcome', 'Credibility'].forEach((s) => {
      const key = `story${n}${s}`;
      if (!String(merged[key] || '').trim() && coreStoryFields[key]) merged[key] = coreStoryFields[key];
    });
  }
  const { lines } = buildBrandVideoScriptPreview(merged);
  const intro = lines.filter((l) => l.kind === 'intro' || l.kind === 'body').map((l) => l.text);
  const stories = lines.filter((l) => l.kind === 'story').map((l) => l.text);
  const vision = lines.filter((l) => l.kind === 'section').map((l) => l.text);
  return [
    { title: 'Part 1 · Introduction', lines: intro },
    { title: 'Part 2 · Key stories', lines: stories },
    { title: 'Part 3 · Future vision', lines: vision },
  ].filter((p) => p.lines.length);
}

/**
 * Brand Creation Video: her script on screen, scrolling at her pace, above the usual
 * Record / Choose from library buttons. Recording opens the phone's camera, so she reads it
 * through here first (the in-app camera with the script over it needs a new app build).
 */
export default function BrandVideoTeleprompter({
  programId,
  getTaskSubmission,
  onOpenScriptTask,
  // Other 100BM videos scroll her speaking notes instead of the brand video script.
  parts: givenParts = null,
  title = 'Teleprompter script',
  help = 'Read it aloud once or twice here. Then record with the camera, or upload a video you have already made. Download keeps a copy in WhatsApp, Notes or Drive to read from while you record.',
}) {
  const parts = useMemo(
    () =>
      givenParts ||
      teleprompterParts(
        savedFields(getTaskSubmission?.(programId, BRAND_SCRIPT_TASK_ID)),
        savedFields(getTaskSubmission?.(programId, CORE_STORY_TASK_ID))
      ),
    [givenParts, getTaskSubmission, programId]
  );

  const ref = useAnimatedRef();
  const y = useSharedValue(0);
  const maxY = useSharedValue(0);
  const playing = useSharedValue(false);
  const speed = useSharedValue(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedLabel, setSpeedLabel] = useState(1);

  // Scrolls on the UI thread, a little each frame, while playing.
  useFrameCallback((frame) => {
    'worklet';
    if (!playing.value) return;
    const dt = (frame.timeSincePreviousFrame || 16) / 1000;
    const next = Math.min(maxY.value, y.value + BASE_PX_PER_SEC * speed.value * dt);
    y.value = next;
    scrollTo(ref, 0, next, false);
    if (next >= maxY.value) {
      playing.value = false;
      runOnJS(setIsPlaying)(false);
    }
  });

  const onScroll = useAnimatedScrollHandler((e) => {
    // Her own drag moves the reading point; the next play continues from there.
    if (!playing.value) y.value = e.contentOffset.y;
  });

  const togglePlay = () => {
    const next = !isPlaying;
    if (next && y.value >= maxY.value - 1) {
      y.value = 0;
      scrollTo(ref, 0, 0, false);
    }
    playing.value = next;
    setIsPlaying(next);
  };

  const restart = () => {
    playing.value = false;
    setIsPlaying(false);
    y.value = 0;
    ref.current?.scrollTo?.({ y: 0, animated: true });
  };

  const pickSpeed = (s) => {
    speed.value = s;
    setSpeedLabel(s);
  };

  if (!parts.length) {
    return (
      <View style={{ marginTop: 8, marginBottom: 14, borderRadius: 18, borderWidth: 1, borderColor: G.line, backgroundColor: G.white, padding: 16 }}>
        <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 19 }}>
          Teleprompter script
        </ILText>
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 14, lineHeight: 20, marginTop: 6 }}>
          Your script will show here, ready to read while you practise. Write it first in “Session 1 Core Brand Video Script”.
        </ILText>
        {onOpenScriptTask ? (
          <Pressable
            onPress={onOpenScriptTask}
            accessibilityRole="button"
            style={{ marginTop: 12, minHeight: 44, borderRadius: 999, borderWidth: 1, borderColor: G.dark, alignItems: 'center', justifyContent: 'center' }}
          >
            <ILText role="label" color={G.dark}>
              Write my script
            </ILText>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={{ marginTop: 8, marginBottom: 14, borderRadius: 18, borderWidth: 1, borderColor: G.line, backgroundColor: G.white, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14 }}>
        <ILText role="title" color={G.ink} style={{ flex: 1, fontFamily: IL_FONTS.display, fontSize: 19 }}>
          {title}
        </ILText>
        {givenParts ? null : (
        <Pressable
          onPress={() => shareBrandScript(parts)}
          accessibilityRole="button"
          accessibilityLabel="Download my script"
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 8 }}
        >
          <MaterialIcons name="file-download" size={20} color={G.dark} />
          <ILText role="label" color={G.dark} style={{ fontSize: 13 }}>
            Download
          </ILText>
        </Pressable>
        )}
        <Pressable onPress={restart} accessibilityRole="button" accessibilityLabel="Back to the start" hitSlop={8} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name="replay" size={20} color={G.meta} />
        </Pressable>
      </View>

      <Reanimated.ScrollView
        ref={ref}
        onScroll={onScroll}
        scrollEventThrottle={16}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        style={{ height: BOX_HEIGHT, marginTop: 4 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: BOX_HEIGHT * 0.6 }}
        onContentSizeChange={(_, h) => {
          maxY.value = Math.max(0, h - BOX_HEIGHT);
        }}
      >
        {parts.map((p, i) => (
          <View key={p.title} style={{ marginTop: i ? 14 : 4, paddingTop: i ? 12 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: G.line }}>
            <ILText role="label" color={G.cta} style={[af, { fontSize: 12 }]}>
              {p.title}
            </ILText>
            {p.lines.map((t, k) => (
              <ILText key={k} role="body" color={G.ink} style={{ fontSize: 17, lineHeight: 26, marginTop: 6 }}>
                {t}
              </ILText>
            ))}
          </View>
        ))}
      </Reanimated.ScrollView>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: G.line, backgroundColor: '#FAF9F2' }}>
        <Pressable
          onPress={togglePlay}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Pause the script' : 'Scroll the script'}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: G.dark }}
        >
          <MaterialIcons name={isPlaying ? 'pause' : 'play-arrow'} size={20} color="#FFFFFF" />
          <ILText role="label" color="#FFFFFF">
            {isPlaying ? 'Pause' : 'Scroll'}
          </ILText>
        </Pressable>
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 4 }}>
          {SPEEDS.map((s) => (
            <Pressable
              key={s}
              onPress={() => pickSpeed(s)}
              accessibilityRole="button"
              accessibilityLabel={`Speed ${s} times`}
              accessibilityState={{ selected: speedLabel === s }}
              style={{ minWidth: 44, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: speedLabel === s ? G.pink : 'transparent' }}
            >
              <ILText role="label" color={speedLabel === s ? G.cta : G.meta} style={{ fontSize: 13 }}>
                {`${s}x`}
              </ILText>
            </Pressable>
          ))}
        </View>
      </View>

      <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, lineHeight: 18, paddingHorizontal: 16, paddingBottom: 14, backgroundColor: '#FAF9F2' }}>
        {help}
      </ILText>
    </View>
  );
}
