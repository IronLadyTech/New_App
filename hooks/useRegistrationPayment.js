import React, { useRef, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import RazorpayCheckoutModal from '../components/RazorpayCheckoutModal';
import RegistrationDoneView, { OPEN_PROGRAM } from '../components/payment/RegistrationDoneView';
import { IL_BRAND, IL_FONTS } from '../constants/ironLadyBrand';
import { getGuestIdentity } from '../services/appGuest';
import { saveRegistration } from '../services/registrations';
import { flushUsage, usageTap } from '../services/appUsage';
import { refreshMyAccess } from '../services/functions';
import {
  createRegistrationOrder,
  isWebCheckout,
  openRazorpayInBrowser,
  verifyRegistrationPayment,
} from '../services/razorpay';
import { showAlert } from '../utils/showAlert';

/**
 * Registration fee through Razorpay, in the app: Masterclass ₹129, LEP ₹2,999, MBW ₹8,999,
 * 100 Board Members ₹10,000. The server sets the amount, confirms the payment and moves her
 * Zoho Lead to "<Program> Enrolled" (Lead Source App). A guest pays with the mobile she
 * verified; a signed-in learner pays as herself. Render `overlays` once in the screen.
 */
export function useRegistrationPayment() {
  const { user, isGuest, openProgramFromGuest } = useAuth();
  const [paying, setPaying] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const [done, setDone] = useState(null);
  const ctx = useRef({ programId: null, phone: null, amount: 0 });

  const onPaymentSuccess = async ({ orderId, paymentId, signature }) => {
    setCheckout(null);
    if (!orderId || !paymentId || !signature) {
      showAlert('Payment incomplete', 'Razorpay did not return a confirmed payment. Failed or cancelled attempts are not charged.');
      return;
    }
    setPaying(true);
    let res;
    try {
      res = await verifyRegistrationPayment({ orderId, paymentId, signature, phone: ctx.current.phone });
    } catch (err) {
      setPaying(false);
      showAlert(
        'Payment not confirmed',
        err.message || 'We could not confirm this payment. If money was debited, contact Iron Lady with your UPI reference.'
      );
      return;
    }
    if (user && !isGuest) refreshMyAccess().catch(() => {});
    const reg = {
      programId: res?.programId || ctx.current.programId,
      paymentId,
      orderId,
      amountPaise: Number(res?.amountPaise) || ctx.current.amount,
      paidAt: res?.paidAt || new Date().toISOString(),
      testMode: Boolean(res?.testMode),
      ...(res?.mc ? { mc: res.mc } : {}),
    };
    await saveRegistration(reg);
    flushUsage();
    setPaying(false);
    // Let the checkout window finish closing first: a second window opened while the first
    // is still sliding away does not show on some phones.
    setTimeout(() => setDone({ reg, fresh: true }), 450);
  };

  const start = async (programId) => {
    if (paying) return;
    usageTap(`book.${programId}`);
    setPaying(true);
    try {
      const phone = isGuest || !user ? (await getGuestIdentity()).phone : null;
      if ((isGuest || !user) && !phone) {
        showAlert('Verify your number first', 'Sign in with your mobile number, then you can register here.');
        return;
      }
      const session = await createRegistrationOrder(programId, phone);
      ctx.current = { programId, phone, amount: Number(session.amount) || 0 };
      if (isWebCheckout) {
        setPaying(false);
        await onPaymentSuccess(await openRazorpayInBrowser(session));
        return;
      }
      setCheckout(session);
    } catch (e) {
      if (e.message !== 'Payment cancelled') showAlert('Payment unavailable', e.message);
    } finally {
      setPaying(false);
    }
  };

  const finish = () => setDone(null);
  /** Open a saved registration again (links and receipt). */
  const show = (reg) => reg && setDone({ reg, fresh: false });

  /** A guest registered for a program: close this, then sign-in opens the program's screens. */
  const openProgram = async () => {
    const { phone } = await getGuestIdentity();
    setDone(null);
    // The window closes first; leaving the guest app under an open window can freeze iPhones.
    setTimeout(() => openProgramFromGuest(phone), 450);
  };
  const guestProgram = (isGuest || !user) && Boolean(OPEN_PROGRAM[done?.reg?.programId]);

  const overlays = (
    <>
      <RazorpayCheckoutModal
        visible={Boolean(checkout)}
        checkout={checkout}
        onSuccess={onPaymentSuccess}
        onDismiss={() => setCheckout(null)}
        onError={(err) => {
          setCheckout(null);
          showAlert('Payment failed', err.message);
        }}
      />
      <Modal visible={paying && !done && !checkout} transparent animationType="fade">
        <View style={styles.busy}>
          <ActivityIndicator size="large" color={IL_BRAND.white} />
          <Text style={styles.busyText}>One moment…</Text>
        </View>
      </Modal>
      <Modal visible={Boolean(done)} animationType="slide" onRequestClose={finish}>
        {done ? <RegistrationDoneView reg={done.reg} fresh={done.fresh} onClose={finish} onOpenProgram={guestProgram ? openProgram : undefined} /> : null}
      </Modal>
    </>
  );

  return { start, show, paying, overlays };
}

const styles = StyleSheet.create({
  busy: {
    flex: 1,
    backgroundColor: 'rgba(12, 53, 53, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  busyText: {
    marginTop: 16,
    fontSize: 16,
    fontFamily: IL_FONTS.semibold,
    color: IL_BRAND.white,
    textAlign: 'center',
  },
});
