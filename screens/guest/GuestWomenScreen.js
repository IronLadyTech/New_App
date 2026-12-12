import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Pressable from '../../components/il/Press';
import ILText from '../../components/il/ILText';
import { useHasMasterclass } from '../../components/guest/MasterclassTicket';
import WomenWall from '../../components/guest/WomenWall';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { bookMasterclass } from '../../constants/masterclassOffer';
import { useMasterclassOffer } from '../../hooks/useMasterclassOffer';
import { ChessPath, FloatingBar, HeroProvider, HeroTop, useBackBarPad, useHeroBar } from '../../components/il/ChessHero';
import { GuestBackBar } from './GuestBits';
import { useGuestActions } from './useGuestActions';
import { STORY_TOPICS, topicById, womenFor } from './womenStories';

const TOPICS = [{ id: 'all', title: 'Everyone' }, ...STORY_TOPICS];

/** Every Iron Lady woman whose story we can show, by what she was stuck with. */
export default function GuestWomenScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { width: screen } = useWindowDimensions();
  const W = Math.min(screen, 620);
  const { goStories, goProgram } = useGuestActions();
  const hasSeat = useHasMasterclass();
  const offer = useMasterclassOffer();
  const own = route?.params?.topic && route.params.topic !== 'all' ? route.params.topic : null;
  const [topic, setTopic] = useState(own || 'all');
  const women = useMemo(() => womenFor(topic), [topic]);
  const topics = useMemo(() => {
    const t = own && own.startsWith('p:') ? topicById(own) : null;
    return t ? [TOPICS[0], t, ...TOPICS.slice(1)] : TOPICS;
  }, [own]);
  // A learner's app opens the same wall, without the Masterclass.
  const member = route?.name === 'LepWomen';
  const openWoman = useCallback(
    (w) => (member ? navigation.navigate('LepStories', { topic, startId: w.id }) : goStories(topic, w.id)),
    [goStories, member, navigation, topic]
  );

  const pad = useBackBarPad();
  const { past, onHero, onScroll } = useHeroBar(pad);
  const header = (
    <HeroProvider pad={pad} onHero={onHero}>
      <HeroTop color={G.dark}>
        <View style={{ paddingHorizontal: 20, paddingTop: 12, minHeight: 112 }}>
          <ILText role="display" color="#FFFFFF" accessibilityRole="header" style={{ fontFamily: IL_FONTS.displayBold, fontSize: screen < 380 ? 28 : 34, lineHeight: screen < 380 ? 36 : 43, letterSpacing: -0.8 }}>
            {women.length === 1 ? 'One woman. One story.' : `${women.length} women. ${women.length} stories.`}
          </ILText>
          <ILText role="body" color="#FFFFFF" style={{ marginTop: 6, fontSize: 16, lineHeight: 23 }}>
            {topicById(topic)?.thought || 'Each one began where you are now. Tap any of them.'}
          </ILText>
        </View>
        <ChessPath piece="queen" step={0} style={{ marginTop: 4 }} />
      </HeroTop>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 18, paddingBottom: 14 }} style={{ flexGrow: 0 }}>
        {topics.map((t) => {
          const on = t.id === topic;
          return (
            <Pressable
              key={t.id}
              onPress={() => setTopic(t.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{ minHeight: 44, marginRight: 8, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', borderWidth: 1.5, borderColor: on ? G.ink : G.dash, backgroundColor: on ? G.ink : 'transparent' }}
            >
              <ILText role="label" color={on ? '#FFFFFF' : G.ink} maxFontSizeMultiplier={1.15} style={{ fontSize: 16, lineHeight: 20 }}>
                {t.title}
              </ILText>
            </Pressable>
          );
        })}
      </ScrollView>
    </HeroProvider>
  );
  const footer = (
    <View style={{ paddingHorizontal: 20, paddingTop: 36, paddingBottom: 12 }}>
      <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 37, letterSpacing: -0.6 }}>
        The next story is yours.
      </ILText>
      {member ? null : (
      <Pressable
        onPress={() => (hasSeat ? goProgram('lep') : bookMasterclass('women', offer.url))}
        accessibilityRole="button"
        style={{ marginTop: 18, minHeight: 56, borderRadius: 28, backgroundColor: '#D3151C', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
      >
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 22 }}>
          {hasSeat ? 'See your next step' : `Begin with two evenings, ${offer.price}`}
        </ILText>
        <MaterialIcons name="arrow-forward" size={19} color="#FFFFFF" style={{ marginLeft: 8 }} />
      </Pressable>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: G.page, alignItems: 'center' }}>
      <StatusBar style={past ? 'dark' : 'light'} />
      <WomenWall women={women} W={W} header={header} footer={footer} onOpen={openWoman} bottom={Math.max(insets.bottom, 16)} onScroll={onScroll} />
      <FloatingBar past={past}>
        <GuestBackBar title="Iron Lady women" sub="Their stories, in their words" onBack={() => navigation.goBack()} />
      </FloatingBar>
    </View>
  );
}
