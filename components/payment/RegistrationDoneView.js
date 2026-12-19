import React from 'react';
import { Linking, ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { usageTap } from '../../services/appUsage';
import { IL_BRAND, IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { masterclassEvenings } from '../../constants/masterclassOffer';

const GREEN = '#1B7A4A';
const GREEN_SOFT = 'rgba(27,122,74,0.12)';
const WHATSAPP = '#128C4B';

export const REGISTRATION_TITLES = {
  mc: 'Iron Lady Leadership Masterclass',
  lep: 'Leadership Essentials Program',
  mbw: 'Master of Business Warfare',
  '100bm': '100 Board Members',
};

/** Programs with their own screens in the app once she is registered. */
export const OPEN_PROGRAM = { lep: 'Open my Leadership Essentials Program', mbw: 'Open my C-Suite League program', '100bm': 'Open my 100 Board Members program' };

const NEXT_OPEN = 'Your program is ready in the app. Open it with a one-time code sent to your mobile number.';

const NEXT = {
  lep: 'The Iron Lady team will call you to pick your batch.',
  mbw: 'The Iron Lady team will call you about your cohort.',
  '100bm': 'The Iron Lady team will call you about your cohort.',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "14 Dec 2026, 10:05 PM" in India time. */
function paidOn(iso) {
  const t = Date.parse(iso || '');
  if (!Number.isFinite(t)) return '';
  const d = new Date(t + 330 * 60000);
  const h = d.getUTCHours();
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

const rupees = (paise) => `₹${Math.round(Number(paise || 0) / 100).toLocaleString('en-IN')}`;

function receiptLines(reg) {
  return [
    ['Paid to', 'Iron Lady'],
    ['For', `${REGISTRATION_TITLES[reg.programId] || 'Iron Lady'} registration`],
    ['Amount', rupees(reg.amountPaise)],
    ['Date', paidOn(reg.paidAt)],
    ['Payment ID', reg.paymentId],
    ['Order ID', reg.orderId],
  ].filter(([, v]) => v);
}

function shareReceipt(reg) {
  usageTap('share');
  const lines = receiptLines(reg).map(([k, v]) => `${k}: ${v}`);
  if (reg.testMode) lines.push('Test payment: no money was charged.');
  Share.share({ message: `Iron Lady payment receipt\n\n${lines.join('\n')}` }).catch(() => {});
}

function LinkButton({ icon, label, hint, url, solid, tap }) {
  return (
    <Pressable
      onPress={() => {
        usageTap(tap);
        Linking.openURL(url).catch(() => {});
      }}
      accessibilityRole="button"
      accessibilityLabel={hint ? `${label}. ${hint}` : label}
      style={[styles.link, solid ? styles.linkSolid : styles.linkOutline]}
    >
      {icon}
      <View style={{ flex: 1, marginLeft: 12 }}>
        <ILText role="label" color={solid ? '#FFFFFF' : G.ink} style={{ fontSize: 16, lineHeight: 21 }}>
          {label}
        </ILText>
        {hint ? (
          <ILText role="bodySm" color={solid ? 'rgba(255,255,255,0.9)' : G.meta} style={{ marginTop: 1, fontSize: 13, lineHeight: 18 }}>
            {hint}
          </ILText>
        ) : null}
      </View>
      <MaterialIcons name="open-in-new" size={18} color={solid ? '#FFFFFF' : G.ink} />
    </Pressable>
  );
}

function Evening({ n, d, trainer }) {
  return (
    <View style={{ flex: 1, paddingRight: 8 }}>
      <ILText role="bodySm" color={G.meta} style={{ fontSize: 13 }}>
        Evening {n}
      </ILText>
      <ILText role="title" color={G.ink} maxFontSizeMultiplier={1.1} style={{ marginTop: 2, fontFamily: IL_FONTS.displayBold, fontSize: 20, lineHeight: 28 }}>
        {d.day} {d.date} {d.month}
      </ILText>
      <ILText role="bodySm" color={G.body} style={{ fontSize: 14, lineHeight: 19 }}>
        {d.time}
      </ILText>
      {trainer ? (
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 2, fontSize: 13, lineHeight: 18 }}>
          With {trainer}
        </ILText>
      ) : null}
    </View>
  );
}

/** The Masterclass she booked: both evenings, the WhatsApp group and the two Zoom links. */
export function MasterclassJoining({ mc }) {
  const ev = masterclassEvenings(mc);
  if (!ev) {
    return (
      <ILText role="body" color={G.body} style={{ fontSize: 16, lineHeight: 22 }}>
        Your class dates and links will reach you on WhatsApp.
      </ILText>
    );
  }
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        <Evening n={1} d={ev.first} trainer={mc.day1Trainer} />
        <Evening n={2} d={ev.second} trainer={mc.day2Trainer} />
      </View>
      {mc.whatsapp ? (
        <LinkButton
          solid
          tap="whatsapp"
          url={mc.whatsapp}
          icon={<MaterialCommunityIcons name="whatsapp" size={26} color="#FFFFFF" />}
          label="Join the WhatsApp group"
          hint="Reminders and class updates come here"
        />
      ) : null}
      {mc.day1Link ? (
        <LinkButton tap="zoom" url={mc.day1Link} icon={<MaterialIcons name="videocam" size={24} color={G.ink} />} label="Evening 1 on Zoom" hint={`${ev.first.day} ${ev.first.date} ${ev.first.month}, ${ev.first.time}`} />
      ) : null}
      {mc.day2Link ? (
        <LinkButton tap="zoom" url={mc.day2Link} icon={<MaterialIcons name="videocam" size={24} color={G.ink} />} label="Evening 2 on Zoom" hint={`${ev.second.day} ${ev.second.date} ${ev.second.month}, ${ev.second.time}`} />
      ) : null}
      {!mc.whatsapp && !mc.day1Link ? (
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 12, fontSize: 14, lineHeight: 19 }}>
          The class links will reach you on WhatsApp before the first evening.
        </ILText>
      ) : null}
    </View>
  );
}

export function RegistrationReceipt({ reg }) {
  return (
    <View style={styles.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <ILText role="label" color={G.ink} style={{ fontSize: 16 }}>
          Receipt
        </ILText>
        {reg.testMode ? (
          <ILText role="label" color={G.cta} style={{ fontSize: 13 }}>
            Test payment, no money charged
          </ILText>
        ) : null}
      </View>
      {receiptLines(reg).map(([k, v]) => (
        <View key={k} style={styles.row}>
          <ILText role="bodySm" color={G.meta} style={{ fontSize: 14, width: 96 }}>
            {k}
          </ILText>
          <ILText role="bodySm" color={G.ink} selectable style={{ flex: 1, fontSize: 14, lineHeight: 19 }}>
            {v}
          </ILText>
        </View>
      ))}
      <Pressable onPress={() => shareReceipt(reg)} accessibilityRole="button" style={styles.share}>
        <MaterialIcons name="ios-share" size={18} color={G.ink} />
        <ILText role="label" color={G.ink} style={{ marginLeft: 8, fontSize: 15 }}>
          Share or save receipt
        </ILText>
      </Pressable>
    </View>
  );
}

/**
 * After a registration fee: she is registered, and everything she needs is here. It stays
 * until she closes it (no timer), and she can open it again from the program's ticket.
 * `fresh` marks the moment right after paying. `onOpenProgram` is given for a guest who
 * registered for a program: it takes her to sign-in, then to that program's own screens.
 */
export default function RegistrationDoneView({ reg, fresh = false, onClose, onOpenProgram }) {
  const openLabel = onOpenProgram ? OPEN_PROGRAM[reg.programId] : null;
  const title = REGISTRATION_TITLES[reg.programId] || 'Iron Lady';
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 12 }}>
        <View style={{ alignItems: 'center', marginTop: 8 }}>
          <View style={styles.tick}>
            <MaterialIcons name="check" size={44} color="#FFFFFF" />
          </View>
          {fresh ? (
            <ILText role="label" color={GREEN} align="center" style={{ marginTop: 14, fontSize: 14 }}>
              Payment successful · {rupees(reg.amountPaise)}
            </ILText>
          ) : null}
          <ILText role="title" color={G.ink} align="center" accessibilityRole="header" style={{ marginTop: 6, fontFamily: IL_FONTS.displayBold, fontSize: 30, lineHeight: 38 }}>
            You’re registered
          </ILText>
          <ILText role="body" color={G.body} align="center" style={{ marginTop: 4, fontSize: 16, lineHeight: 22 }}>
            {title}
          </ILText>
          <View style={styles.chip}>
            <MaterialIcons name="verified" size={16} color={GREEN} />
            <ILText role="label" color={GREEN} style={{ marginLeft: 6, fontSize: 14 }}>
              Your seat is booked
            </ILText>
          </View>
        </View>

        <View style={[styles.card, { marginTop: 22 }]}>
          {reg.programId === 'mc' ? (
            <MasterclassJoining mc={reg.mc} />
          ) : (
            <ILText role="body" color={G.body} style={{ fontSize: 16, lineHeight: 22 }}>
              {openLabel ? `${NEXT_OPEN}${reg.programId === 'lep' ? ' Then choose your batch and start your pre-work.' : ''}` : NEXT[reg.programId] || 'The Iron Lady team will be in touch.'}
            </ILText>
          )}
        </View>

        <View style={{ marginTop: 14 }}>
          <RegistrationReceipt reg={reg} />
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
        {openLabel ? (
          <Pressable onPress={onOpenProgram} accessibilityRole="button" style={[styles.done, { backgroundColor: G.cta }]}>
            <ILText role="button" color="#FFFFFF">
              {openLabel}
            </ILText>
          </Pressable>
        ) : null}
        <Pressable onPress={onClose} accessibilityRole="button" style={openLabel ? styles.later : styles.done}>
          <ILText role="button" color={openLabel ? G.ink : '#FFFFFF'}>
            {openLabel ? 'Later' : 'Done'}
          </ILText>
        </Pressable>
        <ILText role="bodySm" color={G.meta} align="center" style={{ marginTop: 8, fontSize: 13 }}>
          {reg.programId === 'mc' ? 'You can open these links again from the Masterclass card.' : 'You can see this receipt again on the program page.'}
        </ILText>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: IL_BRAND.cream || G.page },
  tick: { width: 76, height: 76, borderRadius: 38, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' },
  chip: { marginTop: 12, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: GREEN_SOFT },
  card: { backgroundColor: '#FFFDF7', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: G.line },
  link: { marginTop: 12, minHeight: 56, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center' },
  linkSolid: { backgroundColor: WHATSAPP },
  linkOutline: { borderWidth: 1.5, borderColor: G.dash, backgroundColor: '#FFFFFF' },
  row: { flexDirection: 'row', marginTop: 10 },
  share: { marginTop: 14, minHeight: 46, borderRadius: 23, borderWidth: 1.5, borderColor: G.dash, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  later: { marginTop: 6, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  done: { minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: G.ink },
});
