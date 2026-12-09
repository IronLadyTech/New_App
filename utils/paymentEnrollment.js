import { BM100_FEES, PAYMENT_STATUS, REGISTRATION_FEE, getProgramEntry } from '../constants/programs';
import { resolveCmsBatchSessions } from './cmsBatchSessions';
import { lepFirstName, lepFullName } from './lepState';
import { buildLepBatchSessions } from './lepBatchSchedule';
import { formatLepDay } from './registeredHomeData';
import {
  getEnrolledPrograms,
  learnerProgramDates,
  programPaymentStatus,
  resolveCourseFee,
  bm100CourseFee,
  zohoCourseFee,
  zohoPaymentDetail,
  zohoRegistrationAmount,
  zohoRegistrationTxn,
} from './programAccess';

function formatTimeRangeIst(startTime, endTime) {
  const fmt = (hhmm) => {
    const [h, m] = String(hhmm || '0:0').split(':').map((x) => parseInt(x, 10) || 0);
    const am = h < 12;
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, '0')} ${am ? 'AM' : 'PM'}`;
  };
  return `${fmt(startTime)} – ${fmt(endTime)} IST`;
}

function resolveDay1Iso(profile, cmsBatch, pickedBatch) {
  const access = profile?.programAccess?.lep || {};
  const zoho = learnerProgramDates(profile, 'lep');
  return (
    cmsBatch?.day1Date ||
    access.day1Date ||
    pickedBatch?.day1Date ||
    zoho.start ||
    ''
  )
    .toString()
    .slice(0, 10);
}

function sessionToEnrollmentRow(session, dayLabel) {
  const day = formatLepDay(session.date);
  const time = formatTimeRangeIst(session.startTime, session.endTime);
  return {
    dayLabel,
    title: day ? `${day} · ${time}` : time,
    subtitle: 'Full day, live on Zoom',
    dateIso: session.date,
    startTime: session.startTime,
    endTime: session.endTime,
  };
}

/** Day 1 / Day 2 lines for seat-held + payment screens (CMS → profile → picked batch). */
export function buildEnrollmentBatchSessions(profile, { cmsBatch, pickedBatch, events = [] } = {}) {
  const day1Iso = resolveDay1Iso(profile, cmsBatch, pickedBatch);

  if (cmsBatch && (cmsBatch.day1Date || cmsBatch.orientationDate || day1Iso)) {
    const resolved = resolveCmsBatchSessions(cmsBatch, { day1Iso });
    const s1 = resolved.find((s) => s.code === 'S1');
    const s2 = resolved.find((s) => s.code === 'S2');
    if (s1 && s2) {
      return [sessionToEnrollmentRow(s1, 'DAY 1'), sessionToEnrollmentRow(s2, 'DAY 2')];
    }
  }

  if (day1Iso) {
    const built = buildLepBatchSessions({ anchor: 'day1', date: day1Iso });
    const s1 = built.find((s) => s.code === 'S1');
    const s2 = built.find((s) => s.code === 'S2');
    if (s1 && s2) {
      return [sessionToEnrollmentRow(s1, 'DAY 1'), sessionToEnrollmentRow(s2, 'DAY 2')];
    }
  }

  if (pickedBatch?.day1 && pickedBatch?.day2) {
    return [
      { dayLabel: 'DAY 1', title: pickedBatch.day1, subtitle: 'Full day, live on Zoom' },
      { dayLabel: 'DAY 2', title: pickedBatch.day2, subtitle: 'Full day, live on Zoom' },
    ];
  }

  const fromEvents = buildBatchSessionsFromEvents(events);
  if (fromEvents?.length) return fromEvents;

  return [
    {
      dayLabel: 'DAY 1',
      title: 'Batch dates appear after you choose Day 1',
      subtitle: 'Full day, live on Zoom',
      placeholder: true,
    },
    {
      dayLabel: 'DAY 2',
      title: 'Day 2 follows your Saturday batch',
      subtitle: 'Full day, live on Zoom',
      placeholder: true,
    },
  ];
}

function batchHeadingLabel(profile, cmsBatch, pickedBatch) {
  const name =
    cmsBatch?.name ||
    pickedBatch?.name ||
    pickedBatch?.title ||
    profile?.programAccess?.lep?.batchName ||
    '';
  return name ? `Your batch · ${name}` : 'Your batch';
}

function formatInr(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return null;
  return `₹ ${Number(amount).toLocaleString('en-IN')}`;
}

function formatShortDate(value) {
  if (!value) return null;
  const d =
    value?.toDate?.() ||
    (typeof value === 'string' || typeof value === 'number' ? new Date(value) : null);
  if (!d || Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).toUpperCase();
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function payerContact(profile, user) {
  return {
    name: lepFullName(profile) || user?.displayName || '',
    email: profile?.email || user?.email || '',
    phone: profile?.phoneNumber || profile?.phone || user?.phoneNumber || '',
  };
}

/** Programme that still owes the balance payment (LEP before 100BM in journey order). */
export function programIdNeedingBalancePayment(profile) {
  const enrolled = getEnrolledPrograms(profile);
  const owing = enrolled.filter(
    (p) => programPaymentStatus(profile, p.id) === PAYMENT_STATUS.REGISTER
  );
  if (owing.length) return owing[0].id;
  const unpaid = enrolled.find(
    (p) => programPaymentStatus(profile, p.id) !== PAYMENT_STATUS.PAID
  );
  return unpaid?.id || enrolled[0]?.id || 'lep';
}

function pickProgram(profile, programId) {
  const enrolled = getEnrolledPrograms(profile);
  if (programId) {
    const match = enrolled.find((p) => p.id === programId) || getProgramEntry(programId);
    if (match) return match;
  }
  const owingId = programIdNeedingBalancePayment(profile);
  return enrolled.find((p) => p.id === owingId) || getProgramEntry(owingId) || getProgramEntry('lep');
}

function accessRow(profile, programId) {
  return profile?.programAccess?.[programId] || {};
}

function parseInr(value) {
  if (value == null || value === '') return null;
  const n = Number(String(value).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Zoho pitched amount that is smaller than the registration receipt (Test_User: pitch ₹1,
 * registration ₹2,999 completed). That quote is the programme balance still to collect.
 * Returns null for a normal pitch that is the full course fee.
 */
function pitchedBalanceQuote(profile, programId) {
  const pitched = zohoCourseFee(profile, programId);
  const access = accessRow(profile, programId);
  if (access.razorpayPaymentId) return null;
  const reg =
    parseInr(access.registrationFee) ??
    parseInr(access.registrationAmount) ??
    zohoRegistrationAmount(profile, programId);
  if (pitched == null || reg == null || pitched >= reg) return null;
  return pitched;
}

/** Registration fee actually received — not the same as CRM "registered" / partial tier. */
export function registrationFeePaid(profile, programId = 'lep') {
  const pid = programId || 'lep';
  const access = accessRow(profile, pid);
  const zoho = zohoPaymentDetail(profile, pid);
  const pitched = resolveCourseFee(profile, pid);
  const quote = pitchedBalanceQuote(profile, pid);
  let regFee =
    parseInr(access.registrationFee) ??
    parseInr(access.registrationAmount) ??
    zohoRegistrationAmount(profile, pid);
  if (quote == null && pitched != null && (regFee == null || regFee > pitched)) regFee = pitched;

  const feePaid = parseInr(access.feePaid) ?? 0;
  if (regFee != null && feePaid >= regFee) return true;
  if (pitched != null && feePaid >= pitched) return true;

  const txn = zohoRegistrationTxn(profile, pid) || access.txnLast4 || access.transactionLast4;
  const zohoAmount = parseInr(zoho.amount);
  const status = String(zoho.status || '').toLowerCase();
  const statusPaid = /paid|success|complete|completed/i.test(status);

  // Zoho can mark registration completed without a transaction id (Test_User).
  if (statusPaid && (zohoAmount != null || regFee != null)) return true;

  if (txn && zohoAmount != null && statusPaid) {
    const cap = regFee ?? pitched;
    if (cap != null && zohoAmount > cap) return false;
    if (feePaid > 0) return regFee == null || feePaid >= regFee;
    if (pitched != null) return false;
    return true;
  }
  if ((access.registrationPaidAt || access.paidAt) && txn) {
    if (pitched != null && feePaid <= 0) return false;
    return true;
  }
  return false;
}

/**
 * View model for the payment enrollment screen (matches CX mockup).
 * Amounts/dates come from profile.programAccess when Zoho sync writes them.
 */
export function buildPaymentEnrollmentView(
  profile,
  user,
  { programId, events = [], cmsBatch, pickedBatch } = {}
) {
  const program = pickProgram(profile, programId);
  const pid = program?.id || 'lep';
  const access = accessRow(profile, pid);
  const payStatus = programPaymentStatus(profile, pid);

  const recordedCourseFee = resolveCourseFee(profile, pid);
  // 100BM: Zoho has no course fee field yet, so the standard price stands in
  // (₹10,000 + ₹44,500 fresh from LEP, ₹10,000 + ₹57,500 direct). A balance the team saved
  // (a discount, say) still wins: it is what the server charges.
  const bmStandardFee =
    recordedCourseFee == null &&
    pid === '100bm' &&
    parseInr(access.programBalance ?? access.balanceDue ?? access.balanceAmount) == null;
  const courseFee = bmStandardFee ? bm100CourseFee(profile) : recordedCourseFee;
  const quote = pitchedBalanceQuote(profile, pid);
  const recordedFeePaid = parseInr(access.feePaid) ?? 0;
  const recordedBalance =
    access.programBalance ?? access.balanceDue ?? access.balanceAmount ?? null;

  let registrationFee =
    parseInr(access.registrationFee) ??
    parseInr(access.registrationAmount) ??
    parseInr(profile?.registrationFee) ??
    zohoRegistrationAmount(profile, pid);
  if (bmStandardFee && registrationFee == null) registrationFee = BM100_FEES.registration;

  // A pitch below the registration receipt is the balance, not a replacement receipt.
  if (quote == null && courseFee != null) {
    if (registrationFee == null || registrationFee > courseFee) {
      registrationFee = courseFee;
    }
  } else if (registrationFee == null) {
    registrationFee = parseInr(REGISTRATION_FEE[pid]);
  }

  const regPaid = registrationFeePaid(profile, pid);
  // With the standard 100BM price, a paid registration counts as ₹10,000 paid even when the
  // amount itself was not synced, so the balance shows ₹44,500 / ₹57,500, not the whole fee.
  const feePaid =
    bmStandardFee && regPaid ? Math.max(recordedFeePaid, registrationFee) : recordedFeePaid;
  const fullyPaidInApp = programmeBalancePaid(profile, pid);
  const balanceCleared =
    quote == null &&
    (payStatus === PAYMENT_STATUS.PAID ||
      fullyPaidInApp ||
      (courseFee != null && feePaid >= courseFee));

  const totalDue = courseFee != null ? Math.max(0, courseFee - feePaid) : null;
  let programBalance = parseInr(recordedBalance);
  if (
    programBalance === 0 &&
    courseFee != null &&
    feePaid < courseFee &&
    !balanceCleared
  ) {
    programBalance = null;
  }

  if (quote != null && !balanceCleared) {
    programBalance = quote;
  } else if (courseFee != null && !balanceCleared) {
    if (!regPaid) {
      programBalance = null;
    } else if (totalDue != null && totalDue > 0) {
      programBalance = totalDue;
    } else if (parseInr(recordedBalance) != null) {
      programBalance = parseInr(recordedBalance);
    } else {
      programBalance = null;
    }
  }

  if (balanceCleared) programBalance = null;

  const registrationPaidAt =
    access.registrationPaidAt ?? access.paidAt ?? profile?.registrationPaidAt ?? null;
  const balanceDueDate =
    access.balanceDueDate ?? access.dueDate ?? profile?.balanceDueDate ?? null;
  // Real reference only — null when Zoho has none, and the screens then show no number.
  const regTxn = zohoRegistrationTxn(profile, pid);
  const txnLast4 =
    access.txnLast4 ?? access.transactionLast4 ?? profile?.paymentTxnLast4 ?? regTxn ?? null;

  const regPaidLabel = formatShortDate(registrationPaidAt);
  const dueLabel =
    formatShortDate(balanceDueDate) ||
    (registrationPaidAt ? formatShortDate(addDays(registrationPaidAt, 7)) : null);

  // Progress only when both real amounts are known (it was drawn from guesses).
  const progressPercent =
    balanceCleared
      ? 100
      : courseFee != null && courseFee > 0
        ? Math.min(100, Math.round((feePaid / courseFee) * 100))
        : registrationFee != null && programBalance != null
          ? Math.min(100, Math.round((registrationFee / (registrationFee + programBalance)) * 100))
          : regPaid
            ? 50
            : null;

  const statusLine =
    balanceCleared
      ? 'ENROLLED · FULL PAYMENT RECEIVED'
      : regPaid && payStatus === PAYMENT_STATUS.REGISTER
        ? 'REGISTERED · PART PAYMENT RECEIVED'
        : 'REGISTERED · PAYMENT PENDING';

  const greetingName = lepFirstName(profile);
  const headline = balanceCleared
    ? `You're all set, ${greetingName}.`
    : regPaid
      ? `Your seat is held, ${greetingName}.`
      : `Almost there, ${greetingName}.`;

  const subline = balanceCleared
    ? 'Your enrolment is confirmed. Continue to your program journey.'
    : !regPaid
      ? 'Complete your registration payment to hold your seat in the batch.'
      : dueLabel
        ? `One step left: complete your enrolment by ${dueLabel} to confirm your place in the batch.`
        : 'One step left: complete your enrolment to confirm your place in the batch.';

  const batchSessions = buildEnrollmentBatchSessions(profile, { cmsBatch, pickedBatch, events });

  const paymentUrl =
    access.paymentUrl ?? profile?.paymentUrl ?? profile?.paymentLink ?? null;

  const paidSoFar =
    courseFee != null && feePaid != null && registrationFee != null && feePaid > registrationFee
      ? `${formatInr(feePaid)} of ${formatInr(courseFee)} paid · `
      : '';
  const balanceDetailNote = balanceCleared
    ? 'Paid in full'
    : !regPaid
      ? 'Pay the registration fee first'
      : programBalance == null
        ? 'The Iron Lady team will confirm your balance amount'
        : dueLabel
          ? `${paidSoFar}Due by ${dueLabel} · pay via Razorpay`
          : `${paidSoFar}Pay via Razorpay`;

  const registrationDue =
    !regPaid && registrationFee != null && (totalDue == null || totalDue > 0);

  return {
    programId: pid,
    programTitle: program?.title || 'Leadership Essentials Program',
    programLabel: (program?.title || 'LEADERSHIP ESSENTIALS PROGRAM').toUpperCase(),
    payStatus,
    statusLine,
    headline,
    subline,
    registrationPaid: regPaid,
    registrationDue,
    registrationFee,
    registrationFeeLabel: registrationFee != null ? formatInr(registrationFee) : '—',
    programBalance,
    programBalanceLabel: programBalance != null ? formatInr(programBalance) : balanceCleared ? formatInr(0) : '—',
    courseFee,
    courseFeeLabel: courseFee != null ? formatInr(courseFee) : null,
    feePaid,
    balanceCleared,
    // Pay online only with a real balance on record; otherwise she talks to the team.
    canPayOnline: payStatus !== PAYMENT_STATUS.PAID && programBalance != null,
    registrationPaidLabel: regPaidLabel || '—',
    balanceDueLabel: dueLabel || '—',
    txnLast4: txnLast4 ? String(txnLast4).slice(-4) : null,
    registrationTxn: regTxn,
    balanceNote: access.balanceNote || balanceDetailNote,
    progressPercent,
    showPayButton: payStatus !== PAYMENT_STATUS.PAID,
    balanceDue: !balanceCleared && (registrationDue || (programBalance != null && programBalance > 0)),
    batchSessions,
    batchHeading: batchHeadingLabel(profile, cmsBatch, pickedBatch),
    paymentUrl,
    supportPhone: profile?.supportPhone || access.supportPhone || null,
    payer: payerContact(profile, user),
  };
}

export { payerContact };

/** Programme balance counted as paid only after Razorpay capture (payment id on profile). */
export function programmeBalancePaid(profile, programId = 'lep') {
  const access = accessRow(profile, programId);
  const paymentId = access.razorpayPaymentId || profile?.razorpayPaymentId;
  return programPaymentStatus(profile, programId) === PAYMENT_STATUS.PAID && !!paymentId;
}

/** Local registration-fee receipt so Profile / Orders can show it without a Firestore uid. */
export function registrationFeeOrder(profile, user) {
  const vm = buildPaymentEnrollmentView(profile, user);
  const paidAt = profile?.programAccess?.[vm.programId]?.registrationPaidAt
    || profile?.registrationPaidAt
    || null; // no made-up date
  return {
    id: 'registration-fee',
    amountRupees: vm.registrationFee,
    programTitle: vm.programTitle,
    programId: vm.programId,
    description: `${vm.programTitle} — registration fee`,
    // No made-up numbers: rows with no value are left off the receipt.
    transactionId: vm.registrationTxn || null,
    receiptNumber: vm.txnLast4 ? `IL-REG-${vm.txnLast4}` : null,
    paidAt,
    payerName: lepFullName(profile) || user?.displayName || '',
    payerEmail: profile?.email || user?.email || '',
    payerPhone: profile?.phoneNumber || profile?.phone || user?.phoneNumber || '',
    currency: 'INR',
    uid: user?.uid || 'preview',
  };
}

function buildBatchSessionsFromEvents(events) {
  const upcoming = (events || [])
    .filter((e) => e.date)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 4);
  if (!upcoming.length) return null;
  return upcoming.map((ev, i) => ({
    dayLabel: `DAY ${i + 1}`,
    title: [ev.date, ev.time].filter(Boolean).join(' · '),
    subtitle: ev.description?.slice(0, 60) || 'Full day, live on Zoom',
    linkUrl: ev.linkUrl || ev.meetingUrl,
  }));
}
