import React from 'react';
import { ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import ILText from '../../components/il/ILText';
import { GuestPageBar } from '../../components/il/GuestTabBar';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { EpisodeCard, TalkCard } from '../../components/guest/MediaCards';
import { GUEST_KINDS } from '../../constants/cms';
import { G } from '../../constants/guestTheme';
import { useGuestMedia } from '../../hooks/useGuestCms';
import { GuestBackBar } from '../guest/GuestBits';
import { Page } from './LepBits';
import { useLepNav } from './useLepNav';

/** "See all": every podcast episode, or every C-suite talk, one clear card under another. */
export default function LepEngageMediaListScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const nav = useLepNav();
  const podcast = route.params?.kind === 'podcast';
  const guest = Boolean(route.params?.guest);
  const items = useGuestMedia(podcast ? GUEST_KINDS.PODCAST : GUEST_KINDS.CSUITE);
  const open = (item) =>
    nav.goWatch({ assetKey: item.assetKey, title: item.title, sub: item.person || item.who, ...(guest ? { guest: true } : {}) });

  return (
    <Page>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8) }}>
        <GuestBackBar
          title={podcast ? 'Iron Lady Speaks' : 'C-suite talks'}
          sub={podcast ? `Podcast, ${items.length} episodes` : `${items.length} short videos`}
          onBack={() => navigation.goBack()}
        />
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 8) + 20 }}
      >
        <ILText role="body" color={G.body} style={{ fontSize: 16, lineHeight: 23 }}>
          {podcast ? 'Long conversations with people who made the leap.' : 'One leader, one idea, a few minutes each.'}
        </ILText>
        {items.map((item, i) => (
          <View key={item.assetKey} style={{ marginTop: i ? 24 : 18 }}>
            {podcast ? <EpisodeCard item={item} onPress={() => open(item)} /> : <TalkCard item={item} index={i} onPress={() => open(item)} />}
          </View>
        ))}
        {podcast ? (
          <ILText role="bodySm" color={G.body} style={{ marginTop: 28, fontSize: 14, lineHeight: 20 }}>
            Also on Apple Podcasts, Amazon Music and iHeart.
          </ILText>
        ) : null}
      </ScrollView>
      {/* Members open this inside a tab, which has its bar; a guest's page lies over the tabs. */}
      {guest ? <GuestPageBar navigation={navigation} active="Engage" /> : null}
    </Page>
  );
}
