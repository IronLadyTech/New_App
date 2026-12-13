import React, { useEffect, useState } from 'react';
import { Alert, Linking, Modal, ScrollView, TextInput, View } from 'react-native';
import Pressable from '../../components/il/Press';
import { MaterialIcons } from '@expo/vector-icons';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { PAYMENT_STATUS } from '../../constants/programs';
import {
  learnerEnrollmentLabel,
  programPaymentStatus,
  zohoLeadBatchLabel,
  zohoPaymentDetail,
} from '../../utils/programAccess';
import { buildProgramBatchCard } from '../../utils/lepBatchHero';
import { buildPaymentEnrollmentView, registrationFeePaid } from '../../utils/paymentEnrollment';
import { formatLepDay } from '../../utils/registeredHomeData';
import { resolveLepBatchDateLine } from '../../utils/lepDeskBatchDate';
import { saveWelcomeProfileFields } from '../../services/functions';
import { welcomeSaveFeedback } from '../../utils/participantSyncMessage';
import { WhiteCard, RedCta } from './LepBits';
import { BhagComposer, CityPicker, FieldOfWorkPicker, SalaryPicker } from '../../components/profile/ProfilePickers';

const FILL = '#F7F1E1';

/** Same four fields everywhere: city, field of work, experience, B-HAG. */
export function profileStrengthPercent(facts) {
  const filled = [facts?.city, facts?.domain || facts?.industry, facts?.experience, facts?.bhag].filter(Boolean).length;
  return Math.round((filled / 4) * 100);
}

const FIELD_ICONS = {
  displayName: 'badge',
  city: 'location-city',
  domain: 'work-outline',
  salaryRange: 'payments',
  linkedinUrl: 'link',
  experience: 'timeline',
};

export function ProfileStrengthCard({ facts, onSaved, editSignal, only, title = 'About you', note = 'Your cohort and mentors see you through these.', editorOnly = false }) {
  const domain = facts.domain || facts.industry || '';
  const fields = [
    {
      key: 'displayName',
      title: 'Your name',
      value: facts.displayName || facts.name,
      hint: 'As it appears on your certificate and agreements',
      placeholder: 'Full name',
    },
    {
      key: 'city',
      title: 'Current city',
      value: facts.city,
      hint: 'Find nearby mentors & peers',
      placeholder: 'Your city, for example Bengaluru',
    },
    {
      key: 'domain',
      title: 'Field of work',
      value: domain,
      hint: 'HR, IT & Engineering, Banking & Finance…',
      placeholder: 'Choose your field of work',
    },
    {
      key: 'salaryRange',
      title: 'Annual income',
      value: facts.salaryRange,
      hint: 'Private — helps us match you with the right peers',
    },
    {
      key: 'linkedinUrl',
      title: 'LinkedIn',
      value: facts.linkedinUrl,
      hint: 'Your profile link (optional)',
      placeholder: 'https://linkedin.com/in/your-name',
    },
    {
      key: 'experience',
      title: 'Years of experience',
      value: facts.experience,
      hint: 'Helps us group you with the right peers',
      placeholder: 'For example 8',
    },
  ];
  const percent = profileStrengthPercent(facts);
  const missing = fields.filter((f) => !f.value && f.key !== 'linkedinUrl' && f.key !== 'salaryRange').length;
  const [edit, setEdit] = useState(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const openEdit = (field) => {
    setEdit(field);
    setDraft(String(field.value || '').replace(/\s*years$/i, ''));
  };
  // A tap on a line of her profile cover opens the same editor.
  useEffect(() => {
    const field = editSignal?.key && fields.find((f) => f.key === editSignal.key);
    if (field) openEdit(field);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editSignal]);

  const save = async (picked) => {
    const value = String(typeof picked === 'string' ? picked : draft).trim();
    if (!edit || saving) return;
    if (!value && edit.key !== 'linkedinUrl' && edit.key !== 'salaryRange') return;
    setSaving(true);
    try {
      if (edit.key === 'experience') {
        onSaved?.({ experience: `${value.replace(/\s*years?$/i, '')} years` });
        setEdit(null);
        return;
      }
      if (edit.key === 'displayName') {
        onSaved?.({ displayName: value, name: value });
        setEdit(null);
        const result = await saveWelcomeProfileFields({ displayName: value });
        const feedback = welcomeSaveFeedback(result);
        if (feedback.message && (feedback.isError || !feedback.zohoSynced)) {
          Alert.alert(feedback.isError ? 'Could not save' : 'Saved', feedback.message);
        }
        return;
      }
      const key = ['domain', 'salaryRange', 'linkedinUrl'].includes(edit.key) ? edit.key : 'city';
      const local = key === 'domain' ? { domain: value, leadershipRole: value } : { [key]: value };
      onSaved?.(local);
      setEdit(null);
      const result = await saveWelcomeProfileFields({ [key]: value });
      const feedback = welcomeSaveFeedback(result);
      if (feedback.message && (feedback.isError || !feedback.zohoSynced)) {
        Alert.alert(feedback.isError ? 'Could not save' : 'Saved', feedback.message);
      }
    } catch (err) {
      const feedback = welcomeSaveFeedback(null, err);
      Alert.alert('Could not save', feedback.message);
    } finally {
      setSaving(false);
    }
  };

  const editor = (
      <Modal visible={!!edit} transparent animationType="fade" onRequestClose={() => setEdit(null)}>
        <Pressable
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}
          onPress={() => setEdit(null)}
        >
          <Pressable
            pressFeedback={false}
            onPress={(e) => e.stopPropagation?.()}
            style={{ backgroundColor: G.white, borderRadius: 18, padding: 18 }}
          >
            <ILText role="label" color={G.ink}>
              {edit?.title}
            </ILText>
            <ScrollView style={{ maxHeight: 460, marginTop: 12 }} keyboardShouldPersistTaps="handled">
            {edit?.key === 'city' ? (
              <CityPicker value={edit.value} onPick={save} />
            ) : edit?.key === 'domain' ? (
              <FieldOfWorkPicker value={edit.value} onPick={save} />
            ) : edit?.key === 'salaryRange' ? (
              <SalaryPicker value={edit.value} optional onPick={save} />
            ) : edit?.key === 'linkedinUrl' ? (
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={edit?.placeholder}
              placeholderTextColor={G.meta}
              autoCapitalize="none"
              keyboardType="url"
              autoFocus
              style={{
                borderWidth: 1,
                borderColor: G.line,
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 12,
                fontSize: 15,
                color: G.ink,
              }}
            />
            ) : (
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={edit?.placeholder}
              placeholderTextColor={G.meta}
              autoFocus
              style={{
                borderWidth: 1,
                borderColor: G.line,
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 12,
                fontSize: 15,
                color: G.ink,
              }}
            />
            )}
            </ScrollView>
            {edit?.key === 'experience' || edit?.key === 'linkedinUrl' || edit?.key === 'displayName' ? (
            <Pressable
              onPress={() => save()}
              disabled={saving || !draft.trim()}
              style={{
                marginTop: 12,
                backgroundColor: G.cta,
                borderRadius: 999,
                paddingVertical: 12,
                alignItems: 'center',
                opacity: saving || !draft.trim() ? 0.5 : 1,
              }}
            >
              <ILText role="label" color="#FFFFFF">
                {saving ? 'Saving…' : 'Save'}
              </ILText>
            </Pressable>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
  );
  if (editorOnly) return editor;

  return (
    <WhiteCard style={{ marginTop: 14, borderRadius: 22, padding: 16 }}>
      {title ? (
        <>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.display, fontSize: 21, lineHeight: 26 }}>
          {title}
        </ILText>
        <ILText role="bodySm" color={percent >= 100 ? '#1B7A4A' : G.cta} style={[af, { fontSize: 12 }]}>
          {only ? '' : percent >= 100 ? 'Profile complete' : `${missing} left to add`}
        </ILText>
      </View>
      <ILText role="bodySm" color={G.meta} style={{ marginTop: 4, fontSize: 13, lineHeight: 18 }}>
        {note}
      </ILText>
        </>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: title ? 12 : 0, rowGap: 10 }}>
        {fields.filter((f) => !only || only.includes(f.key)).map((field) => {
          const on = !!field.value;
          return (
            <Pressable
              key={field.key}
              accessibilityRole="button"
              accessibilityLabel={`${field.title}${on ? `: ${field.value}` : ', add'}`}
              onPress={() => openEdit(field)}
              style={{
                width: '48.5%',
                minHeight: 96,
                borderRadius: 16,
                padding: 12,
                backgroundColor: on ? FILL : G.white,
                borderWidth: on ? 0 : 1.5,
                borderStyle: on ? 'solid' : 'dashed',
                borderColor: G.dash,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? G.dark : '#E4EFEF',
                  }}
                >
                  <MaterialIcons name={FIELD_ICONS[field.key] || 'edit'} size={16} color={on ? '#FFFFFF' : G.dark} />
                </View>
                <MaterialIcons name={on ? 'edit' : 'add'} size={on ? 15 : 18} color={on ? G.meta : G.dark} />
              </View>
              <ILText role="bodySm" color={G.meta} style={[af, { marginTop: 10, fontSize: 12 }]}>
                {field.title}
              </ILText>
              <ILText
                role="label"
                color={on ? G.ink : G.dark}
                numberOfLines={2}
                style={{ marginTop: 2, fontSize: 14, lineHeight: 19 }}
              >
                {on ? field.value : 'Add'}
              </ILText>
            </Pressable>
          );
        })}
      </View>
      {editor}
    </WhiteCard>
  );
}

export function ProfileBhagCard({ bhag, field, onSaved, openSignal, onDark = false, editorOnly = false }) {
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const openEdit = () => {
    setDraft(String(bhag || ''));
    setEdit(true);
  };
  // "Update your B-HAG" from Home: open the editor straight away.
  useEffect(() => {
    if (openSignal) openEdit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSignal]);

  const save = async () => {
    const value = draft.trim();
    if (!value || saving) return;
    setSaving(true);
    try {
      onSaved?.({ bhag: value });
      setEdit(false);
      const result = await saveWelcomeProfileFields({ bhag: value });
      const feedback = welcomeSaveFeedback(result);
      if (feedback.message && (feedback.isError || !feedback.zohoSynced)) {
        Alert.alert(feedback.isError ? 'Could not save' : 'Saved', feedback.message);
      }
    } catch (err) {
      const feedback = welcomeSaveFeedback(null, err);
      Alert.alert('Could not save', feedback.message);
    } finally {
      setSaving(false);
    }
  };

  const editor = (
      <Modal visible={edit} transparent animationType="fade" onRequestClose={() => setEdit(false)}>
        <Pressable
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}
          onPress={() => setEdit(false)}
        >
          <Pressable
            pressFeedback={false}
            onPress={(e) => e.stopPropagation?.()}
            style={{ backgroundColor: G.white, borderRadius: 18, padding: 18 }}
          >
            <ILText role="label" color={G.ink}>
              Your B-HAG
            </ILText>
            <View style={{ marginTop: 12 }}>
              <BhagComposer value={draft} onChange={setDraft} field={field} />
            </View>
            <Pressable
              onPress={save}
              disabled={saving || !draft.trim()}
              style={{
                marginTop: 12,
                backgroundColor: G.cta,
                borderRadius: 999,
                paddingVertical: 12,
                alignItems: 'center',
                opacity: saving || !draft.trim() ? 0.5 : 1,
              }}
            >
              <ILText role="label" color="#FFFFFF">
                {saving ? 'Saving…' : 'Save'}
              </ILText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
  );

  if (editorOnly) return editor;

  if (onDark) {
    // In the profile header: her goal as a pull quote, the first thing under her name.
    return (
      <View>
      <Pressable
        onPress={openEdit}
        accessibilityRole="button"
        accessibilityLabel={bhag ? `My B-HAG: ${bhag}. Edit` : 'Write your B-HAG'}
        style={{ marginTop: 18, flexDirection: 'row' }}
      >
        <ILText
          role="display"
          color={G.cta}
          style={[af, { fontFamily: IL_FONTS.display, fontSize: 64, lineHeight: 64, marginTop: -6, marginRight: 8 }]}
        >
          {'\u201C'}
        </ILText>
        <View style={{ flex: 1 }}>
          <ILText role="bodySm" color="rgba(255,255,255,0.62)" style={[af, { fontSize: 12 }]}>
            My B-HAG
          </ILText>
          <ILText
            role="title"
            color={bhag ? '#FFFFFF' : 'rgba(255,255,255,0.78)'}
            style={{ marginTop: 4, fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 27 }}
          >
            {bhag || 'Name the goal big enough to scare you.'}
          </ILText>
          {bhag ? (
            <ILText role="bodySm" color="rgba(255,255,255,0.62)" style={[af, { marginTop: 8, fontSize: 12 }]}>
              Tap to sharpen it
            </ILText>
          ) : (
            <View
              style={{
                alignSelf: 'flex-start',
                marginTop: 12,
                backgroundColor: G.cta,
                borderRadius: 999,
                paddingHorizontal: 16,
                minHeight: 40,
                justifyContent: 'center',
              }}
            >
              <ILText role="label" color="#FFFFFF" style={[af, { fontSize: 14 }]}>
                Write your B-HAG
              </ILText>
            </View>
          )}
        </View>
      </Pressable>
      {editor}
      </View>
    );
  }

  return (
    <WhiteCard style={{ marginTop: 14, borderRadius: 22, padding: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <MaterialIcons name="auto-awesome" size={16} color={G.cta} />
        <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10, marginLeft: 8, flex: 1 }]}>
          MY B-HAG (BIG HAIRY AUDACIOUS GOAL)
        </ILText>
        <Pressable accessibilityRole="button" accessibilityLabel="Edit B-HAG" onPress={openEdit} hitSlop={8}>
          <MaterialIcons name="edit" size={18} color={G.meta} />
        </Pressable>
      </View>
      <Pressable onPress={openEdit} style={{ marginTop: 12, backgroundColor: FILL, borderRadius: 14, padding: 14 }}>
        <ILText
          role="title"
          color={G.ink}
          style={{ fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26 }}
        >
          {bhag || 'Name the goal big enough to scare you'}
        </ILText>
        <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <ILText role="bodySm" color={G.meta} style={{ flex: 1, fontSize: 12, lineHeight: 17, paddingRight: 8 }}>
            {bhag
              ? 'Calibrated for Leadership Essentials · Foundation principle active'
              : 'Write it in one sentence. We use it across LEP.'}
          </ILText>
          <ILText role="label" color={G.cta} style={[af, { fontSize: 12 }]}>
            {bhag ? 'Edit' : '+ add'}
          </ILText>
        </View>
      </Pressable>
      {editor}
    </WhiteCard>
  );
}

export function EnrollmentStatusCard({ program, source, group, cmsBatch, onEnroll, onChangeDate, onHelp }) {
  const enrolled = learnerEnrollmentLabel(source, program.id) === 'Enrolled';
  const batchCard = buildProgramBatchCard(source, program.id, group);
  const lep = source?.programAccess?.lep || {};
  const day1Iso = cmsBatch?.day1Date || lep.day1Date || '';
  const day1 = day1Iso ? formatLepDay(day1Iso) : batchCard.heading;
  const day2 = day1Iso
    ? formatLepDay(
        (() => {
          const [y, m, d] = String(day1Iso).split('-').map(Number);
          const next = new Date(y, m - 1, d + 1);
          return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
        })()
      )
    : '';
  const weekendLine =
    day1 && day2 ? `${day1} – ${day2}` : day1 || 'Pick your batch date';
  const { dateLine: zohoBatch } = resolveLepBatchDateLine({
    profile: source,
    cmsBatch,
    zohoLive: zohoLeadBatchLabel(source, program.id),
  });
  const hasBatch = Boolean(day1Iso || zohoBatch);

  return (
    <WhiteCard style={{ marginTop: 14, borderRadius: 22, padding: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <ILText role="eyebrow" color={G.meta} style={[af, { fontSize: 10 }]}>
          ENROLLMENT STATUS
        </ILText>
        <View
          style={{
            backgroundColor: G.pink,
            borderRadius: 999,
            paddingHorizontal: 10,
            paddingVertical: 4,
            maxWidth: '52%',
          }}
        >
          <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 9 }]} numberOfLines={2}>
            {enrolled ? 'Enrolled' : 'Seat reserved · Pending Enrollment'}
          </ILText>
        </View>
      </View>
      <View style={{ marginTop: 14, backgroundColor: FILL, borderRadius: 14, padding: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <ILText role="label" color={G.ink} style={{ flex: 1, paddingRight: 8 }}>
            {program.title}
          </ILText>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: G.cta, marginRight: 6 }} />
            <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 9 }]}>
              Live Zoom
            </ILText>
          </View>
        </View>
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 8, fontSize: 13, lineHeight: 18 }}>
          {enrolled
            ? 'Your full seat is confirmed. Batch dates and join links stay on My Program.'
            : 'Your registration seat is held. Complete enrollment to unlock the full program.'}
        </ILText>
      </View>
      {hasBatch ? (
        <View
          style={{
            marginTop: 12,
            backgroundColor: G.white,
            borderWidth: 1,
            borderColor: G.line,
            borderRadius: 14,
            padding: 14,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MaterialIcons name="event" size={18} color={G.ink} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <ILText role="eyebrow" color={G.meta} style={[af, { fontSize: 9 }]}>
                BATCH
              </ILText>
              {zohoBatch ? (
                <ILText role="label" color={G.ink} style={{ marginTop: 2, fontSize: 13 }}>
                  {zohoBatch}
                </ILText>
              ) : null}
              <ILText
                role="bodySm"
                color={G.meta}
                style={{ marginTop: zohoBatch ? 4 : 2, fontSize: 12, lineHeight: 16 }}
              >
                {weekendLine}
              </ILText>
            </View>
            {!enrolled ? (
              <Pressable onPress={onChangeDate} hitSlop={8}>
                <ILText role="label" color={G.cta} style={{ fontSize: 13 }}>
                  Change
                </ILText>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : (
        <View
          style={{
            marginTop: 12,
            backgroundColor: G.white,
            borderWidth: 1,
            borderColor: G.line,
            borderRadius: 14,
            padding: 14,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <MaterialIcons name="event" size={18} color={G.ink} />
          <ILText role="label" color={G.ink} style={{ flex: 1, marginLeft: 10, fontSize: 13 }}>
            Pick your batch date
          </ILText>
          <Pressable onPress={onChangeDate} hitSlop={8}>
            <ILText role="label" color={G.cta} style={{ fontSize: 13 }}>
              Choose
            </ILText>
          </Pressable>
        </View>
      )}
      <View style={{ marginTop: 14, minHeight: enrolled ? 0 : 52 }}>
        {!enrolled ? <RedCta label="Complete your enrollment →" onPress={onEnroll} /> : null}
      </View>
      <Pressable
        onPress={onHelp}
        style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
      >
        <MaterialIcons name="phone" size={16} color={G.meta} />
        <ILText role="bodySm" color={G.meta} style={{ marginLeft: 8, fontSize: 12 }}>
          Need help deciding? Talk to someone at Iron Lady
        </ILText>
      </Pressable>
    </WhiteCard>
  );
}

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
function formatInr(n) {
  return Number.isFinite(n) ? `₹ ${inr.format(n)}` : '—'; // same spacing as the payment page
}

/** One bill line: name + note on the left; amount + PAID / DUE on the right (sans, figures aligned). */
function BillRow({ label, detail, amount, status }) {
  const paid = status === 'PAID';
  return (
    <View style={{ marginTop: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
      <View style={{ flex: 1, paddingRight: 10 }}>
        <ILText role="label" color={G.ink} style={{ fontFamily: IL_FONTS.semibold, fontSize: 15, lineHeight: 21 }}>
          {label}
        </ILText>
        {detail ? (
          <ILText role="bodySm" color={G.meta} style={{ marginTop: 2, fontSize: 12, lineHeight: 17 }}>
            {detail}
          </ILText>
        ) : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <ILText
          role="label"
          color={G.ink}
          style={{ fontFamily: IL_FONTS.bold, fontSize: 17, lineHeight: 22, fontVariant: ['tabular-nums'] }}
        >
          {amount}
        </ILText>
        <ILText
          role="eyebrow"
          color={paid ? '#1B7A4A' : G.cta}
          style={{ marginTop: 3, fontFamily: IL_FONTS.bold, fontSize: 10, letterSpacing: 0.8 }}
        >
          {status}
        </ILText>
      </View>
    </View>
  );
}

export function PaymentBillingCard({ program, source, latest, onPay, onReceipt, bare = false }) {
  const pay = zohoPaymentDetail(source, program.id);
  const status = programPaymentStatus(source, program.id);
  const regPaid = registrationFeePaid(source, program.id);
  const fullyPaid = status === PAYMENT_STATUS.PAID;
  const balanceLabel = fullyPaid ? 'PAID' : 'BALANCE DUE';
  // Same numbers as the Payment & enrolment page (it showed ₹1 due while this card showed "—").
  const view = buildPaymentEnrollmentView(source, null, { programId: program.id });
  // "Paid via Razorpay" only when the app actually took the payment (there is a Razorpay id);
  // payments recorded by the team (Zoho, bank transfer) just say Paid. And no made-up amount:
  // with no balance on record the card showed the ₹ 1 placeholder as the amount paid.
  const access = source?.programAccess?.[program.id] || {};
  const paidHow = access.razorpayPaymentId ? 'Paid via Razorpay' : 'Paid';
  const recordedBalance = access.programBalance ?? access.balanceDue ?? access.balanceAmount;
  // What she paid after registration (from Zoho), else the balance recorded before she paid it.
  const paidAfterRegistration =
    view.feePaid != null && view.registrationFee != null ? view.feePaid - view.registrationFee : 0;
  const paidBalanceLabel =
    paidAfterRegistration > 0
      ? formatInr(paidAfterRegistration)
      : recordedBalance != null && Number(recordedBalance) > 1
        ? formatInr(Number(recordedBalance))
        : '—';
  const paidUp = fullyPaid || view.balanceCleared;

  const Wrap = bare ? View : WhiteCard;
  return (
    <Wrap style={bare ? null : { marginTop: 14, borderRadius: 22, padding: 18 }}>
      {bare ? null : (
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialIcons name="receipt-long" size={16} color={G.ink} />
          <ILText role="eyebrow" color={G.ink} style={[af, { fontSize: 10, marginLeft: 8 }]}>
            PAYMENT & BILLING
          </ILText>
        </View>
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 11 }}>
          On your account
        </ILText>
      </View>
      )}
      <View style={{ marginTop: bare ? 0 : 14, backgroundColor: FILL, borderRadius: 14, padding: 14 }}>
        {bare ? null : (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <ILText role="eyebrow" color={G.meta} style={[af, { fontSize: 10, flex: 1 }]}>
            {program.title.toUpperCase()}
          </ILText>
          <View
            style={{
              backgroundColor: fullyPaid ? '#E8F6EE' : G.pink,
              borderRadius: 999,
              paddingHorizontal: 8,
              paddingVertical: 3,
            }}
          >
            <ILText role="eyebrow" color={fullyPaid ? '#1B7A4A' : G.cta} style={[af, { fontSize: 9 }]}>
              {balanceLabel}
            </ILText>
          </View>
        </View>
        )}
        {view.courseFeeLabel ? (
          <ILText role="bodySm" color={G.meta} style={{ marginTop: bare ? 0 : 6, fontSize: 12 }}>
            {`Course fee ${view.courseFeeLabel}`}
          </ILText>
        ) : null}
        <BillRow
          label="Registration fee"
          detail={regPaid ? `Received${pay.paidOn ? ` · ${pay.paidOn}` : ''}` : 'Due'}
          amount={view.registrationFeeLabel}
          status={regPaid ? 'PAID' : 'DUE'}
        />
        <View style={{ height: 1, backgroundColor: G.line, marginTop: 12 }} />
        <BillRow
          label="Program balance"
          detail={fullyPaid ? paidHow : view.balanceNote}
          amount={paidUp ? paidBalanceLabel : view.programBalanceLabel}
          status={paidUp ? 'PAID' : 'DUE'}
        />
        <View style={{ marginTop: 14, height: 6, borderRadius: 3, backgroundColor: G.line, overflow: 'hidden' }}>
          <View
            style={{
              width: `${paidUp ? 100 : regPaid ? view.progressPercent ?? 0 : 0}%`,
              height: '100%',
              backgroundColor: fullyPaid ? '#1B7A4A' : G.cta,
            }}
          />
        </View>
      </View>
      <View style={{ marginTop: 14, flexDirection: 'row', gap: 10 }}>
        {!paidUp ? (
          <View style={{ flex: latest ? 1 : undefined, alignSelf: latest ? undefined : 'stretch', flexGrow: latest ? undefined : 1 }}>
            <RedCta label="Pay balance" onPress={onPay} />
          </View>
        ) : null}
        {latest ? (
          <Pressable
            onPress={() => onReceipt(latest)}
            style={{
              flex: 1,
              minHeight: 48,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: G.dash,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: G.white,
            }}
          >
            <ILText role="label" color={G.ink}>
              View receipt
            </ILText>
          </Pressable>
        ) : null}
      </View>
    </Wrap>
  );
}

export function memberSinceLabel(profile) {
  const raw =
    profile?.createdAt?.toDate?.() ||
    profile?.createdAt ||
    profile?.welcomeCompletedAt ||
    profile?.programAccess?.lep?.registeredAt ||
    null;
  const date = raw ? new Date(raw) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Iron Lady Army';
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `Iron Lady Army · since ${mon[date.getMonth()]} ${date.getFullYear()}`;
}

export function talkToIronLady() {
  Linking.openURL('mailto:askanakanksha@iamironlady.com?subject=Help%20deciding%20on%20LEP%20enrollment').catch(() => {});
}
