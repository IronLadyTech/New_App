import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Linking, Platform, Pressable as TapZone, ScrollView, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, {
  Easing,
  Extrapolation,
  FadeIn,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Pressable from '../../components/il/Press';
import ILText from '../../components/il/ILText';
import MasterclassTicket, { useHasMasterclass } from '../../components/guest/MasterclassTicket';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G, af } from '../../constants/guestTheme';
import { bookMasterclass } from '../../constants/masterclassOffer';
import { useMasterclassOffer } from '../../hooks/useMasterclassOffer';
import { TONES } from '../../components/guest/storyTones';
import StoryScene, { EDGE } from '../../components/guest/StoryScene';
import { useGuestActions } from './useGuestActions';
import { WOMEN, firstName, topicById, womenFor } from './womenStories';

const ROUND = 6; // stories before "your turn"
const HOLD_MS = 9000; // time to read one story
const ROOMY = 820; // a screen this tall shows her few lines under the result; a shorter one opens them

/**
 * Women's stories the way she already reads them every day, like a status: full screen, tap for
 * the next, hold to pause. Where she was comes first; what she did rises in a moment later. After
 * every six it is her turn: the Masterclass ticket.
 */
export default function GuestStoriesScreen({ navigation, route }) {
  const topicId = route?.params?.topic || 'all';
  const topic = topicById(topicId);
  const women = useMemo(() => womenFor(topicId), [topicId]);
  const rounds = useMemo(() => {
    const out = [];
    for (let i = 0; i < women.length; i += ROUND) out.push(women.slice(i, i + ROUND));
    // Never leave one or two women alone in a last round.
    if (out.length > 1 && out[out.length - 1].length < 3) out[out.length - 2].push(...out.pop());
    return out;
  }, [women]);

  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const hasSeat = useHasMasterclass();
  // A learner's app shows the same stories, without the Masterclass.
  const member = route?.name === 'LepStories';
  const { goWatch, goProgram } = useGuestActions();
  const offer = useMasterclassOffer();
  // From the wall of women: open at the one she tapped.
  const startId = route?.params?.startId;
  const [at, setAt] = useState(() => {
    for (let k = 0; startId && k < rounds.length; k += 1) {
      const i = rounds[k].findIndex((w) => w.id === startId);
      if (i >= 0) return { round: k, i };
    }
    return { round: 0, i: 0 };
  });
  const [held, setHeld] = useState(false);
  const [reader, setReader] = useState(false);
  const [about, setAbout] = useState(false); // her few lines in place of the result (short screens)
  const bar = useSharedValue(0);
  const beat = useSharedValue(0);

  const round = rounds[at.round];
  const turn = at.i >= round.length; // her turn: the ticket
  const who = turn ? null : round[at.i];
  const lastRound = at.round === rounds.length - 1;
  const roomy = H >= ROOMY;
  // She picked this woman from the wall: stay on her until she moves on herself.
  const picked = !!who && who.id === startId;
  const auto = !reduced && !reader && !picked;

  useEffect(() => {
    if (Platform.OS === 'web') return undefined; // browsers always answer "yes" here
    let alive = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((on) => alive && setReader(!!on))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const next = useCallback(() => setAt((s) => (s.i < rounds[s.round].length ? { ...s, i: s.i + 1 } : s)), [rounds]);
  const back = () =>
    setAt((s) => {
      if (s.i > 0) return { ...s, i: s.i - 1 };
      return s.round > 0 ? { round: s.round - 1, i: rounds[s.round - 1].length - 1 } : s;
    });

  useEffect(() => setAbout(false), [at]);

  // A new story: start its bar and its before/after beat from zero.
  useEffect(() => {
    bar.value = 0;
    beat.value = reduced ? 1 : 0;
    if (!reduced) beat.value = withTiming(1, { duration: 1900, easing: Easing.linear });
  }, [at, reduced, bar, beat]);

  // The bar runs while she watches; holding, leaving the screen or a screen reader stops it.
  useEffect(() => {
    if (turn) return undefined;
    if (!auto) {
      bar.value = 1;
      return undefined;
    }
    if (held || about || !focused) {
      cancelAnimation(bar);
      return undefined;
    }
    bar.value = withTiming(1, { duration: HOLD_MS * (1 - bar.value), easing: Easing.linear }, (done) => {
      if (done) runOnJS(next)();
    });
    return () => cancelAnimation(bar);
  }, [at, held, about, focused, auto, turn, next, bar]);

  // Next photos ready before she taps.
  const upcoming = turn ? null : round[at.i + 1];

  // A hold is for reading: letting go after it must not also jump to the next story.
  const pressedAt = useRef(0);
  const zone = (go) => ({
    onPressIn: () => {
      pressedAt.current = Date.now();
      setHeld(true);
    },
    onPressOut: () => setHeld(false),
    onPress: () => {
      // A screen reader's tap has no press-in, so 0 counts as a tap too.
      const since = pressedAt.current ? Date.now() - pressedAt.current : 0;
      pressedAt.current = 0;
      if (since < 350) go();
    },
  });

  const n = at.round * ROUND + at.i;
  const tone = turn ? { bg: G.dark, ink: '#FFFFFF' } : TONES[WOMEN.indexOf(who) % TONES.length];
  // What the bar and the close button sit on: her photo, or the wall behind her.
  const topInk = !who || (who.photo && !who.cut) ? '#FFFFFF' : tone.backInk || tone.ink;
  const small = H < 720;
  const lightBar = topInk === '#FFFFFF';

  return (
    <View style={{ flex: 1, backgroundColor: tone.bg }}>
      <StatusBar style={lightBar ? 'light' : 'dark'} />
      {who ? <Story key={who.id} who={who} tone={tone} beat={beat} small={small} roomy={roomy} about={about} n={n} /> : null}
      {who ? (
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
          <TapZone {...zone(back)} accessibilityRole="button" accessibilityLabel="Previous story" style={{ flex: 1 }} />
          <TapZone {...zone(next)} accessibilityRole="button" accessibilityLabel="Next story" style={{ flex: 2 }} />
        </View>
      ) : null}
      {upcoming && (upcoming.photo || upcoming.cut) ? (
        <Image source={upcoming.cut?.img || upcoming.photo} style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} />
      ) : null}

      {/* Progress, topic and close */}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: Math.max(insets.top, 10), left: 0, right: 0 }}>
        <View style={{ flexDirection: 'row', paddingHorizontal: 12 }}>
          {round.map((w, k) => (
            <Segment key={w.id} state={k < at.i ? 'done' : k === at.i ? 'now' : 'later'} bar={bar} ink={topInk} />
          ))}
        </View>
        <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8 }}>
          <View pointerEvents="none" style={{ flex: 1 }}>
            <ILText role="label" color={topInk} numberOfLines={1} style={{ fontSize: 14 }}>
              {topic ? topic.title : 'Iron Lady women'}
            </ILText>
          </View>
          <Pressable
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Close stories"
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <MaterialIcons name="close" size={26} color={topInk} />
          </Pressable>
        </View>
      </View>

      {who ? (
        <View
          pointerEvents="box-none"
          style={{ position: 'absolute', left: 20, right: 20, bottom: Math.max(insets.bottom, 14) + 4, flexDirection: 'row' }}
        >
          {who.videoUrl ? (
            <Pressable
              onPress={() =>
                goWatch({ videoUrl: who.videoUrl, title: who.after, sub: `${who.name} · ${who.role}`, autoPlay: true })
              }
              accessibilityRole="button"
              accessibilityLabel={`Watch ${who.name} tell it, ${who.time}`}
              style={{
                minHeight: 54,
                borderRadius: 27,
                paddingHorizontal: 18,
                marginRight: 10,
                borderWidth: 1.5,
                borderColor: tone.ink,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <MaterialIcons name="play-arrow" size={22} color={tone.ink} />
              <ILText role="label" color={tone.ink} style={{ marginLeft: 4, fontSize: 16 }}>
                {who.time}
              </ILText>
            </Pressable>
          ) : null}
          {roomy ? null : (
            <Round
              icon={about ? 'undo' : 'person'}
              label={about ? 'Back to her result' : `More about ${who.name}`}
              ink={tone.ink}
              onPress={() => setAbout((v) => !v)}
            />
          )}
          {who.linkedin && (roomy || about) ? (
            <Round icon="link" label={`See ${who.name} on LinkedIn`} ink={tone.ink} onPress={() => Linking.openURL(who.linkedin).catch(() => {})} />
          ) : null}
          <Pressable
            onPress={() => (member ? next() : hasSeat ? goProgram('lep') : bookMasterclass('stories', offer.url))}
            accessibilityRole="button"
            style={{
              flex: 1,
              minHeight: 54,
              borderRadius: 27,
              paddingHorizontal: 16,
              backgroundColor: '#FFFFFF',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ILText role="label" color={G.ink} numberOfLines={1} style={{ fontSize: 16, lineHeight: 20 }}>
              {member ? 'Next story' : hasSeat ? 'See your next step' : W < 400 && who.videoUrl && (!roomy || who.linkedin) ? `Join · ${offer.price}` : `Join the class · ${offer.price}`}
            </ILText>
          </Pressable>
        </View>
      ) : (
        <YourTurn
          insets={insets}
          hasSeat={hasSeat}
          member={member}
          onClose={() => navigation.goBack()}
          more={!lastRound}
          onMore={() => setAt(lastRound ? { round: 0, i: 0 } : { round: at.round + 1, i: 0 })}
          onLep={() => goProgram('lep')}
        />
      )}
    </View>
  );
}

function Round({ icon, label, ink, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: 54, height: 54, borderRadius: 27, marginRight: 10, borderWidth: 1.5, borderColor: ink, alignItems: 'center', justifyContent: 'center' }}
    >
      {icon === 'link' ? (
        <ILText role="label" color={ink} maxFontSizeMultiplier={1} style={{ fontSize: 22, lineHeight: 26 }}>
          in
        </ILText>
      ) : (
        <MaterialIcons name={icon} size={24} color={ink} />
      )}
    </Pressable>
  );
}

function Segment({ state, bar, ink }) {
  const run = useAnimatedStyle(() => ({ transform: [{ scaleX: state === 'done' ? 1 : state === 'now' ? bar.value : 0 }] }), [state]);
  return (
    <View style={{ flex: 1, height: 3, borderRadius: 2, marginHorizontal: 3, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: ink, opacity: 0.35 }} />
      <Reanimated.View style={[{ flex: 1, backgroundColor: ink, transformOrigin: 'left center' }, run]} />
    </View>
  );
}

function Story({ who, tone, beat, small, roomy, about, n }) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const artH = Math.round(H * (small ? 0.4 : 0.43));
  const bigSize = who.big ? Math.round(Math.min(W * 0.36, (W * 1.45) / Math.max(3, who.big.length)) * (roomy ? 0.82 : 1)) : 0;

  const photo = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(beat.value, [0, 1], [1.1, 1], Extrapolation.CLAMP) }],
  }));
  const after = useAnimatedStyle(() => {
    const p = interpolate(beat.value, [0.42, 0.7], [0, 1], Extrapolation.CLAMP);
    const e = 1 - (1 - p) * (1 - p);
    return { opacity: e, transform: [{ translateY: (1 - e) * 34 }] };
  });
  const big = useAnimatedStyle(() => {
    const p = interpolate(beat.value, [0.42, 0.72], [0, 1], Extrapolation.CLAMP);
    const e = 1 - (1 - p) * (1 - p) * (1 - p);
    return { opacity: e, transform: [{ translateY: (1 - e) * 60 }] };
  });

  const cutH = who.cut ? Math.min(artH * 0.8, (W * 0.96) / who.cut.ratio) : 0;
  // "Before" is a paper note laid over the edge of her photo; it slips aside when the result lands.
  const note = useAnimatedStyle(() => {
    const p = interpolate(beat.value, [0.42, 0.62], [0, 1], Extrapolation.CLAMP);
    return { transform: [{ translateX: -6 * p }, { rotateZ: `${-1.2 - 1.6 * p}deg` }] };
  });
  return (
    <View style={{ flex: 1, backgroundColor: tone.back }} accessible accessibilityLabel={`${who.name}, ${who.role}. Before: ${who.before}. After: ${who.after}`}>
      <View style={{ height: artH, overflow: 'hidden' }}>
        {who.cut ? (
          <Reanimated.View style={[{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', transformOrigin: 'center bottom' }, photo]}>
            <Image source={who.cut.img} style={{ height: cutH, width: cutH * who.cut.ratio }} resizeMode="contain" />
          </Reanimated.View>
        ) : who.photo ? (
          <>
            <Reanimated.View style={[{ flex: 1 }, photo]}>
              <Image source={who.photo} style={{ width: W, height: Math.max(artH, W) }} resizeMode="cover" />
            </Reanimated.View>
            <LinearGradient
              colors={['rgba(10,32,40,0.88)', 'rgba(10,32,40,0.55)', 'rgba(10,32,40,0)']}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 96 }}
            />
          </>
        ) : (
          // No photo on the website: her first name stands in for her.
          <Reanimated.View style={[{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 20 }, photo]}>
            <ILText
              role="title"
              color={tone.backInk || tone.ink === G.ink ? '#C8161D' : G.pink}
              numberOfLines={1}
              maxFontSizeMultiplier={1}
              style={[af, { marginBottom: EDGE - 10, fontFamily: IL_FONTS.displayBold, fontSize: Math.min(92, (W * 1.5) / firstName(who.name).length), lineHeight: 120, letterSpacing: -2 }]}
            >
              {firstName(who.name)}
            </ILText>
          </Reanimated.View>
        )}
      </View>
      <StoryScene
        scene={who.topics[n % who.topics.length]}
        tone={tone}
        beat={beat}
        width={W}
        height={H - artH + EDGE}
        style={{ top: artH - EDGE }}
      />
      <View style={{ flex: 1, paddingHorizontal: 20 }}>
        <Reanimated.View
          style={[
            {
              alignSelf: 'flex-start',
              maxWidth: W - 64,
              marginTop: small ? -30 : -34,
              paddingHorizontal: 16,
              paddingVertical: small ? 9 : 12,
              backgroundColor: '#FFFDF7',
              borderRadius: 10,
              shadowColor: '#000',
              shadowOpacity: 0.22,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 5 },
              elevation: 5,
            },
            note,
          ]}
        >
          <ILText
            role="body"
            color={G.ink}
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: small ? 17 : 19, lineHeight: small ? 23 : 26 }}
          >
            {who.before}
          </ILText>
        </Reanimated.View>
        {about ? (
          <Reanimated.View entering={FadeIn.duration(220)} style={{ marginTop: small ? 12 : 18 }}>
            <ILText role="title" color={tone.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 31 }}>
              {who.name}
            </ILText>
            <ILText role="bodySm" color={tone.ink} style={{ fontSize: 14, lineHeight: 19 }}>
              {who.role}
            </ILText>
            <ILText role="body" color={tone.ink} maxFontSizeMultiplier={1.1} style={{ marginTop: 10, fontSize: 16, lineHeight: 23 }}>
              {who.about}
            </ILText>
          </Reanimated.View>
        ) : (
          <>
            {who.big ? (
              <View style={{ overflow: 'hidden', marginTop: small ? 4 : 12 }}>
                <Reanimated.View style={big}>
                  <ILText
                    role="title"
                    color={tone.big}
                    numberOfLines={1}
                    maxFontSizeMultiplier={1}
                    style={[af, { fontFamily: IL_FONTS.displayBold, fontSize: bigSize * (small ? 0.72 : 0.86), lineHeight: bigSize * (small ? 0.9 : 1.08), letterSpacing: -bigSize * 0.035 }]}
                  >
                    {who.big}
                  </ILText>
                </Reanimated.View>
              </View>
            ) : null}
            <Reanimated.View style={after}>
              <ILText
                role="title"
                color={tone.ink}
                maxFontSizeMultiplier={1.1}
                style={{
                  marginTop: who.big ? 2 : small ? 14 : 24,
                  fontFamily: IL_FONTS.displayBold,
                  fontSize: who.big ? (small ? 21 : W < 400 ? 23 : 25) : small ? 27 : 33,
                  lineHeight: who.big ? (small ? 27 : 32) : small ? 34 : 41,
                  letterSpacing: -0.5,
                }}
              >
                {who.after}
              </ILText>
              <ILText role="label" color={tone.ink} style={{ marginTop: small ? 10 : 14, fontSize: 16, lineHeight: 20 }}>
                {who.name}
              </ILText>
              <ILText role="bodySm" color={tone.ink} style={{ fontSize: 14, lineHeight: 19 }}>
                {who.role}
                {who.mc ? '. Started with the Masterclass' : ''}
              </ILText>
              {roomy && who.about ? (
                <ILText role="body" color={tone.ink} maxFontSizeMultiplier={1.1} style={{ marginTop: 10, fontSize: 16, lineHeight: 21 }}>
                  {who.about}
                </ILText>
              ) : null}
            </Reanimated.View>
          </>
        )}
      </View>
    </View>
  );
}

function YourTurn({ insets, hasSeat, member, onClose, more, onMore, onLep }) {
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={{ marginTop: Math.max(insets.top, 10) + 52 }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 14) }}
    >
      {member || hasSeat ? (
        <View>
          <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 34, lineHeight: 44 }}>
            {member ? 'The next story is yours.' : 'You have begun. Keep going.'}
          </ILText>
          <Pressable
            onPress={member ? onClose : onLep}
            accessibilityRole="button"
            style={{ marginTop: 20, minHeight: 54, borderRadius: 27, backgroundColor: G.cta, alignItems: 'center', justifyContent: 'center' }}
          >
            <ILText role="label" color="#FFFFFF" style={{ fontSize: 16 }}>
              {member ? 'Back to my program' : 'See the next program'}
            </ILText>
          </Pressable>
        </View>
      ) : (
        <MasterclassTicket from="stories" title="Now it’s your turn." notch={G.dark} brief />
      )}
      <Pressable
        onPress={onMore}
        accessibilityRole="button"
        style={{ marginTop: 12, minHeight: 52, alignItems: 'center', justifyContent: 'center' }}
      >
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 16 }}>
          {more ? 'More women’s stories' : 'Watch again'}
        </ILText>
      </Pressable>
      <ILText role="bodySm" color="rgba(255,255,255,0.8)" align="center" style={{ fontSize: 14, lineHeight: 18 }}>
        These are the women’s own results. Many went on to longer Iron Lady programs. Yours will depend on you.
      </ILText>
    </ScrollView>
  );
}
