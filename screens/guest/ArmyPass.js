import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, View, useWindowDimensions } from 'react-native';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { RollingNumber, useScreenSeen } from '../../components/guest/HomeMotion';
import { cachedGuestPassNo, fetchGuestPassNo } from '../../services/appGuest';
import { useGuestProfile } from '../../services/guestProfile';

/** 78001 → "78,001"; 100001 → "1,00,001" (Indian grouping). */
function formatPassNo(n) {
  const s = String(Math.round(n));
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

const PAPER = '#FFFDF7';
const STUB_W = 74;
// Phones shrink a long name to fit (adjustsFontSizeToFit); browsers cannot, so start smaller there.
const NAME = Platform.OS === 'web' ? 31 : 40;
const NOTCH = 22;

const STATS = [
  ['1,00,000+', 'Trained', G.ink],
  ['203+', 'At ₹1Cr+', G.cta],
  ['4.9★', 'Rating', G.ink],
];

function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return 'Still up,';
  if (h < 12) return 'Good morning,';
  if (h < 17) return 'Good afternoon,';
  return 'Good evening,';
}

function Notch({ edge }) {
  return (
    <View
      style={{
        position: 'absolute',
        right: STUB_W - NOTCH / 2,
        [edge]: -NOTCH / 2,
        width: NOTCH,
        height: NOTCH,
        borderRadius: NOTCH / 2,
        backgroundColor: G.page,
      }}
    />
  );
}

/**
 * Guest home opener: a paper pass to the Iron Lady Army with a coral tear-off stub.
 * Deliberately light, so it reads as an object on the page rather than a second header.
 * Her name comes from the "number not recognised" screen.
 */
export default function ArmyPass() {
  const name = useGuestProfile().first;
  const [passNo, setPassNo] = useState(null);
  const drop = useRef(new Animated.Value(0)).current;
  const seen = useScreenSeen();
  const small = useWindowDimensions().width < 350; // the narrowest phones: tighter, so nothing breaks
  const nameSize = small && Platform.OS === 'web' ? 25 : NAME;

  useEffect(() => {
    let alive = true;
    // Her own number: the saved one at once, then the server's (first visit, or a new phone).
    cachedGuestPassNo().then((n) => {
      if (alive && n) setPassNo(n);
      if (!n) fetchGuestPassNo().then((fresh) => alive && fresh && setPassNo(fresh));
    });
    return () => {
      alive = false;
    };
  }, []);

  // The pass drops in when the splash lifts, not underneath it.
  useEffect(() => {
    if (!seen) return;
    Animated.spring(drop, { toValue: 1, damping: 9, stiffness: 110, mass: 0.9, useNativeDriver: true }).start();
  }, [seen, drop]);

  return (
    <Animated.View
      style={{
        opacity: drop.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
        transform: [
          { translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-140, 0] }) },
          { rotate: drop.interpolate({ inputRange: [0, 1], outputRange: ['-16deg', '-1.5deg'] }) },
        ],
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          borderRadius: 22,
          backgroundColor: PAPER,
          borderWidth: 1,
          borderColor: G.line,
          ...(Platform.OS === 'web'
            ? { boxShadow: '0 18px 36px -14px rgba(17,55,68,0.35)' }
            : {
                shadowColor: '#113744',
                shadowOffset: { width: 0, height: 14 },
                shadowOpacity: 0.22,
                shadowRadius: 18,
                elevation: 8,
              }),
        }}
      >
        {/* Main part of the pass. */}
        <View style={{ flex: 1, paddingLeft: small ? 16 : 20, paddingRight: small ? 12 : 18, paddingTop: 18, paddingBottom: 16 }}>
          <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10, letterSpacing: 0.6 }]}>
            WELCOME TO THE IRON LADY ARMY
          </ILText>
          <ILText
            role="title"
            color={G.meta}
            style={{ marginTop: 14, fontFamily: IL_FONTS.displayBold, fontSize: 16, lineHeight: 22 }}
          >
            {greeting()}
          </ILText>
          <ILText
            role="display"
            color={G.ink}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: nameSize, lineHeight: 48, letterSpacing: -0.8 }}
          >
            {name || 'future leader'}
            <ILText role="display" color={G.cta} style={{ fontFamily: IL_FONTS.displayBold, fontSize: nameSize, lineHeight: 48 }}>
              .
            </ILText>
          </ILText>

          <View style={{ height: 1, backgroundColor: G.line, marginTop: 14, marginBottom: 12 }} />
          <View style={{ flexDirection: 'row' }}>
            {STATS.map(([n, l, c], i) => (
              <View key={l} style={{ flex: i ? 1 : 1.6, paddingLeft: i ? (small ? 5 : 7) : 0, borderLeftWidth: i ? 1 : 0, borderLeftColor: G.line }}>
                <RollingNumber value={n} size={small ? 13 : 15} color={c} font={IL_FONTS.displayBold} />
                <ILText role="bodySm" color={G.meta} numberOfLines={1} style={{ marginTop: 2, fontSize: small ? 11 : 12 }}>
                  {l}
                </ILText>
              </View>
            ))}
          </View>
        </View>

        {/* Perforation between the pass and its stub. */}
        <View style={{ width: 1, marginVertical: 14, borderLeftWidth: 1.5, borderStyle: 'dashed', borderColor: G.line }} />

        {/* Coral tear-off stub. */}
        <View
          style={{
            width: STUB_W,
            backgroundColor: G.cta,
            borderTopRightRadius: 21,
            borderBottomRightRadius: 21,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <View style={{ width: 170, alignItems: 'center', transform: [{ rotate: '-90deg' }] }}>
            <ILText role="eyebrow" color="rgba(255,255,255,0.75)" style={[af, { fontSize: 12, letterSpacing: 0.6 }]}>
              GUEST PASS
            </ILText>
            <ILText
              role="display"
              color="#FFFFFF"
              style={{ marginTop: 2, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 26 }}
            >
              {passNo ? `No. ${formatPassNo(passNo)}` : 'You’re in'}
            </ILText>
            <ILText role="bodySm" color="rgba(255,255,255,0.8)" style={{ fontSize: 12 }}>
              {passNo ? 'that’s you' : 'welcome'}
            </ILText>
          </View>
        </View>

        <Notch edge="top" />
        <Notch edge="bottom" />
      </View>
    </Animated.View>
  );
}
