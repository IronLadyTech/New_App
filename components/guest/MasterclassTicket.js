import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Reanimated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { useBlockEntered } from '../il/RevealScroll';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G, af } from '../../constants/guestTheme';
import { bookMasterclass } from '../../constants/masterclassOffer';
import { useMasterclassOffer } from '../../hooks/useMasterclassOffer';
import { getGuestIdentity } from '../../services/appGuest';
import { useRegistrationPayment } from '../../hooks/useRegistrationPayment';
import { useAuth } from '../../context/AuthContext';
import { useRegistration } from '../../services/registrations';
import { masterclassEvenings } from '../../constants/masterclassOffer';
import { MasterclassJoining } from '../payment/RegistrationDoneView';

/** True for a guest who already holds a Masterclass seat: she is never sold it again. */
export function useHasMasterclass() {
  const booked = useRegistration('mc');
  const [has, setHas] = useState(false);
  useEffect(() => {
    let alive = true;
    getGuestIdentity().then(({ tier }) => alive && setHas(tier === 'mc'));
    return () => {
      alive = false;
    };
  }, []);
  return has || Boolean(booked);
}

/** Her booked Masterclass: both evenings, WhatsApp group, Zoom links and the receipt. */
function BookedMasterclass({ reg, onReceipt, style }) {
  const ev = masterclassEvenings(reg.mc);
  return (
    <View style={[{ backgroundColor: '#FFFDF7', borderRadius: 24, padding: 20 }, style]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <ILText role="label" color={G.ink} style={{ fontSize: 14 }}>
          Iron Lady Masterclass
        </ILText>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialIcons name="verified" size={16} color="#1B7A4A" />
          <ILText role="label" color="#1B7A4A" style={{ marginLeft: 4, fontSize: 14 }}>
            Seat booked
          </ILText>
        </View>
      </View>
      <ILText
        role="title"
        color={G.ink}
        accessibilityRole="header"
        style={{ marginTop: 10, marginBottom: 14, fontFamily: IL_FONTS.displayBold, fontSize: 26, lineHeight: 34, letterSpacing: -0.5 }}
      >
        {ev ? `You’re in. See you on ${ev.first.day} ${ev.first.date} ${ev.first.month}.` : 'You’re in.'}
      </ILText>
      <MasterclassJoining mc={reg.mc} />
      <Pressable onPress={onReceipt} accessibilityRole="button" style={{ marginTop: 10, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
        <ILText role="label" color={G.cta} style={{ fontSize: 15 }}>
          View receipt
        </ILText>
      </Pressable>
    </View>
  );
}

/**
 * A program learner who also booked a Masterclass: its dates, Zoom links and WhatsApp group on
 * her program home until the second evening is over. Nothing when she did not book one.
 */
export function LearnerMasterclassCard({ style }) {
  const { user, isGuest } = useAuth();
  const booked = useRegistration('mc', Boolean(user && !isGuest));
  const pay = useRegistrationPayment();
  const ev = booked ? masterclassEvenings(booked.mc) : null;
  if (!ev || ev.over()) return null;
  return (
    <View style={style}>
      <BookedMasterclass reg={booked} onReceipt={() => pay.show(booked)} />
      {pay.overlays}
    </View>
  );
}

function Evening({ d, n }) {
  return (
    <View style={{ flex: 1 }}>
      <ILText role="bodySm" color={G.meta} style={{ fontSize: 14 }}>
        Evening {n}
      </ILText>
      <ILText
        role="title"
        color={G.ink}
        maxFontSizeMultiplier={1.1}
        style={{ marginTop: 2, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 31 }}
      >
        {d.day} {d.date} {d.month}
      </ILText>
      <ILText role="bodySm" color={G.body} style={{ marginTop: 2, fontSize: 14 }}>
        {d.time}
      </ILText>
    </View>
  );
}

/**
 * The Masterclass as a real ticket: two dated evenings and a ₹129 stub that tears open as she
 * scrolls to it. When Zoho has a batch open for admission she pays ₹129 right here (and that
 * batch's date goes on her Lead); otherwise the button opens Iron Lady's booking page.
 * `notch` is the colour behind the ticket; `from` tells the booking page which screen she came from.
 */
export default function MasterclassTicket({ from = 'home', title = 'Your turn. Two evenings, live.', notch = G.page, brief = false, style }) {
  const entered = useBlockEntered();
  const reduced = useReducedMotion();
  const { user, isGuest } = useAuth();
  const booked = useRegistration('mc', Boolean(user && !isGuest));
  const has = useHasMasterclass();
  const next = useMasterclassOffer();
  const pay = useRegistrationPayment();
  const book = () => (next.inApp ? pay.start('mc') : bookMasterclass(from, next.url));
  const stub = useAnimatedStyle(() => {
    if (reduced || !entered) return {};
    const p = interpolate(entered.value, [330, 560], [0, 1], Extrapolation.CLAMP);
    return { transform: [{ translateY: p * 7 }, { rotateZ: `${p * -1.6}deg` }] };
  });
  if (booked) {
    const ev = masterclassEvenings(booked.mc);
    if (!ev || ev.over()) return null;
    return (
      <View style={style}>
        <BookedMasterclass reg={booked} onReceipt={() => pay.show(booked)} />
        {pay.overlays}
      </View>
    );
  }
  if (has) return null;

  const dot = { position: 'absolute', top: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: notch };
  return (
    <View style={style}>
      <View style={{ backgroundColor: '#FFFDF7', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 22 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <ILText role="label" color={G.ink} style={{ fontSize: 14 }}>
            Iron Lady Masterclass
          </ILText>
          <ILText role="label" color={G.cta} style={{ fontSize: 14 }}>
            {next.starts}
          </ILText>
        </View>
        <ILText
          role="title"
          color={G.ink}
          accessibilityRole="header"
          style={{ marginTop: 10, fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 36, letterSpacing: -0.6 }}
        >
          {title}
        </ILText>
        {brief ? null : (
          <ILText role="body" color={G.body} style={{ marginTop: 8, fontSize: 16, lineHeight: 22 }}>
            Set a goal that excites you, find what you stand for, pitch yourself and ask for your worth.
          </ILText>
        )}
        <View style={{ flexDirection: 'row', marginTop: 18 }}>
          <Evening d={next.first} n={1} />
          <Evening d={next.second} n={2} />
        </View>
      </View>
      <Reanimated.View style={[{ transformOrigin: 'left top' }, stub]}>
        <View
          style={{
            backgroundColor: G.cta,
            borderBottomLeftRadius: 24,
            borderBottomRightRadius: 24,
            padding: 20,
            paddingTop: 22,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View accessible accessibilityLabel={next.was ? `${next.price}, was ${next.was}` : next.price}>
              <ILText
                role="title"
                color="#FFFFFF"
                maxFontSizeMultiplier={1}
                style={[af, { fontFamily: IL_FONTS.displayBold, fontSize: 40, lineHeight: 54, letterSpacing: -1.4 }]}
              >
                {next.price}
              </ILText>
              {next.was ? (
                <ILText role="bodySm" color="#FFFFFF" style={{ fontSize: 14, textDecorationLine: 'line-through' }}>
                  {next.was}
                </ILText>
              ) : null}
            </View>
            <Pressable
              onPress={book}
              disabled={pay.paying}
              accessibilityRole="button"
              accessibilityState={{ busy: pay.paying }}
              accessibilityLabel={
                next.inApp
                  ? `Book my Masterclass seat. Pay ${next.price}`
                  : `Book my Masterclass seat for ${next.price}. Opens the booking page`
              }
              style={{
                minHeight: 54,
                paddingHorizontal: 22,
                borderRadius: 27,
                backgroundColor: '#FFFFFF',
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 21 }}>
                Book my seat
              </ILText>
              <MaterialIcons name="arrow-forward" size={18} color={G.ink} style={{ marginLeft: 8 }} />
            </Pressable>
          </View>
          <ILText role="bodySm" color="#FFFFFF" style={{ marginTop: 14, fontSize: 14, lineHeight: 19 }}>
            Attend both evenings. If it didn’t help, email within 24 hours for a full refund.
          </ILText>
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 18, right: 18, borderTopWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.7)' }} />
          <View pointerEvents="none" style={[dot, { left: -11 }]} />
          <View pointerEvents="none" style={[dot, { right: -11 }]} />
        </View>
      </Reanimated.View>
      {pay.overlays}
    </View>
  );
}
