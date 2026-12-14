import React, { useRef, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import RazorpayCheckoutModal from '../components/RazorpayCheckoutModal';
import PaymentSuccessView from '../components/payment/PaymentSuccessView';
import { IL_BRAND, IL_FONTS } from '../constants/ironLadyBrand';
import { getGuestIdentity } from '../services/appGuest';
import { refreshMyAccess } from '../services/functions';
import {
  createRegistrationOrder,
  isWebCheckout,
  openRazorpayInBrowser,
  verifyRegistrationPayment,
} from '../services/razorpay';
import { showAlert } from '../utils/showAlert';

const TITLE = {
  mc: 'Masterclass',
  lep: 'Leadership Essentials Program',
  mbw: 'Master of Business Warfare',
  '100bm': '100 Board Members',
};

const NEXT = {
  mc: 'Your Masterclass details will reach you on WhatsApp.',
  lep: 'The Iron Lady team will call you to pick your batch.',
  mbw: 'The Iron Lady team will call you about your cohort.',
  '100bm': 'The Iron Lady team will call you about your cohort.',
};

/**
 * Registration fee through Razorpay, in the app: Masterclass ₹129, LEP ₹2,999, MBW ₹8,999,
 * 100 Board Members ₹10,000. The server sets the amount, confirms the payment and moves her
 * Zoho Lead to "<Program> Enrolled" (Lead Source App). A guest pays with the mobile she
 * verified; a signed-in learner pays as herself. Render `overlays` once in the screen.
 */
export function useRegistrationPayment() {
  const { user, isGuest } = useAuth();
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
    try {
      await verifyRegistrationPayment({ orderId, paymentId, signature, phone: ctx.current.phone });
    } catch (err) {
      setPaying(false);
      showAlert(
        'Payment not confirmed',
        err.message || 'We could not confirm this payment. If money was debited, contact Iron Lady with your UPI reference.'
      );
      return;
    }
    if (user && !isGuest) refreshMyAccess().catch(() => {});
    setPaying(false);
    setDone({ programId: ctx.current.programId, amountRupees: ctx.current.amount / 100, reference: paymentId });
  };

  const start = async (programId) => {
    if (paying) return;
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
      <Modal visible={Boolean(done)} animationType="fade" onRequestClose={finish}>
        {done ? (
          <PaymentSuccessView
            amountLabel={`₹ ${Number(done.amountRupees).toLocaleString('en-IN')}`}
            programTitle={TITLE[done.programId] || 'Iron Lady'}
            reference={done.reference}
            statusChip="Registered · your seat is booked"
            nextLabel={NEXT[done.programId] || 'The Iron Lady team will be in touch.'}
            onNext={finish}
            onReceipt={null}
          />
        ) : null}
      </Modal>
    </>
  );

  return { start, paying, overlays };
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
