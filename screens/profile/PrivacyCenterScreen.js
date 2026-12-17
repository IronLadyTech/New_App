import React, { useState } from 'react';
import { Alert, Linking, ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated from 'react-native-reanimated';
import ILText from '../../components/il/ILText';
import { G } from '../../constants/guestTheme';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { GuestBackBar } from '../guest/GuestBits';
import { Page } from '../lep/LepBits';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import { LMS_HOST } from '../../constants/lmsHost';
import { IRON_LADY_SUPPORT_EMAIL } from '../../constants/profileSupport';
import { SettingsAnswer, SettingsDisclosure, SettingsGroup, SettingsRow } from '../../components/il/SettingsList';
import { useCascade, usePop } from '../../components/il/ListMotion';

const TOPICS = [
  {
    icon: 'folder-shared',
    tint: '#E4EFEF',
    color: G.dark,
    title: 'Data we use to run your program',
    body:
      'Account: mobile number, name, email when provided, profile photo if you add one. Program: batch, tasks, submissions, progress, and certificates. We use this to deliver LEP and related programs — not for unrelated advertising.',
  },
  {
    icon: 'notifications-none',
    tint: '#FFEDD5',
    color: '#EA580C',
    title: 'Notifications & reminders',
    body:
      'Push and in-app alerts for live sessions, due tasks, cohort updates, and IL Guide nudges. You can turn off push in your phone settings; some program messages may still appear in the in-app inbox.',
  },
  {
    icon: 'timeline',
    tint: '#E4EFEF',
    color: G.dark,
    title: 'How you use the app',
    body:
      'We count the pages you open, the time you spend and the main buttons you tap, to improve the app and help you keep up. We never record what you type this way.',
  },
  {
    icon: 'delete-outline',
    tint: G.pink,
    color: G.cta,
    title: 'Delete your account',
    body:
      'Profile → Delete account emails support to remove your account. This cannot be undone. Save anything you need (certificates, receipts) before you ask for deletion.',
  },
];

const PROMISES = [
  { icon: 'school', text: 'Used to run your program' },
  { icon: 'block', text: 'Not for unrelated ads' },
  { icon: 'delete-sweep', text: 'Delete any time' },
];

async function emailPrivacy() {
  const url = `mailto:${IRON_LADY_SUPPORT_EMAIL}?subject=${encodeURIComponent('Privacy or data request')}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Email us', `Write to ${IRON_LADY_SUPPORT_EMAIL} from your mail app.`);
  }
}

/** Plain-language privacy: three promises up top, details that open in place, then the legal text. */
export default function PrivacyCenterScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const cascade = useCascade();
  const pop = usePop();
  const [open, setOpen] = useState(null);

  return (
    <Page>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8) }}>
        <GuestBackBar title="Privacy & data" onBack={() => navigation.goBack()} />
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: LIQUID_TAB_PAD + Math.max(insets.bottom, 16),
        }}
      >
        <Reanimated.View
          entering={cascade(0)}
          style={{ marginTop: 16, borderRadius: 20, backgroundColor: G.white, padding: 18 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: '#E4EFEF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="verified-user" size={22} color={G.dark} />
            </View>
            <ILText
              role="title"
              color={G.ink}
              style={{ marginLeft: 12, flex: 1, fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26 }}
            >
              Your data, in plain words
            </ILText>
          </View>
          <View style={{ flexDirection: 'row', marginTop: 16 }}>
            {PROMISES.map((p, i) => (
              <Reanimated.View
                key={p.text}
                entering={pop(i)}
                style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4 }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: G.mutedFill,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons name={p.icon} size={18} color={G.dark} />
                </View>
                <ILText
                  role="bodySm"
                  color={G.ink}
                  style={{ marginTop: 8, fontSize: 12, lineHeight: 16, textAlign: 'center' }}
                >
                  {p.text}
                </ILText>
              </Reanimated.View>
            ))}
          </View>
        </Reanimated.View>

        <SettingsGroup label="What happens to your data" note="Tap a topic to read more." order={1}>
          {TOPICS.map((t, i) => (
            <SettingsDisclosure
              key={t.title}
              icon={t.icon}
              tint={t.tint}
              iconColor={t.color}
              label={t.title}
              open={open === i}
              onToggle={() => setOpen((cur) => (cur === i ? null : i))}
              last={i === TOPICS.length - 1}
            >
              <SettingsAnswer>{t.body}</SettingsAnswer>
            </SettingsDisclosure>
          ))}
        </SettingsGroup>

        <SettingsGroup label="Full legal text" order={2}>
          <SettingsRow
            icon="policy"
            tint={G.mutedFill}
            iconColor={G.ink}
            label="Privacy policy"
            onPress={() => navigation.navigate('LegalWeb', { url: `${LMS_HOST}/privacy`, title: 'Privacy' })}
          />
          <SettingsRow
            icon="gavel"
            tint={G.mutedFill}
            iconColor={G.ink}
            label="Terms of use"
            last
            onPress={() => navigation.navigate('LegalWeb', { url: `${LMS_HOST}/terms`, title: 'Terms' })}
          />
        </SettingsGroup>

        <SettingsGroup label="Questions" order={3}>
          <SettingsRow
            icon="mail-outline"
            tint="#FFEDD5"
            iconColor="#EA580C"
            label="Privacy or data request"
            sub={IRON_LADY_SUPPORT_EMAIL}
            last
            onPress={emailPrivacy}
          />
        </SettingsGroup>
      </ScrollView>
    </Page>
  );
}
