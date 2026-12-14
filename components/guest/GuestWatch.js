import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Linking, ScrollView, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, { Easing, FadeIn, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import PracticeVideo, { YOUTUBE_BAR_H } from '../program/PracticeVideo';
import StoryScene, { EDGE } from './StoryScene';
import { TONES } from './storyTones';
import { useHasMasterclass } from './MasterclassTicket';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G, af } from '../../constants/guestTheme';
import { bookMasterclass } from '../../constants/masterclassOffer';
import { useRegistrationPayment } from '../../hooks/useRegistrationPayment';
import { getWatchMeta } from '../../constants/watchMeta';
import { useMasterclassOffer } from '../../hooks/useMasterclassOffer';
import { GUEST_KINDS } from '../../constants/cms';
import { guestMediaList } from '../../utils/guestMedia';
import { WOMEN } from '../../screens/guest/womenStories';

const SLOW_MS = 7000; // no picture by now: offer YouTube

/** What is playing, its colour and drawing, and what comes after it. */
function programmeOf({ videoUrl, assetKey, title, sub }) {
  const told = WOMEN.filter((w) => w.videoUrl);
  const w = told.findIndex((x) => x.videoUrl === videoUrl);
  if (videoUrl && w >= 0) {
    const who = told[w];
    const n = told[(w + 1) % told.length];
    return {
      who,
      label: 'Her story',
      tone: TONES[WOMEN.indexOf(who) % TONES.length],
      scene: who.topics[0],
      next: { img: n.photo || n.cut?.img, title: n.after, by: n.name, params: { videoUrl: n.videoUrl, title: n.after, sub: `${n.name} · ${n.role}` } },
    };
  }
  const rooms = [
    [guestMediaList(GUEST_KINDS.PODCAST), 'Iron Lady Speaks', TONES[1], 'presence', (x) => x.person],
    [guestMediaList(GUEST_KINDS.CSUITE), 'C-suite Speaks', TONES[0], 'board', (x) => x.who],
    [guestMediaList(GUEST_KINDS.COMMUNITY), 'Community video', TONES[2], 'brand', (x) => x.meta],
  ];
  for (const [items, label, tone, scene, by] of rooms) {
    const i = items.findIndex((x) => assetKey && x.assetKey === assetKey);
    if (i >= 0) {
      const n = items[(i + 1) % items.length];
      return { label, tone, scene, next: { img: n.img, title: n.title, by: (by(n) || '').split(' · ')[0], params: { assetKey: n.assetKey, title: n.title, sub: by(n) } } };
    }
  }
  return { label: 'Iron Lady', tone: TONES[0], scene: /board|graduat/i.test(`${title} ${sub}`) ? 'board' : 'start', next: null };
}

/**
 * A guest's video page: the same page as a woman's story, with the video where her picture was.
 * The video stands on a coloured wall; what it is about is written below, on its drawing.
 */
export default function GuestWatch({ navigation, params, uri, poster }) {
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduced = useReducedMotion();
  const hasSeat = useHasMasterclass();
  const offer = useMasterclassOffer();
  const pay = useRegistrationPayment();
  const { who, label, tone, scene, next } = useMemo(() => programmeOf(params), [params]);
  const takeaways = useMemo(() => getWatchMeta(params).takeaways, [params]);
  // Enrolled learners open videos here from a program page: the class is not offered to them.
  const guest = navigation.getState?.()?.routeNames?.includes('GuestStories');
  const scroller = useRef(null);
  const playing = useRef(false);
  const [slow, setSlow] = useState(false);
  const [tall, setTall] = useState(H); // the whole page, so the drawing reaches its end
  const beat = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    playing.current = false;
    setSlow(false);
    scroller.current?.scrollTo?.({ y: 0, animated: false });
    beat.value = reduced ? 1 : 0;
    if (!reduced) beat.value = withTiming(1, { duration: 1700, easing: Easing.linear });
    const t = setTimeout(() => !playing.current && setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, [uri, reduced, beat]);
  const onProgress = () => {
    if (playing.current) return;
    playing.current = true;
    setSlow(false);
  };

  const youtube = /youtu\.?be/.test(uri || '') ? uri : null;
  const vw = Math.min(W - 28, 640);
  const top = Math.max(insets.top, 10);
  const stage = top + 56 + Math.round((vw * 9) / 16) + 12 + (youtube ? YOUTUBE_BAR_H : 0) + (slow && youtube ? 52 : 0) + EDGE + 10;
  const wallInk = tone.backInk || tone.ink;
  const onPink = tone.ink === G.ink;
  const [name, ...rest] = (params.sub || '').split(' · ');

  return (
    <View style={{ flex: 1, backgroundColor: tone.bg }}>
      <StatusBar style={wallInk === '#FFFFFF' ? 'light' : 'dark'} />
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: H * 0.3, backgroundColor: tone.back }} />
      <ScrollView ref={scroller} onContentSizeChange={(_, h) => setTall(Math.round(h))} showsVerticalScrollIndicator={false} contentContainerStyle={{ minHeight: H, paddingBottom: Math.max(insets.bottom, 14) + 8 }}>
        <View style={{ height: stage, backgroundColor: tone.back }} />
        <StoryScene key={uri} scene={scene} tone={tone} beat={beat} width={W} height={Math.max(H, tall) - stage + EDGE} style={{ top: stage - EDGE }} />

        <View style={{ position: 'absolute', top, left: 0, right: 0, alignItems: 'center' }}>
          <View style={{ width: '100%', height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
            <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back" style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
              <MaterialIcons name="arrow-back" size={25} color={wallInk} />
            </Pressable>
            <ILText role="label" color={wallInk} style={{ fontSize: 16, lineHeight: 22 }}>
              {label}
            </ILText>
          </View>
          <View style={{ width: vw }}>
            {uri ? (
              <PracticeVideo key={uri} uri={uri} poster={poster} autoPlay onProgress={onProgress} trackKey={params.assetKey || uri} />
            ) : (
              <ILText role="body" color={wallInk} align="center" style={{ marginTop: 60, fontSize: 16, lineHeight: 23 }}>
                This video is not ready yet. Try the next one below.
              </ILText>
            )}
          </View>
          {slow && youtube ? (
            <Reanimated.View entering={reduced ? undefined : FadeIn.duration(250)}>
              <Pressable
                onPress={() => Linking.openURL(youtube).catch(() => {})}
                accessibilityRole="link"
                style={{ marginTop: 10, minHeight: 46, paddingHorizontal: 18, borderRadius: 23, backgroundColor: G.ink, flexDirection: 'row', alignItems: 'center' }}
              >
                <MaterialIcons name="open-in-new" size={18} color="#FFFFFF" />
                <ILText role="label" color="#FFFFFF" style={{ marginLeft: 8, fontSize: 16, lineHeight: 20 }}>
                  Not starting? Open it on YouTube
                </ILText>
              </Pressable>
            </Reanimated.View>
          ) : null}
        </View>

        <View style={{ flex: 1, paddingHorizontal: 20 }}>
          {who ? (
            <>
              <View style={{ alignSelf: 'flex-start', maxWidth: W - 64, marginTop: -6, paddingHorizontal: 16, paddingVertical: 11, backgroundColor: '#FFFDF7', borderRadius: 10, transform: [{ rotateZ: '-1.8deg' }] }}>
                <ILText role="body" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 18, lineHeight: 25 }}>
                  {who.before}
                </ILText>
              </View>
              {who.big ? (
                <ILText role="title" color={tone.big} numberOfLines={1} maxFontSizeMultiplier={1} style={[af, { marginTop: 8, fontFamily: IL_FONTS.displayBold, fontSize: 74, lineHeight: 96, letterSpacing: -2.4 }]}>
                  {who.big}
                </ILText>
              ) : null}
            </>
          ) : null}
          <ILText
            role="title"
            color={tone.ink}
            accessibilityRole="header"
            maxFontSizeMultiplier={1.15}
            style={{ marginTop: who ? (who.big ? 0 : 20) : 6, fontFamily: IL_FONTS.displayBold, fontSize: who?.big ? (W < 380 ? 20 : W < 400 ? 23 : 25) : 31, lineHeight: who?.big ? (W < 380 ? 27 : 32) : 39, letterSpacing: -0.5 }}
          >
            {who ? who.after : params.title}
          </ILText>
          <ILText role="label" color={tone.ink} style={{ marginTop: 14, fontSize: 16, lineHeight: 22 }}>
            {who ? who.name : name}
          </ILText>
          <ILText role="bodySm" color={tone.ink} style={{ fontSize: 14, lineHeight: 20 }}>
            {who ? who.role : rest.join(', ')}
          </ILText>
          {who?.about ? (
            <ILText role="body" color={tone.ink} style={{ marginTop: 14, fontSize: 16, lineHeight: 24 }}>
              {who.about}
            </ILText>
          ) : null}
          {takeaways.length ? (
            <View style={{ marginTop: 16 }}>
              {takeaways.map((line) => (
                <View key={line} style={{ flexDirection: 'row', paddingVertical: 9 }}>
                  <MaterialIcons name="check" size={22} color={tone.big} />
                  <ILText role="body" color={tone.ink} style={{ flex: 1, marginLeft: 10, fontSize: 16, lineHeight: 23 }}>
                    {line}
                  </ILText>
                </View>
              ))}
            </View>
          ) : null}

          <View style={{ flex: 1, minHeight: 24 }} />
          {next ? (
            <Pressable
              onPress={() => navigation.setParams({ videoUrl: undefined, assetKey: undefined, poster: undefined, img: undefined, ...next.params, autoPlay: true })}
              accessibilityRole="button"
              accessibilityLabel={`Play next: ${next.title}. ${next.by}`}
              style={{ minHeight: 88, borderRadius: 22, backgroundColor: '#FFFDF7', padding: 10, flexDirection: 'row', alignItems: 'center' }}
            >
              <View style={{ width: who ? 68 : 108, height: 68, borderRadius: 14, overflow: 'hidden', backgroundColor: '#D5D8D6' }}>
                {next.img ? <Image source={next.img} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : null}
              </View>
              <View style={{ flex: 1, marginLeft: 13 }}>
                <ILText role="bodySm" color={G.body} numberOfLines={1} style={{ fontSize: 14, lineHeight: 19 }}>
                  Next, {next.by}
                </ILText>
                <ILText role="label" color={G.ink} numberOfLines={3} style={{ marginTop: 1, fontSize: 16, lineHeight: 21 }}>
                  {next.title}
                </ILText>
              </View>
              <MaterialIcons name="play-arrow" size={30} color="#D3151C" />
            </Pressable>
          ) : null}
          {guest && !hasSeat ? (
            <Pressable
              onPress={() => (offer.inApp ? pay.start('mc') : bookMasterclass('watch', offer.url))}
              disabled={pay.paying}
              accessibilityRole="button"
              style={{ marginTop: 12, minHeight: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: onPink ? '#D3151C' : 'transparent', borderWidth: onPink ? 0 : 1.5, borderColor: '#FFFFFF' }}
            >
              <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
                Your turn. Two evenings, {offer.price}
              </ILText>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
      {pay.overlays}
    </View>
  );
}
