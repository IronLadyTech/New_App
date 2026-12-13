import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StatusBar as RNStatusBar,
  View,
} from 'react-native';
import Pressable from '../../components/il/Press';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { useAuth } from '../../context/AuthContext';
import { useCourseDemo } from '../../context/CourseDemoContext';
import { lepFullName } from '../../utils/lepState';
import { PAYMENT_STATUS, PROGRAMS } from '../../constants/programs';
import { practiceKey } from '../../constants/practice';
import {
  isZohoBatchDateRange,
  learnerBhagText,
  learnerEnrollmentLabel,
  learnerLeadDetails,
  programPaymentStatus,
  programsOnProfile,
  zohoLeadBatchLabel,
} from '../../utils/programAccess';
import { pickAndSaveProfilePhoto } from '../../services/profilePhoto';
import { LepHeader, Page } from './LepBits';
import { SettingsGroup, SettingsRow } from '../../components/il/SettingsList';
import { CompletionRing, useCascade } from '../../components/il/ListMotion';
import Reanimated from 'react-native-reanimated';
import { useLepNav } from './useLepNav';
import { sortProgramsByCurrentBatch } from '../../utils/lepBatchHero';
import { useGlassHeaderPad } from '../../components/il/GlassHeader';
import { useNotificationBellBadge } from '../../hooks/useNotificationBellBadge';
import { useMyReceipts } from '../../hooks/useMyReceipts';
import { useLearnerCmsBatch } from '../../hooks/useLearnerCmsBatch';
import ChooseBatchDateScreen from '../auth/ChooseBatchDateScreen';
import { updateUserProfile } from '../../services/firestore';
import { lockLepBatchChoice } from '../../utils/lockLepBatch';
import { batchSyncStageLabel, batchZohoFeedback } from '../../utils/participantSyncMessage';
import { resolveLepBatchDateLine } from '../../utils/lepDeskBatchDate';
import { welcomeFieldsPayloadFromProfile } from '../../utils/pushWelcomeFieldsToZoho';
import { BATCH_ZOHO_SAVE_TIMEOUT_MS, saveWelcomeProfileFields } from '../../services/functions';
import { useLepPracticeStreak } from '../../hooks/useLepPracticeStreak';
import { useLepPhaseBadges } from '../../hooks/useLepPhaseBadges';
import {
  PaymentBillingCard,
  ProfileBhagCard,
  ProfileStrengthCard,
  profileStrengthPercent,
} from './LepProfileSections';
import { applyPendingOtaIfAny, checkOtaQuietly, otaDiagnosticsLine, otaLabel } from '../../hooks/useOtaUpdates';
import { useFocusEffect } from '@react-navigation/native';
import { togglePerfHud } from '../../utils/perfHud';

function hasMasterclassOnProfile(source) {
  if (!source) return false;
  if (source.masterclassRegistered === true || source.masterclassCompleted === true) return true;
  const mc = source.programAccess?.mc || source.programAccess?.masterclass;
  if (mc && (mc.paymentStatus || mc.certificateUrl || mc.completed)) return true;
  const programs = Array.isArray(source.programs) ? source.programs : [];
  return programs.some((p) => /master\s*class|^mc$/i.test(String(p)));
}

/** Profile menu — learner support & legal (no duplicate of Learn library). */
function profileMenuRows({ anyEnrolled, hasMasterclass }) {
  const rows = [];
  if (anyEnrolled) {
    rows.push({
      icon: 'workspace-premium',
      label: hasMasterclass ? 'Certificates & record' : 'Certificates & program record',
      go: 'goCertificates',
    });
  } else if (hasMasterclass) {
    rows.push({
      icon: 'workspace-premium',
      label: 'Masterclass Certificate',
      badge: '1 Issued',
      go: 'goCertificates',
    });
  }
  rows.push(
    {
      icon: 'notifications-none',
      label: 'Notifications',
      sub: 'Task due dates, live sessions, program updates',
      go: 'goNotifications',
      notify: true,
    },
    { icon: 'help-outline', label: 'Help & Support', go: 'goHelp' },
    { icon: 'shield', label: 'Privacy & data', go: 'goPrivacyCenter' },
    { icon: 'star-outline', label: 'Rate Iron Lady', go: 'goRateApp' }
  );
  return rows;
}

/** Learners whose welcome fields were re-sent to Zoho in this app run. */
const WELCOME_RESYNCED = new Set();

export default function LepProfileScreen({ route, navigation }) {
  const { profile, accountProfile, logout, user, patchProfile } = useAuth();
  // Opened from "Complete profile" or "Update your B-HAG": start at the top (B-HAG: open its editor).
  const scrollRef = useRef(null);
  const scrollTop = route?.params?.scrollTop;
  const openBhag = route?.params?.openBhag;
  useEffect(() => {
    if (scrollTop || openBhag) scrollRef.current?.scrollTo?.({ y: 0, animated: false });
  }, [scrollTop, openBhag]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const demo = useCourseDemo();
  const insets = useSafeAreaInsets();
  const headerPad = useGlassHeaderPad();
  const nav = useLepNav();
  const hasUnread = useNotificationBellBadge();
  const { orders: receiptRows } = useMyReceipts();
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const zohoWelcomeResyncRef = useRef(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const [localFacts, setLocalFacts] = useState({});
  const streak = useLepPracticeStreak();
  const { stamps } = useLepPhaseBadges();
  const [editSignal, setEditSignal] = useState(null);
  const [bhagSignal, setBhagSignal] = useState(0);
  const source = {
    ...(profile || {}),
    ...(accountProfile || {}),
    programAccess: {
      ...(profile?.programAccess || {}),
      ...(accountProfile?.programAccess || {}),
    },
    programs: accountProfile?.programs?.length ? accountProfile.programs : profile?.programs,
    program: accountProfile?.program || profile?.program,
  };

  useEffect(() => {
    if (!user?.uid || user.uid === 'preview' || zohoWelcomeResyncRef.current) return;
    // Once per app run, not per Profile screen: each new Profile screen used to call the server
    // (a Zoho write), and the profile update it brought back redrew the whole app.
    if (WELCOME_RESYNCED.has(user.uid)) return;
    const payload = welcomeFieldsPayloadFromProfile(source);
    if (!payload.city) return;
    zohoWelcomeResyncRef.current = true;
    WELCOME_RESYNCED.add(user.uid);
    saveWelcomeProfileFields(payload)
      .then((result) => {
        if (result?.zohoLeadId) patchProfile({ zohoLeadId: result.zohoLeadId });
      })
      .catch(() => {});
  }, [user?.uid, source?.city, source?.programAccess?.lep?.zohoBatchKey, patchProfile]);

  const programs = programsOnProfile(source);
  const anyEnrolled = programs.some((p) => programPaymentStatus(source, p.id) === PAYMENT_STATUS.PAID);
  const lead = learnerLeadDetails(source);
  const facts = {
    ...lead,
    displayName: source?.displayName || source?.name || lead.name || '',
    domain: source?.domain || lead.industry || source?.leadershipRole || '',
    salaryRange: source?.salaryRange || source?.zohoLead?.Annual_Income || '',
    linkedinUrl:
      source?.linkedinUrl || source?.linkedin || source?.zohoLead?.LinkedIn || '',
    ...localFacts,
  };
  const name = facts.name || lepFullName(profile);
  const practiceBhag = String(demo.getSubmission('lep', practiceKey('lep-bhag'))?.data?.note || '').trim();
  const bhag = localFacts.bhag || learnerBhagText(source) || practiceBhag || '';

  // Came here from the "Complete your profile" task: as soon as her profile reaches 100% (the
  // same four fields as the ring: city, field of work, experience, B-HAG), take her back to the
  // tab she came from. Only on the change to complete, never if it was complete already.
  const returnTo = route?.params?.returnTo;
  const profileComplete = Boolean(facts.city && (facts.domain || facts.industry) && facts.experience && bhag);
  const wasComplete = useRef(profileComplete);
  useEffect(() => {
    const before = wasComplete.current;
    wasComplete.current = profileComplete;
    if (!returnTo || before || !profileComplete) return;
    navigation.setParams({ returnTo: null });
    const t = setTimeout(() => navigation.getParent?.()?.navigate(returnTo), 700);
    return () => clearTimeout(t);
  }, [profileComplete, returnTo]);
  const lepProgram = programs.find((p) => p.id === PROGRAMS.LEP) || programs[0] || { id: 'lep', title: 'Leadership Essentials' };
  const hasMasterclass = hasMasterclassOnProfile(source);
  const menuRows = profileMenuRows({ anyEnrolled, hasMasterclass });
  const lepBatchLine = resolveLepBatchDateLine({
    profile: source,
    cmsBatch,
    zohoLive: zohoLeadBatchLabel(source, PROGRAMS.LEP),
  });

  const saveFacts = (partial) => {
    setLocalFacts((prev) => ({ ...prev, ...partial }));
    patchProfile(partial);
    if (user?.uid && user.uid !== 'preview') {
      updateUserProfile(user.uid, partial).catch(() => {});
    }
  };
  const strength = profileStrengthPercent({ ...facts, bhag });
  const years = String(facts.experience || '').trim();
  const coverBadges = [
    ...programs.map((p) => {
      const label = learnerEnrollmentLabel(source, p.id);
      return { text: `${p.code} ${label === 'Enrolled' ? 'Enrolled' : label === 'Registered' ? 'Registered' : 'Applicant'}`, warn: label !== 'Enrolled' };
    }),
    ...(hasMasterclass ? [{ text: 'Masterclass Registered' }] : []),
  ];

  const [payOpen, setPayOpen] = useState(null);
  const cascade = useCascade();
  const openFact = (key) => setEditSignal({ key, n: Date.now() });
  const aboutRows = [
    { key: 'displayName', icon: 'badge', label: 'Name on certificate', value: facts.displayName || facts.name || '', onPress: () => openFact('displayName') },
    { key: 'city', icon: 'location-city', label: 'City', value: facts.city || '', onPress: () => openFact('city') },
    { key: 'domain', icon: 'work-outline', label: 'Field of work', value: facts.domain || facts.industry || '', onPress: () => openFact('domain') },
    { key: 'experience', icon: 'timeline', label: 'Experience', value: years ? (/year/i.test(years) ? years : `${years} years`) : '', onPress: () => openFact('experience') },
    { key: 'bhag', icon: 'flag', label: 'My B-HAG', value: bhag, onPress: () => setBhagSignal(Date.now()) },
    { key: 'linkedinUrl', icon: 'link', label: 'LinkedIn', value: facts.linkedinUrl || '', optional: true, onPress: () => openFact('linkedinUrl') },
    { key: 'salaryRange', icon: 'payments', label: 'Annual income', value: facts.salaryRange || '', optional: true, onPress: () => openFact('salaryRange') },
  ];
  // Her latest real payment for one program (a Razorpay payment, not a pending order).
  const receiptFor = (programId) =>
    (receiptRows || []).find((row) => {
      if ((row.programId || PROGRAMS.LEP) !== programId) return false;
      if (row.status === 'failed' || row.status === 'refunded') return false;
      const payId =
        row.razorpayPaymentId ||
        (row.transactionId && !String(row.transactionId).startsWith('order_') ? row.transactionId : null);
      return !!payId && payId !== 'registration-fee';
    }) || null;
  // One block per program she is registered or enrolled in (LEP, 100BM, MBW …), current batch first.
  const profilePrograms = programs.length ? sortProgramsByCurrentBatch(source, programs) : [lepProgram];
  const programBlocks = profilePrograms.map((program) => {
    const isLep = program.id === PROGRAMS.LEP;
    const enrolled = learnerEnrollmentLabel(source, program.id) === 'Enrolled';
    const paid = programPaymentStatus(source, program.id) === PAYMENT_STATUS.PAID;
    const zohoDates = zohoLeadBatchLabel(source, program.id) || '';
    const dateLine = isLep ? lepBatchLine?.dateLine : isZohoBatchDateRange(zohoDates) ? zohoDates : '';
    const rows = [
      {
        key: 'status',
        icon: enrolled ? 'verified' : 'how-to-reg',
        label: enrolled ? 'Enrolled' : 'Registered',
        value: enrolled ? '' : 'Complete enrollment',
        valueTone: enrolled ? null : 'action',
        onPress: enrolled ? undefined : () => nav.goEnrollIn(program.id),
      },
      {
        key: 'batch',
        icon: 'event',
        label: 'Batch',
        value: dateLine || (isLep && !enrolled ? 'Choose a date' : 'Not set yet'),
        valueTone: dateLine ? null : isLep && !enrolled ? 'action' : null,
        onPress: isLep ? (enrolled ? nav.goSchedule : () => setBatchOpen(true)) : undefined,
      },
      {
        key: 'pay',
        icon: 'receipt-long',
        label: 'Payment & receipts',
        value: paid ? (receiptFor(program.id) ? 'Paid · receipt' : 'Paid') : 'Due',
        valueTone: paid ? 'good' : 'action',
        onPress: () => setPayOpen((open) => (open === program.id ? null : program.id)),
        expanded:
          payOpen === program.id ? (
            <PaymentBillingCard
              bare
              program={program}
              source={source}
              latest={receiptFor(program.id)}
              onPay={() => nav.goEnrollIn(program.id)}
              onReceipt={nav.goReceipt}
            />
          ) : null,
      },
    ];
    return { program, rows };
  });
  const progressRow = anyEnrolled
    ? {
        key: 'progress',
        icon: 'local-fire-department',
        label: 'Progress & streak',
        value:
          streak.currentStreak > 0
            ? `${streak.currentStreak}-day streak`
            : `${stamps.filter((x) => x.state === 'stamped').length}/${stamps.length} phases`,
        onPress: nav.goProgress,
      }
    : null;
  const accountRows = [
    ...menuRows,
    { icon: 'tune', label: 'Reminders', sub: '', go: 'goNudges' },
  ];

  const photoUrl = profile?.photoURL || '';
  const initial = String(name || '?').trim().charAt(0).toUpperCase();

  const onPickPhoto = async () => {
    if (!user?.uid || uploadingPhoto) return;
    setUploadingPhoto(true);
    try {
      const photoURL = await pickAndSaveProfilePhoto(user.uid);
      if (photoURL) patchProfile({ photoURL });
    } catch (err) {
      Alert.alert(
        'Photo',
        err?.code === 'permission' ? err.message : 'Could not upload that photo. Try again.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const onLogout = () => {
    if (Platform.OS === 'web') {
      logout();
      return;
    }
    Alert.alert('Log out', 'Sign out of Iron Lady?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  const onDeleteAccount = () => {
    Alert.alert(
      'Delete account',
      'Email askanakanksha@iamironlady.com to delete your account. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Email support',
          style: 'destructive',
          onPress: () =>
            Linking.openURL(
              'mailto:askanakanksha@iamironlady.com?subject=Delete%20my%20Iron%20Lady%20account'
            ).catch(() => {}),
        },
      ]
    );
  };

  const appVersion = Constants.expoConfig?.version || '1.0.0';
  const runtimeVersion =
    Constants.expoConfig?.runtimeVersion || Constants.expoConfig?.android?.runtimeVersion || '';
  // Which over-the-air update this phone runs, so a fix can be checked on the device.
  const ota = otaLabel();
  const [otaHint, setOtaHint] = useState(() => otaDiagnosticsLine());

  // Download may finish after launch (launch wait is 0ms); applying on Profile avoids stale "yesterday" ids.
  useFocusEffect(
    React.useCallback(() => {
      let cancelled = false;
      (async () => {
        if (!cancelled) {
          await checkOtaQuietly();
          if (!cancelled) setOtaHint(otaDiagnosticsLine());
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [])
  );
  const buildNumber =
    Constants.expoConfig?.android?.versionCode ||
    Constants.expoConfig?.ios?.buildNumber ||
    '';

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    RNStatusBar.setBarStyle('dark-content');
    return undefined;
  }, []);

  // Her new dates show at once (patchProfile) and are saved to her profile in a second;
  // the Zoho Lead update can take up to a minute, so it carries on after the screen closes.
  // She hears about Zoho only if it reports a problem — once.
  const lockBatch = (picked) => {
    setBatchOpen(false);
    lockLepBatchChoice({ user, profile: source, patchProfile, picked, silent: true })
      .then((result) => {
        const feedback = batchZohoFeedback(result?.zoho);
        if (feedback.showAlert && feedback.message) Alert.alert('Batch saved', feedback.message);
        if (__DEV__ && result?.zoho) {
          console.warn('[batch change]', batchSyncStageLabel(result.zoho), result.zohoBatchKey);
        }
      })
      .catch(() => {
        Alert.alert('Batch', 'Could not save that batch date. Check your connection and try again.');
      });
  };

  const onMenuPress = (row) => {
    const action = row.go && nav[row.go];
    if (typeof action === 'function') {
      action();
      return;
    }
    Alert.alert(row.label, 'This option is not available right now.');
  };

  return (
    <View style={{ flex: 1 }}>
    <Page>
      <StatusBar style="dark" translucent backgroundColor="transparent" />
      <LepHeader
        floating
        scrim={false}
        photoUrl={profile?.photoURL}
        onNotifications={nav.goNotifications}
        onProfile={() => {}}
      />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: 0,
          paddingHorizontal: 20,
          paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 24) + 24,
        }}
      >
        <View style={{ paddingTop: headerPad + 18 }}>
          <ILText role="display" color={G.ink} style={[af, { fontFamily: IL_FONTS.display, fontSize: 30, lineHeight: 36 }]}>
            Profile
          </ILText>
        </View>

        {/* Who she is: photo (tap to change) and name */}
        <Reanimated.View entering={cascade(0)} style={{ marginTop: 14, backgroundColor: G.white, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center' }}>
          <Pressable
            onPress={onPickPhoto}
            disabled={uploadingPhoto}
            accessibilityRole="button"
            accessibilityLabel={`${photoUrl ? 'Change' : 'Add'} profile photo. Profile ${strength}% complete`}
          >
            <CompletionRing percent={strength} size={80}>
              {photoUrl ? (
                <Image source={{ uri: photoUrl }} style={{ width: 66, height: 66, borderRadius: 33, opacity: uploadingPhoto ? 0.55 : 1 }} />
              ) : (
                <View style={{ width: 66, height: 66, borderRadius: 33, backgroundColor: G.dark, alignItems: 'center', justifyContent: 'center' }}>
                  <ILText role="display" color="#FFFFFF" style={[af, { fontFamily: IL_FONTS.display, fontSize: 28, lineHeight: 34 }]}>
                    {initial}
                  </ILText>
                </View>
              )}
            </CompletionRing>
            <View style={{ position: 'absolute', right: 0, bottom: 0, width: 26, height: 26, borderRadius: 13, backgroundColor: G.cta, borderWidth: 2, borderColor: G.white, alignItems: 'center', justifyContent: 'center' }}>
              <MaterialIcons name="photo-camera" size={13} color="#FFFFFF" />
            </View>
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <ILText role="title" color={G.ink} numberOfLines={2} style={[af, { fontFamily: IL_FONTS.display, fontSize: 22, lineHeight: 27 }]}>
              {name}
            </ILText>
            <ILText role="bodySm" color={strength >= 100 ? '#1B7A4A' : G.cta} style={[af, { fontSize: 12, marginTop: 2 }]}>
              {strength >= 100 ? 'Profile complete' : `Profile ${strength}% complete`}
            </ILText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {coverBadges.map((b) => (
                <View key={b.text} style={{ borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: b.warn ? G.pink : '#E3EEE8' }}>
                  <ILText role="label" color={b.warn ? G.cta : '#1B7A4A'} style={[af, { fontSize: 11 }]}>
                    {b.text}
                  </ILText>
                </View>
              ))}
            </View>
          </View>
        </Reanimated.View>

        <SettingsGroup order={1} label="About me" note="Your cohort and mentors see these.">
          {aboutRows.map((row, i) => (
            <SettingsRow
              key={row.key}
              icon={row.icon}
              tint={G.pink}
              iconColor={G.cta}
              label={row.label}
              value={row.value}
              optional={row.optional}
              fillable
              last={i === aboutRows.length - 1}
              onPress={row.onPress}
            />
          ))}
        </SettingsGroup>

        {programBlocks.map((block, bi) => (
          <SettingsGroup key={block.program.id} label={block.program.title} order={2 + bi}>
            {block.rows.map((row, i) => (
              <React.Fragment key={row.key}>
                <SettingsRow
                  icon={row.icon}
                  tint="#E4EFEF"
                  iconColor={G.dark}
                  label={row.label}
                  value={row.value}
                  valueTone={row.valueTone}
                  expanded={row.expanded}
                  last={i === block.rows.length - 1 && !row.expanded}
                  onPress={row.onPress}
                />
                {row.expanded ? <View style={{ paddingHorizontal: 12, paddingBottom: 12 }}>{row.expanded}</View> : null}
              </React.Fragment>
            ))}
          </SettingsGroup>
        ))}

        {progressRow ? (
          <SettingsGroup label="My progress" order={2 + programBlocks.length}>
            <SettingsRow
              icon={progressRow.icon}
              tint="#FFEDD5"
              iconColor="#EA580C"
              label={progressRow.label}
              value={progressRow.value}
              onPress={progressRow.onPress}
              last
            />
          </SettingsGroup>
        ) : null}

        <SettingsGroup label="Account" order={3 + programBlocks.length}>
          {accountRows.map((row, i) => (
            <SettingsRow
              key={row.label}
              icon={row.icon}
              tint={G.mutedFill}
              iconColor={G.ink}
              label={row.label}
              value={row.badge || ''}
              dot={row.notify && hasUnread}
              last={i === accountRows.length - 1}
              onPress={() => onMenuPress(row)}
            />
          ))}
        </SettingsGroup>

        <ProfileStrengthCard editorOnly facts={{ ...facts, bhag }} onSaved={saveFacts} editSignal={editSignal} />
        <ProfileBhagCard editorOnly bhag={bhag} openSignal={bhagSignal || openBhag} field={facts.domain} onSaved={saveFacts} />

        <View style={{ marginTop: 22, backgroundColor: G.white, borderRadius: 18, overflow: 'hidden' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Log out"
            onPress={onLogout}
            style={{ minHeight: 52, alignItems: 'center', justifyContent: 'center' }}
          >
            <ILText role="label" color={G.cta} style={{ fontSize: 16 }}>
              Log out
            </ILText>
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete account"
          onPress={onDeleteAccount}
          style={{ marginTop: 6, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <ILText role="bodySm" color={G.meta} style={{ fontSize: 13 }}>
            Delete account
          </ILText>
        </Pressable>
        <Pressable
          style={{ marginTop: 10, marginBottom: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Check for app update"
          // Long-press: on-screen speed meter for testing (tab switch times, JS thread stalls).
          onLongPress={togglePerfHud}
          delayLongPress={600}
          onPress={async () => {
            await applyPendingOtaIfAny();
            setOtaHint(otaDiagnosticsLine());
          }}
        >
          <ILText role="bodySm" color={G.meta} style={{ textAlign: 'center', fontSize: 11 }}>
            {`Iron Lady · Version ${appVersion}${runtimeVersion ? ` · runtime ${runtimeVersion}` : ''}${buildNumber ? ` (build ${buildNumber})` : ''}${ota ? ` · ${ota}` : ''}`}
          </ILText>
          {otaHint ? (
            <ILText role="bodySm" color={G.meta} style={{ textAlign: 'center', fontSize: 10, marginTop: 4 }}>
              {`Tap to check update · ${otaHint}`}
            </ILText>
          ) : null}
        </Pressable>
      </ScrollView>
    </Page>
    {batchOpen ? (
      <Modal
        visible
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setBatchOpen(false)}
      >
        <ChooseBatchDateScreen
          allowChange
          onBack={() => setBatchOpen(false)}
          onLock={lockBatch}
        />
      </Modal>
    ) : null}
    </View>
  );
}
