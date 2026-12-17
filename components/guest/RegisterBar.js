import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import Reanimated, {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { usageTap } from '../../services/appUsage';
import { useBlockEntered } from '../il/RevealScroll';
import { useHasMasterclass } from './MasterclassTicket';
import { registrationFee } from './ProgramPosters';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G, af } from '../../constants/guestTheme';
import { bookMasterclass } from '../../constants/masterclassOffer';
import { SUPPORT_CONTACTS } from '../../constants/supportContacts';
import { useAuth } from '../../context/AuthContext';
import { useMasterclassOffer, useRegistrationLive } from '../../hooks/useMasterclassOffer';
import { useRegistrationPayment } from '../../hooks/useRegistrationPayment';
import { useRegistration } from '../../services/registrations';

/** How much of the ticket must be up before the bar leaves: by then its own price is coming in. */
const TICKET_UP = 240;

/** Wraps a page's ticket and tells the bar (through `up`, a shared value) that it has been reached. */
export function TicketSpot({ up, children }) {
  const entered = useBlockEntered();
  useAnimatedReaction(
    () => Boolean(entered && entered.value > TICKET_UP),
    (now, was) => {
      if (up && now !== was) up.value = now;
    }
  );
  return <View>{children}</View>;
}

/**
 * The price and the register button, held at the bottom of a guest's program page from the first
 * screen: the full ticket ends the page, and not everyone scrolls that far. It slides away when
 * the ticket comes up (`up`), and is gone for a woman who has already registered.
 */
export default function RegisterBar({ id, up }) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { user, isGuest } = useAuth();
  const booked = useRegistration(id, Boolean(user && !isGuest));
  const hasSeat = useHasMasterclass();
  const offer = useMasterclassOffer();
  const live = useRegistrationLive();
  const pay = useRegistrationPayment();
  const [away, setAway] = useState(false);

  useAnimatedReaction(
    () => up.value,
    (now, was) => {
      if (now !== was) runOnJS(setAway)(now);
    }
  );
  const slide = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: withTiming(up.value ? 180 : 0, {
          duration: reduced ? 0 : up.value ? 200 : 280,
          easing: Easing.out(Easing.cubic),
        }),
      },
    ],
  }));

  const mc = id === 'mc';
  const price = mc ? offer.price : registrationFee(id);
  const call = !mc && !live;
  const label = call ? 'Call to Book' : 'Book Your Seat';
  const go = () => {
    if (mc) return offer.inApp ? pay.start('mc') : bookMasterclass('masterclass', offer.url);
    if (call) usageTap('call');
    if (call) return Linking.openURL(`tel:${SUPPORT_CONTACTS[0].tel}`).catch(() => {});
    return pay.start(id);
  };
  const registered = Boolean(booked) || (mc && hasSeat);

  return (
    <>
      {registered ? null : (
        <Reanimated.View
          pointerEvents={away ? 'none' : 'auto'}
          accessibilityElementsHidden={away}
          importantForAccessibility={away ? 'no-hide-descendants' : 'auto'}
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              paddingTop: 12,
              paddingHorizontal: 20,
              paddingBottom: Math.max(insets.bottom, 12),
              backgroundColor: '#FFFDF7',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              flexDirection: 'row',
              alignItems: 'center',
              shadowColor: G.ink,
              shadowOpacity: 0.16,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: -4 },
              elevation: 14,
            },
            slide,
          ]}
        >
          <View style={{ flex: 1, marginRight: 12 }} accessible accessibilityLabel={`${mc ? offer.starts : 'Your seat for'}, ${price}`}>
            <ILText role="bodySm" color={G.body} numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontSize: 14, lineHeight: 18 }}>
              {mc ? offer.starts : 'Your seat for'}
            </ILText>
            <ILText role="title" color={G.ink} maxFontSizeMultiplier={1.1} style={[af, { fontFamily: IL_FONTS.displayBold, fontSize: 26, lineHeight: 34, letterSpacing: -0.6 }]}>
              {price}
            </ILText>
          </View>
          <Pressable
            onPress={go}
            disabled={pay.paying}
            accessibilityRole="button"
            accessibilityState={{ busy: pay.paying }}
            accessibilityLabel={`${label}, ${price}`}
            style={{
              minHeight: 54,
              borderRadius: 27,
              paddingHorizontal: 22,
              backgroundColor: '#D3151C',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {call ? <MaterialIcons name="call" size={18} color="#FFFFFF" style={{ marginRight: 8 }} /> : null}
            <ILText role="label" color="#FFFFFF" maxFontSizeMultiplier={1.15} style={{ fontSize: 16, lineHeight: 21 }}>
              {label}
            </ILText>
            {call ? null : <MaterialIcons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />}
          </Pressable>
        </Reanimated.View>
      )}
      {pay.overlays}
    </>
  );
}
