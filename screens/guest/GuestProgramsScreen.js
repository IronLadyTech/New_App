import React from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Band, RevealScrollView } from '../../components/il/RevealScroll';
import ILText from '../../components/il/ILText';
import GuestHeader from '../../components/il/GuestHeader';
import { useGlassHeaderPad } from '../../components/il/GlassHeader';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import MasterclassTicket, { useHasMasterclass } from '../../components/guest/MasterclassTicket';
import PrincipleWall from '../../components/guest/PrincipleWall';
import ChallengePicture from '../../components/guest/ChallengePicture';
import ProgramPoster, { PROGRAM_LIST, registrationFee } from '../../components/guest/ProgramPosters';
import WhichProgram from '../../components/guest/WhichProgram';
import { useMasterclassOffer } from '../../hooks/useMasterclassOffer';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { FindCta, Page } from './GuestBits';
import { useGuestActions } from './useGuestActions';

const EVERY_PROGRAM = [
  ['groups', 'Women beside you', 'Your own batch, and one year of free community.'],
  ['play-circle-outline', 'Every lesson in the app', 'Watch again whenever you need it.'],
  ['favorite-border', 'Help with the fee', 'Scholarships are available. Just ask.'],
];

/** The longest program first, down to the first step. */
const POSTERS = [...PROGRAM_LIST].reverse();

/** The four programs as full posters, then help to choose one and a free way to begin. */
export default function GuestProgramsScreen() {
  const insets = useSafeAreaInsets();
  const headerPad = useGlassHeaderPad();
  const { findRegistration, goProgram, goWomen, goDrill, goChallenge } = useGuestActions();
  const offer = useMasterclassOffer();
  const hasSeat = useHasMasterclass();

  return (
    <Page>
      <StatusBar style="dark" />
      <GuestHeader floating />
      <RevealScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: headerPad + 18,
        }}
      >
        <Band first>
        <View>
          <ILText
            role="display"
            color={G.ink}
            accessibilityRole="header"
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: 34, lineHeight: 43, letterSpacing: -0.8 }}
          >
            Four programs. One is your next move.
          </ILText>
          <ILText role="body" color={G.body} style={{ marginTop: 8, fontSize: 16, lineHeight: 23 }}>
            From a full year down to two evenings. Tap one to look inside.
          </ILText>
        </View>
        </Band>

        {POSTERS.map((p) => {
          const mc = p.id === 'mc';
          return (
            <Band key={p.id} style={{ paddingTop: 0 }}>
            <ProgramPoster
              p={p}
              price={mc ? (hasSeat ? null : offer.price) : registrationFee(p.id)}
              priceLabel={mc ? (hasSeat ? 'Your seat is booked' : 'Both evenings') : 'Registration'}
              onOpen={goProgram}
              onWomen={(id) => goWomen(`p:${id}`)}
            />
            </Band>
          );
        })}

        <Band look="pink">
          <WhichProgram bare onOpen={goProgram} hasSeat={hasSeat} />
        </Band>

        <Band>
          <ChallengePicture onOpen={goChallenge} />
        </Band>

        <Band look="dark">
          <PrincipleWall light onTry={() => goDrill('pitch')} onLep={() => goProgram('lep')} />
        </Band>

        {hasSeat ? null : (
          <Band>
            <MasterclassTicket from="programs" title="Start with two evenings." />
          </Band>
        )}

        <Band>
        <View>
          <ILText
            role="title"
            color={G.ink}
            accessibilityRole="header"
            style={{ marginBottom: 4, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 31, letterSpacing: -0.4 }}
          >
            In every program
          </ILText>
          {EVERY_PROGRAM.map(([icon, t, s], i) => (
            <View key={t} style={{ flexDirection: 'row', paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: G.dash }}>
              <MaterialIcons name={icon} size={26} color="#C8161D" />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 22 }}>
                  {t}
                </ILText>
                <ILText role="bodySm" color={G.body} style={{ marginTop: 1, fontSize: 14, lineHeight: 20 }}>
                  {s}
                </ILText>
              </View>
            </View>
          ))}
        </View>
        </Band>

        <Band last style={{ paddingTop: 0, paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 8) + 8 }}>
        <FindCta
          title="Already joined?"
          body="Find your registration, and your own batch, lessons and tasks open up."
          onPress={findRegistration}
        />
        </Band>
      </RevealScrollView>
    </Page>
  );
}
