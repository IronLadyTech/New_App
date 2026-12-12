import React, { useState } from 'react';
import { Image, Linking, Modal, StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Pressable from './Press';
import ILText from './ILText';
import StretchBarFab, { STRETCH_FAB } from './StretchBarFab';
import { LIQUID_TAB_PILL_STACK } from './LiquidTabBar';
import { G, af } from '../../constants/guestTheme';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { TourTarget, replayTour } from './Tour';
import { SUPPORT_CONTACTS } from '../../constants/supportContacts';

const CUTOUT = require('../../assets/il/il-guide-cutout.png');
const FACE = require('../../assets/il/il-guide-face.jpg');
// The picture is her pink circle with her head above it; the circle leaves a red rim in the button.
const FIGURE = STRETCH_FAB - 6;
const FIGURE_RATIO = 484 / 420;

/**
 * The guide in her pink circle, her head rising above its top edge. One steady size.
 */
function GuideFigure() {
  return (
    <View style={styles.column}>
      <Image source={CUTOUT} style={styles.figure} resizeMode="contain" accessible={false} />
    </View>
  );
}

function callNumber(tel) {
  Linking.openURL(`tel:${tel}`).catch(() => {});
}

/** Home: "Need help?" — the IL Guide opens two people to call (course, fees). */
export default function HelpGuideFab() {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const bottom = Math.max(insets.bottom, 8) + LIQUID_TAB_PILL_STACK + 22;

  return (
    <>
      {/* The button at rest, for the tour to point at (it stretches while it plays). */}
      <TourTarget name="fab.help" pointerEvents="none" style={{ position: 'absolute', right: 16, bottom, width: STRETCH_FAB, height: STRETCH_FAB }} />
      <StretchBarFab
        title="Need help?"
        sub="Course or fee support"
        chip="Call us"
        // Plays once ever on this phone, the first time she sees Home. Playing on every visit
        // to Home was distracting; after that it rests as the round button until tapped.
        plays={1}
        playOnceKey="il_help_fab_played_v1"
        leader={<GuideFigure />}
        bottom={bottom}
        paused={open}
        onPress={() => setOpen(true)}
        accessibilityLabel="Need help? Call course or fee support"
      />
      <Modal
        visible={open}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable
            onPress={() => setOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close help"
            pressFeedback={false}
            style={styles.backdrop}
          />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) + 14 }]}>
            <View style={styles.head}>
              <Image source={FACE} style={styles.face} accessible={false} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 25 }}>
                  How can we help?
                </ILText>
                <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, marginTop: 2 }}>
                  Pick one and your phone will open the call.
                </ILText>
              </View>
              <Pressable
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={8}
                style={styles.close}
              >
                <MaterialIcons name="close" size={22} color={G.ink} />
              </Pressable>
            </View>

            {SUPPORT_CONTACTS.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => {
                  setOpen(false);
                  callNumber(c.tel);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${c.title}. Call ${c.name}, ${c.display}`}
                style={styles.row}
              >
                <View style={styles.rowIcon}>
                  <MaterialIcons name={c.icon} size={20} color={G.dark} />
                </View>
                <View style={{ flex: 1, marginHorizontal: 12 }}>
                  <ILText role="label" color={G.ink} style={[af, { fontSize: 15 }]}>
                    {c.title}
                  </ILText>
                  <ILText role="bodySm" color={G.meta} numberOfLines={1} style={{ fontSize: 13, marginTop: 2 }}>
                    {`${c.name} · ${c.display}`}
                  </ILText>
                </View>
                <View style={styles.call}>
                  <MaterialIcons name="call" size={16} color="#FFFFFF" />
                  <ILText role="label" color="#FFFFFF" style={[af, { fontSize: 13, marginLeft: 6 }]}>
                    Call
                  </ILText>
                </View>
              </Pressable>
            ))}
            <Pressable
              onPress={() => {
                setOpen(false);
                setTimeout(replayTour, 450); // once the sheet has gone down
              }}
              accessibilityRole="button"
              accessibilityLabel="Show me around the app"
              style={styles.row}
            >
              <View style={styles.rowIcon}>
                <MaterialIcons name="explore" size={20} color={G.dark} />
              </View>
              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <ILText role="label" color={G.ink} style={[af, { fontSize: 15 }]}>
                  Show me around
                </ILText>
                <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, marginTop: 2 }}>
                  A short tour of this page
                </ILText>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={G.meta} />
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  column: {
    width: STRETCH_FAB,
    height: STRETCH_FAB + 30,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  figure: {
    width: FIGURE,
    height: FIGURE * FIGURE_RATIO,
    marginBottom: 3,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(17,55,68,0.45)',
  },
  sheet: {
    backgroundColor: G.page,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  face: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: G.pink,
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 68,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: G.line,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 10,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(17,55,68,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: G.cta,
  },
});
