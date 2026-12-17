import React, { useEffect, useState } from 'react';
import { Alert, Image, Linking, Platform, Share, Switch, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import Reanimated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Pressable from '../../components/il/Press';
import ILText from '../../components/il/ILText';
import { RevealScrollView } from '../../components/il/RevealScroll';
import { SettingsGroup, SettingsRow } from '../../components/il/SettingsList';
import { BrandArt } from '../../components/guest/BrandBackdrop';
import ProfileSheet from '../../components/guest/ProfileSheet';
import { REGISTRATION_TITLES } from '../../components/payment/RegistrationDoneView';
import { SUPPORT_CONTACTS } from '../../constants/supportContacts';
import { LMS_HOST } from '../../constants/lmsHost';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { useRegistrationPayment } from '../../hooks/useRegistrationPayment';
import { otaLabel } from '../../hooks/useOtaUpdates';
import { cachedGuestPassNo } from '../../services/appGuest';
import { dayState, doneCount, nextDay, opensLabel, useGuestChallenge } from '../../services/guestChallenge';
import { clearGuestProfile, pickGuestPhoto, saveGuestProfile, useGuestProfile } from '../../services/guestProfile';
import { guestReminderOn, setGuestReminder } from '../../services/guestReminder';
import { useRegistration } from '../../services/registrations';
import { showAlert } from '../../utils/showAlert';
import { GuestBackBar, Page } from './GuestBits';
import { useGuestActions } from './useGuestActions';

const RED = '#C8161D';

/** What she wants next, and the program that takes her there (the words of "Which program"). */
const NEXT = {
  'To find my voice and my worth': { id: 'mc', name: 'the Masterclass' },
  'A promotion, a raise or a comeback': { id: 'lep', name: 'the Leadership Essentials Program' },
  'A seat on a board': { id: '100bm', name: '100 Board Members' },
  'The C-suite, and to stay there': { id: 'mbw', name: 'Master of Business Warfare' },
};

const ASK = {
  name: { key: 'name', title: 'What Is Your Name?', hint: 'Your full name', max: 60 },
  city: { key: 'city', title: 'Which City Do You Live In?', hint: 'For example, Bengaluru', max: 40 },
  work: { key: 'work', title: 'What Do You Do?', hint: 'For example, HR manager', max: 60 },
  experience: {
    key: 'experience',
    title: 'How Many Years Have You Worked?',
    options: ['Just starting', '1 to 5 years', '6 to 10 years', '11 to 15 years', '16 to 20 years', 'More than 20 years', 'On a career break'],
  },
  next: { key: 'next', title: 'What Do You Want Next?', options: Object.keys(NEXT) },
  goal: { key: 'goal', title: 'What Is Your Big Goal?', hint: 'For example, lead a team of 100 by 2028', long: true, max: 160 },
};

const ABOUT = [
  ['name', 'badge', 'Name'],
  ['city', 'location-city', 'City'],
  ['work', 'work-outline', 'Work'],
  ['experience', 'timeline', 'Experience'],
];

const ARing = Reanimated.createAnimatedComponent(Circle);

/** Her photo inside a ring that fills as her profile does. */
function Face({ p, onPress }) {
  const S = 104;
  const r = 49;
  const around = 2 * Math.PI * r;
  const reduced = useReducedMotion();
  const fill = useSharedValue(0);
  const part = p.done / p.total;
  useEffect(() => {
    fill.value = reduced ? part : withTiming(part, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [part, reduced, fill]);
  const ring = useAnimatedProps(() => ({ strokeDashoffset: around * (1 - fill.value) }));
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={p.photo ? 'Change your photo' : 'Add your photo'} style={{ width: S, height: S }}>
      <Svg width={S} height={S} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={S / 2} cy={S / 2} r={r} stroke="rgba(255,255,255,0.22)" strokeWidth={5} fill="none" />
        <ARing cx={S / 2} cy={S / 2} r={r} stroke="#ED1D24" strokeWidth={5} strokeLinecap="round" strokeDasharray={`${around}`} animatedProps={ring} fill="none" />
      </Svg>
      <View style={{ position: 'absolute', top: 10, left: 10, width: 84, height: 84, borderRadius: 42, overflow: 'hidden', backgroundColor: G.pink, alignItems: 'center', justifyContent: 'center' }}>
        {p.photoUri ? (
          <Image source={{ uri: p.photoUri }} style={{ width: 84, height: 84 }} />
        ) : p.first ? (
          <ILText role="display" color={RED} maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 38, lineHeight: 50 }}>
            {p.first.charAt(0).toUpperCase()}
          </ILText>
        ) : (
          <MaterialIcons name="person" size={44} color={RED} />
        )}
      </View>
      <View style={{ position: 'absolute', right: 0, bottom: 2, width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <MaterialIcons name="photo-camera" size={18} color={G.ink} />
      </View>
    </Pressable>
  );
}

const indian = (n) => String(n).replace(/(\d)(?=(\d{2})*\d{3}$)/g, '$1,');

/** A guest's profile: who she is, where she is going, what she has booked and finished. */
export default function GuestMeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const p = useGuestProfile();
  const { findRegistration, goProgram, goChallenge } = useGuestActions();
  const { progress, now } = useGuestChallenge();
  const pay = useRegistrationPayment();
  const mc = useRegistration('mc');
  const lep = useRegistration('lep');
  const bm = useRegistration('100bm');
  const mbw = useRegistration('mbw');
  const booked = [mc, lep, bm, mbw].filter(Boolean);
  const [ask, setAsk] = useState(null);
  const [passNo, setPassNo] = useState(null);
  const [remind, setRemind] = useState(true);
  useEffect(() => {
    cachedGuestPassNo().then(setPassNo);
    guestReminderOn().then(setRemind);
  }, []);

  const days = doneCount(progress);
  const day = nextDay(progress, now);
  const ready = day && dayState(progress, day, now) === 'open';
  const path = NEXT[p.next];
  const left = p.total - p.done;

  const photo = async () => {
    try {
      await pickGuestPhoto();
    } catch (err) {
      showAlert('Photo', err?.code === 'permission' ? err.message : 'Could not open that photo. Please try another one.');
    }
  };
  const reminder = async (on) => {
    setRemind(on);
    const res = await setGuestReminder(on, { name: p.name });
    if (on && res?.reason === 'denied') {
      setRemind(false);
      showAlert('Turn on notifications', 'Allow notifications for Iron Lady in your phone settings, then switch this on again.');
    }
  };
  const legal = (page) => Linking.openURL(`${LMS_HOST}/${page}`).catch(() => {});
  const clear = () => {
    const text = 'This removes your photo, name, goal and other details from this phone. Your bookings stay.';
    if (Platform.OS === 'web') {
      if (window.confirm(text)) clearGuestProfile();
      return;
    }
    Alert.alert('Clear my details?', text, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearGuestProfile },
    ]);
  };
  const row = { tint: G.mutedFill, iconColor: G.ink };

  return (
    <Page>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8) }}>
        <GuestBackBar title="My Profile" onBack={() => navigation.goBack()} />
      </View>
      <RevealScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 16) + 20 }}>
        <Card p={p} passNo={passNo} left={left} onPhoto={photo} onName={() => setAsk(ASK.name)} onFill={() => setAsk(ASK[['name', 'city', 'work', 'experience', 'next', 'goal'].find((k) => !p[k])] || null)} />

        <Pressable
          onPress={() => setAsk(ASK.goal)}
          accessibilityRole="button"
          accessibilityLabel={p.goal ? `My big goal: ${p.goal}. Change it` : 'Write your big goal'}
          style={{ marginTop: 14, borderRadius: 24, backgroundColor: G.pink, padding: 20 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <ILText role="label" color={RED} style={{ fontSize: 16, lineHeight: 22 }}>
              My Big Goal
            </ILText>
            <MaterialIcons name={p.goal ? 'edit' : 'add'} size={22} color={RED} />
          </View>
          <ILText role="title" color={G.ink} style={{ marginTop: 6, fontFamily: IL_FONTS.displayBold, fontSize: 24, lineHeight: 33, letterSpacing: -0.3 }}>
            {p.goal || 'Write the goal you have not said out loud yet.'}
          </ILText>
        </Pressable>

        <SettingsGroup label="About Me" note="Your photo, work and goals stay on this phone." order={1}>
          {ABOUT.map(([key, icon, label]) => (
            <SettingsRow key={key} {...row} icon={icon} label={label} value={p[key] || ''} fillable onPress={() => setAsk(ASK[key])} />
          ))}
          <SettingsRow {...row} icon="flag" label="What I want next" sub={p.next || ''} value={p.next ? ' ' : ''} fillable last onPress={() => setAsk(ASK.next)} />
        </SettingsGroup>

        {path ? (
          <Pressable
            onPress={() => goProgram(path.id)}
            accessibilityRole="button"
            style={{ marginTop: 12, borderRadius: 20, backgroundColor: RED, padding: 18, flexDirection: 'row', alignItems: 'center' }}
          >
            <View style={{ flex: 1 }}>
              <ILText role="label" color="#FFFFFF" style={{ fontSize: 15, lineHeight: 21 }}>
                Your next step
              </ILText>
              <ILText role="title" color="#FFFFFF" style={{ marginTop: 2, fontFamily: IL_FONTS.displayBold, fontSize: 20, lineHeight: 28 }}>
                {`See ${path.name}`}
              </ILText>
            </View>
            <MaterialIcons name="arrow-forward" size={24} color="#FFFFFF" style={{ marginLeft: 12 }} />
          </Pressable>
        ) : null}

        <SettingsGroup label="My Bookings" order={2}>
          {booked.length ? (
            booked.map((reg, i) => (
              <SettingsRow
                key={reg.programId}
                icon="confirmation-number"
                tint="#E4F3EA"
                iconColor="#1B7A4A"
                label={REGISTRATION_TITLES[reg.programId] || 'Iron Lady'}
                sub={reg.programId === 'mc' ? 'Dates, joining links and receipt' : 'Details and receipt'}
                last={i === booked.length - 1}
                onPress={() => pay.show(reg)}
              />
            ))
          ) : (
            <SettingsRow {...row} icon="confirmation-number" label="No bookings yet" sub="Start with the two-evening Masterclass" last onPress={() => goProgram('mc')} />
          )}
        </SettingsGroup>

        <Pressable
          onPress={goChallenge}
          accessibilityRole="button"
          accessibilityLabel={`4-Day Challenge. ${days} of 4 days done`}
          style={{ marginTop: 22, borderRadius: 24, backgroundColor: G.white, padding: 18 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <ILText role="title" color={G.ink} style={{ flex: 1, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 30 }}>
              4-Day Challenge
            </ILText>
            <MaterialIcons name="chevron-right" size={24} color={G.ink} />
          </View>
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            {[1, 2, 3, 4].map((n) => {
              const did = Boolean(progress.doneAt?.[n]);
              return (
                <View key={n} style={{ flex: 1, height: 44, marginRight: n < 4 ? 6 : 0, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: did ? RED : G.pink }}>
                  {did ? (
                    <MaterialIcons name="check" size={22} color="#FFFFFF" />
                  ) : (
                    <ILText role="label" color={G.ink} maxFontSizeMultiplier={1.1} style={{ fontSize: 15, lineHeight: 21 }}>
                      {`Day ${n}`}
                    </ILText>
                  )}
                </View>
              );
            })}
          </View>
          <ILText role="body" color={G.body} style={{ marginTop: 10, fontSize: 15, lineHeight: 22 }}>
            {days === 4 ? 'You finished all four days.' : !progress.startedAt ? 'Free. Ten minutes a day.' : ready ? `Day ${day} is ready for you.` : `Day ${day}: ${opensLabel(progress, day, now)}`}
          </ILText>
        </Pressable>

        <SettingsGroup label="App" order={3}>
          {Platform.OS === 'web' ? null : (
            <SettingsRow
              {...row}
              icon="notifications-none"
              label="Evening reminder"
              right={<Switch value={remind} onValueChange={reminder} trackColor={{ true: RED, false: '#C9C5B8' }} thumbColor="#FFFFFF" accessibilityLabel="Evening reminder" />}
            />
          )}
          <SettingsRow {...row} icon="inbox" label="Notifications" onPress={() => navigation.navigate('Notifications')} />
          <SettingsRow {...row} icon="info-outline" label="About Iron Lady" onPress={() => navigation.navigate('AboutIronLady')} />
          <SettingsRow
            {...row}
            icon="share"
            label="Share with a friend"
            last
            onPress={() => Share.share({ message: 'I am exploring Iron Lady, India’s leadership platform for women. Have a look: https://iamironlady.com' }).catch(() => {})}
          />
        </SettingsGroup>

        <SettingsGroup label="Help" order={4}>
          <SettingsRow {...row} icon="call" label="Any Queries? Call Us" onPress={() => Linking.openURL(`tel:${SUPPORT_CONTACTS[0].tel}`).catch(() => {})} />
          <SettingsRow {...row} icon="policy" label="Privacy policy" onPress={() => legal('privacy')} />
          <SettingsRow {...row} icon="gavel" label="Terms of use" last onPress={() => legal('terms')} />
        </SettingsGroup>

        <SettingsGroup label="Account" order={5}>
          <SettingsRow {...row} icon="how-to-reg" label="Already registered? Sign in" onPress={findRegistration} />
          <SettingsRow {...row} icon="delete-outline" label="Clear my details" last onPress={clear} />
        </SettingsGroup>

        {otaLabel() ? (
          <ILText role="bodySm" color={G.meta} align="center" style={{ marginTop: 18, fontSize: 12 }}>
            {otaLabel()}
          </ILText>
        ) : null}
      </RevealScrollView>
      <ProfileSheet ask={ask} value={ask ? p[ask.key] : ''} onSave={(key, v) => saveGuestProfile({ [key]: v })} onClose={() => setAsk(null)} />
      {pay.overlays}
    </Page>
  );
}

/** The top card: her photo, her name, her pass number and how much of the profile is filled. */
function Card({ p, passNo, left, onPhoto, onName, onFill }) {
  const [box, setBox] = useState(null);
  const phone = String(p.phone || '').replace(/\D/g, '').slice(-10);
  // A long name gets smaller letters, so it is never cut.
  const longest = Math.max(0, ...String(p.name || '').split(/\s+/).map((w) => w.length));
  const size = longest > 11 ? 16 : longest > 8 ? 20 : 26;
  return (
    <View
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setBox((b) => (b && b.w === width && Math.abs(b.h - height) < 1 ? b : { w: width, h: height }));
      }}
      style={{ borderRadius: 28, overflow: 'hidden', backgroundColor: G.dark, padding: 18 }}
    >
      {box ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0 }}>
          <BrandArt w={box.w} h={box.h} from="#174858" to="#0B2A35" />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Face p={p} onPress={onPhoto} />
        <Pressable onPress={onName} accessibilityRole="button" accessibilityLabel={p.name ? `${p.name}. Change your name` : 'Add your name'} style={{ flex: 1, marginLeft: 16, minHeight: 44, justifyContent: 'center' }}>
          <ILText role="display" color="#FFFFFF" numberOfLines={3} maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: size, lineHeight: Math.round(size * 1.3), letterSpacing: -0.5 }}>
            {p.name || 'Add Your Name'}
          </ILText>
          {phone.length === 10 ? (
            <ILText role="body" color="#FFFFFF" style={{ marginTop: 3, fontSize: 15, lineHeight: 21 }}>
              {`+91 ${phone.slice(0, 5)} ${phone.slice(5)}`}
            </ILText>
          ) : null}
          {passNo ? (
            <ILText role="label" color={G.pink} style={{ marginTop: 3, fontSize: 15, lineHeight: 21 }}>
              {`Guest Pass No. ${indian(passNo)}`}
            </ILText>
          ) : null}
        </Pressable>
      </View>
      {p.ready && left > 0 ? (
        <Pressable
          onPress={p.name && p.city && p.work && p.experience && p.next && p.goal ? onPhoto : onFill}
          accessibilityRole="button"
          style={{ marginTop: 16, minHeight: 48, borderRadius: 24, backgroundColor: '#D3151C', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
        >
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 22 }}>
            {left === p.total ? 'Create My Profile' : `Complete My Profile: ${left} Left`}
          </ILText>
        </Pressable>
      ) : null}
    </View>
  );
}
