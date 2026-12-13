import React, { useMemo } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import Pressable from '../../components/il/Press';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ILText from '../../components/il/ILText';
import { GlassBackBar } from '../../components/il/GlassHeader';
import { G, af } from '../../constants/guestTheme';
import { PAYMENT_STATUS } from '../../constants/programs';
import { courseTasks } from '../../constants/programCourseSlice';
import { useAuth } from '../../context/AuthContext';
import { usePrograms } from '../../context/ProgramsContext';
import { useCourseDemo } from '../../context/CourseDemoContext';
import { Page } from '../guest/GuestBits';
import Reanimated from 'react-native-reanimated';
import { SettingsGroup, SettingsRow } from '../../components/il/SettingsList';
import { CompletionRing, FillBar, usePop } from '../../components/il/ListMotion';
import {
  getEnrolledPrograms,
  learnerBatchLabel,
  learnerProgramDates,
  programPaymentStatus,
} from '../../utils/programAccess';
import { makeTaskDoneChecker } from '../../utils/taskDone';

/**
 * Certificates & program record — only what is recorded somewhere:
 * programme status, batch and dates, payments, tasks done from her submissions,
 * and each certificate's real state. No points, no invented attendance or time totals.
 */

const GREEN = '#1B7A4A';

/** The phase whose completion is the certificate. */
const FINAL_PHASE = { lep: 'certificate', '100bm': 'graduation', mbw: 'graduation' };
const LOCKED_COPY = {
  lep: 'Unlocks after your Final Evaluation',
  '100bm': 'Unlocks at Graduation',
  mbw: 'Unlocks at Graduation',
};

function niceDate(iso) {
  const d = iso ? new Date(`${String(iso).slice(0, 10)}T12:00:00`) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '';
}

function masterclassCertificateUrl(profile) {
  const access = profile?.programAccess || {};
  return (
    access.mc?.certificateUrl ||
    access.masterclass?.certificateUrl ||
    profile?.masterclassCertificateUrl ||
    null
  );
}

function certificateState(programId, paid, taskIsDone) {
  const tasks = courseTasks(programId, FINAL_PHASE[programId]);
  if (paid && tasks.length && tasks.every((t) => taskIsDone(programId, t.id))) {
    return { ready: true, text: 'Complete — your certificate is in My Program' };
  }
  return {
    ready: false,
    text: paid ? LOCKED_COPY[programId] || 'Unlocks when you complete the program' : 'Unlocks after full enrollment',
  };
}

/** One certificate: a ring that fills with her tasks, the seal inside, and what unlocks it. */
function CertificateRow({ label, title, text, ready, percent, last, onPress, index }) {
  const pop = usePop();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${title}: ${text}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 14,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: G.line,
      }}
    >
      <Reanimated.View entering={pop(index)}>
        <CompletionRing percent={ready ? 100 : percent} size={56} stroke={4}>
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: ready ? 'rgba(27,122,74,0.12)' : G.mutedFill,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name={ready ? 'workspace-premium' : 'lock-outline'} size={22} color={ready ? GREEN : G.meta} />
          </View>
        </CompletionRing>
      </Reanimated.View>
      <View style={{ flex: 1, marginLeft: 14 }}>
        <ILText role="label" color={G.ink} style={[af, { fontSize: 15 }]}>
          {label}
        </ILText>
        <ILText role="bodySm" color={ready ? GREEN : G.meta} style={[af, { fontSize: 12.5, lineHeight: 17, marginTop: 3 }]}>
          {text}
        </ILText>
      </View>
      {onPress ? <MaterialIcons name="chevron-right" size={20} color={G.meta} style={{ marginLeft: 6 }} /> : null}
    </Pressable>
  );
}

export default function CertificatesScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { progressByProgram, getTaskSubmission } = usePrograms();
  const demo = useCourseDemo();
  const taskIsDone = useMemo(
    () => makeTaskDoneChecker({ isDone: demo.isDone, getTaskSubmission }),
    [demo.isDone, demo.done, getTaskSubmission]
  );

  const programs = useMemo(() => getEnrolledPrograms(profile), [profile]);
  const mcUrl = masterclassCertificateUrl(profile);

  const records = programs.map((p) => {
    const pay = programPaymentStatus(profile, p.id);
    const paid = pay === PAYMENT_STATUS.PAID;
    const { start, end } = learnerProgramDates(profile, p.id);
    const progress = progressByProgram?.[p.id] || { done: 0, total: 0 };
    return {
      ...p,
      pay,
      paid,
      batch: learnerBatchLabel(profile, p.id),
      dates: start ? [niceDate(start), niceDate(end)].filter(Boolean).join(' → ') : '',
      progress,
      certificate: certificateState(p.id, paid, taskIsDone),
    };
  });

  return (
    <Page>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8) }}>
        <GlassBackBar title="Certificates & record" onBack={() => navigation.goBack()} />
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 16) + 28 }}
      >
        <SettingsGroup
          label="Certificates"
          note={records.length ? 'The ring fills as you finish your tasks.' : undefined}
          order={0}
        >
          {records.map((r, i) => (
            <CertificateRow
              key={r.id}
              index={i}
              label={r.title}
              title={r.shortLabel || r.code || r.title}
              text={r.certificate.text}
              ready={r.certificate.ready}
              percent={r.progress.total ? (r.progress.done / r.progress.total) * 100 : 0}
              last={i === records.length - 1 && !mcUrl}
              onPress={r.certificate.ready ? () => navigation.navigate('MyProgram') : undefined}
            />
          ))}
          {mcUrl ? (
            <CertificateRow
              index={records.length}
              label="Masterclass"
              title="Masterclass"
              text="Issued · view or download"
              ready
              percent={100}
              last
              onPress={() => Linking.openURL(mcUrl).catch(() => {})}
            />
          ) : null}
          {!records.length && !mcUrl ? (
            <ILText role="bodySm" color={G.meta} style={{ padding: 16, fontSize: 14, lineHeight: 20 }}>
              Your certificates appear here when you complete a program.
            </ILText>
          ) : null}
        </SettingsGroup>

        {records.map((r, i) => {
          const pct = r.progress.total ? Math.round((r.progress.done / r.progress.total) * 100) : 0;
          return (
            <SettingsGroup key={r.id} label={`${r.shortLabel || r.code || r.title} record`} order={i + 1}>
              <SettingsRow
                icon={r.paid ? 'verified' : 'how-to-reg'}
                tint={r.paid ? 'rgba(27,122,74,0.12)' : G.pink}
                iconColor={r.paid ? GREEN : G.cta}
                label="Status"
                value={r.paid ? 'Enrolled' : r.pay === PAYMENT_STATUS.REGISTER ? 'Registered' : 'Pending'}
                valueTone={r.paid ? 'good' : 'action'}
              />
              <SettingsRow icon="groups" tint="#E4EFEF" iconColor={G.dark} label="Batch" value={r.batch || 'Not chosen yet'} />
              {r.dates ? (
                <SettingsRow icon="event" tint="#E4EFEF" iconColor={G.dark} label="Dates" value={r.dates} />
              ) : null}
              <SettingsRow
                icon="receipt-long"
                tint="#FFEDD5"
                iconColor="#EA580C"
                label="Payment"
                value={r.paid ? 'Paid in full' : r.pay === PAYMENT_STATUS.REGISTER ? 'Balance due' : 'Registration due'}
                valueTone={r.paid ? 'good' : 'action'}
                onPress={() =>
                  r.paid
                    ? navigation.navigate('Orders')
                    : navigation.navigate('PaymentEnrollment', { programId: r.id })
                }
              />
              <SettingsRow
                icon="task-alt"
                tint={G.mutedFill}
                iconColor={G.ink}
                label="Tasks"
                sub={r.progress.total ? `${r.progress.done} of ${r.progress.total} done` : 'None open yet'}
                last
                right={r.progress.total ? <FillBar percent={pct} width={96} delay={400 + i * 120} /> : null}
              />
            </SettingsGroup>
          );
        })}
      </ScrollView>
    </Page>
  );
}
