import React from 'react';
import { Linking, View } from 'react-native';
import Reanimated, { Extrapolation, interpolate, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { usageTap } from '../../services/appUsage';
import { useBlockEntered } from '../il/RevealScroll';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G, af } from '../../constants/guestTheme';
import { SUPPORT_CONTACTS } from '../../constants/supportContacts';
import { registrationFee } from './ProgramPosters';
import { useRegistrationPayment } from '../../hooks/useRegistrationPayment';
import { useRegistrationLive } from '../../hooks/useMasterclassOffer';
import { useAuth } from '../../context/AuthContext';
import { useRegistration } from '../../services/registrations';
import { OPEN_PROGRAM } from '../payment/RegistrationDoneView';

const TICKETS = {
  lep: { name: 'Leadership Essentials Program', title: 'Take Your Place in the Next Batch.', facts: [['One month', 'live and online'], ['Every Saturday', 'a new batch starts']] },
  '100bm': { name: '100 Board Members', title: 'Pull Up Your Chair.', facts: [['Six months', 'fully online'], ['Saturdays', '9:00 AM to 12:30 PM']] },
  mbw: { name: 'Master of Business Warfare', title: 'Make Your Opening Move.', facts: [['One year', 'four quarters'], ['A small circle', 'of senior women']] },
};

/**
 * The program's own ticket: what it is, when, and what it costs to register. It ends the page.
 * She can pay the registration fee here (Razorpay; her Zoho Lead moves to "<Program> Enrolled"),
 * or call the team first.
 */
export default function ProgramTicket({ id, notch = G.page, style }) {
  const t = TICKETS[id];
  const who = SUPPORT_CONTACTS[0];
  const pay = useRegistrationPayment();
  const live = useRegistrationLive();
  const { user, isGuest } = useAuth();
  const booked = useRegistration(id, Boolean(user && !isGuest));
  const fee = registrationFee(id);
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const stub = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    const p = interpolate(entered.value, [330, 560], [0, 1], Extrapolation.CLAMP);
    return { transform: [{ translateY: p * 7 }, { rotateZ: `${p * -1.6}deg` }] };
  });
  const dot = { position: 'absolute', top: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: notch };
  return (
    <View style={style}>
      <View style={{ backgroundColor: '#FFFDF7', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 22 }}>
        <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 20 }}>
          {t.name}
        </ILText>
        <ILText role="title" color={G.ink} accessibilityRole="header" style={{ marginTop: 8, fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 37, letterSpacing: -0.6 }}>
          {t.title}
        </ILText>
        <View style={{ flexDirection: 'row', marginTop: 16 }}>
          {t.facts.map(([a, b]) => (
            <View key={a} style={{ flex: 1, paddingRight: 8 }}>
              <ILText role="title" color={G.ink} maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 18, lineHeight: 26 }}>
                {a}
              </ILText>
              <ILText role="bodySm" color={G.body} style={{ marginTop: 1, fontSize: 14, lineHeight: 19 }}>
                {b}
              </ILText>
            </View>
          ))}
        </View>
      </View>
      <Reanimated.View style={[{ transformOrigin: 'left top' }, stub]}>
        <View style={{ backgroundColor: '#D3151C', borderBottomLeftRadius: 24, borderBottomRightRadius: 24, padding: 20, paddingTop: 20 }}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 22 }}>
                Book Your Seat
              </ILText>
              <ILText role="title" color="#FFFFFF" maxFontSizeMultiplier={1} style={[af, { fontFamily: IL_FONTS.displayBold, fontSize: 40, lineHeight: 50, letterSpacing: -1.2 }]}>
                {fee}
              </ILText>
            </View>
            {booked ? (
              <>
              <View style={{ marginTop: 12, minHeight: 54, paddingHorizontal: 20, borderRadius: 27, backgroundColor: 'rgba(255,255,255,0.16)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <MaterialIcons name="verified" size={20} color="#FFFFFF" />
                <ILText role="label" color="#FFFFFF" maxFontSizeMultiplier={1.15} style={{ marginLeft: 8, fontSize: 16, lineHeight: 21 }}>
                  Your Seat Is Booked
                </ILText>
              </View>
              <Pressable
                onPress={() => pay.show(booked)}
                accessibilityRole="button"
                style={{ marginTop: 10, minHeight: 48, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 24, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.85)', flexDirection: 'row', alignItems: 'center' }}
              >
                <MaterialIcons name={isGuest ? 'arrow-forward' : 'receipt-long'} size={18} color="#FFFFFF" />
                <ILText role="label" color="#FFFFFF" maxFontSizeMultiplier={1.15} style={{ marginLeft: 8, flexShrink: 1, fontSize: 16, lineHeight: 21 }}>
                  {isGuest ? OPEN_PROGRAM[id] : 'View receipt'}
                </ILText>
              </Pressable>
              </>
            ) : live ? (
              <>
              <Pressable
                onPress={() => pay.start(id)}
                disabled={pay.paying}
                accessibilityRole="button"
                accessibilityState={{ busy: pay.paying }}
                accessibilityLabel={`Pay ${fee} and book your seat in the ${t.name}`}
                style={{ marginTop: 12, minHeight: 54, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 27, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center' }}
              >
                <ILText role="label" color={G.ink} maxFontSizeMultiplier={1.15} style={{ fontSize: 16, lineHeight: 21 }}>
                  Pay {fee}, Book My Seat
                </ILText>
                <MaterialIcons name="arrow-forward" size={18} color={G.ink} style={{ marginLeft: 8 }} />
              </Pressable>
              <Pressable
                onPress={() => (usageTap('call'), Linking.openURL(`tel:${who.tel}`).catch(() => {}))}
                accessibilityRole="button"
                accessibilityLabel={`Any queries? Calls ${who.name}`}
                style={{ marginTop: 10, minHeight: 48, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 24, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.85)', flexDirection: 'row', alignItems: 'center' }}
              >
                <MaterialIcons name="call" size={18} color="#FFFFFF" />
                <ILText role="label" color="#FFFFFF" maxFontSizeMultiplier={1.15} style={{ marginLeft: 8, fontSize: 16, lineHeight: 21 }}>
                  Any Queries? Call Us
                </ILText>
              </Pressable>
              </>
            ) : (
              <Pressable
                onPress={() => (usageTap('call'), Linking.openURL(`tel:${who.tel}`).catch(() => {}))}
                accessibilityRole="button"
                accessibilityLabel={`Call to book your seat for ${fee}. Calls ${who.name}`}
                style={{ marginTop: 12, minHeight: 54, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 27, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center' }}
              >
                <MaterialIcons name="call" size={18} color={G.ink} />
                <ILText role="label" color={G.ink} maxFontSizeMultiplier={1.15} style={{ marginLeft: 8, fontSize: 16, lineHeight: 21 }}>
                  Call to Book
                </ILText>
              </Pressable>
            )}
          </View>
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 18, right: 18, borderTopWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.7)' }} />
          <View pointerEvents="none" style={[dot, { left: -11 }]} />
          <View pointerEvents="none" style={[dot, { right: -11 }]} />
        </View>
      </Reanimated.View>
      {pay.overlays}
    </View>
  );
}
