import React, { useState } from 'react';
import { Alert, Linking, ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated from 'react-native-reanimated';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { PROFILE_FAQ, supportEmailFor } from '../../constants/profileSupport';
import { useAuth } from '../../context/AuthContext';
import { GuestBackBar } from '../guest/GuestBits';
import { Page } from '../lep/LepBits';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import Pressable from '../../components/il/Press';
import { SettingsAnswer, SettingsDisclosure, SettingsGroup, SettingsRow } from '../../components/il/SettingsList';
import { useCascade } from '../../components/il/ListMotion';

async function openSupportEmail(email) {
  const url = `mailto:${email}?subject=${encodeURIComponent('Iron Lady app help')}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Email us', `Write to ${email} from your mail app.`);
  }
}

/** Help & Support: the fastest way to a person first, then answers that open in place. */
export default function HelpSupportScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const supportEmail = supportEmailFor(profile);
  const cascade = useCascade();
  const [openQ, setOpenQ] = useState(null);

  return (
    <Page>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8) }}>
        <GuestBackBar title="Help & Support" onBack={() => navigation.goBack()} />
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
          style={{ marginTop: 16, borderRadius: 20, backgroundColor: G.dark, padding: 18 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: 'rgba(248,214,212,0.16)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="support-agent" size={22} color={G.pink} />
            </View>
            <ILText
              role="title"
              color="#FFFFFF"
              style={{ marginLeft: 12, flex: 1, fontFamily: IL_FONTS.display, fontSize: 21, lineHeight: 27 }}
            >
              How can we help?
            </ILText>
          </View>
          <ILText role="body" color="rgba(248,214,212,0.9)" style={{ marginTop: 10, fontSize: 14, lineHeight: 21 }}>
            Raise a ticket and your team replies right here in the app.
          </ILText>
          <Pressable
            onPress={() => navigation.navigate('SupportTickets', { compose: true })}
            accessibilityRole="button"
            style={{
              marginTop: 14,
              minHeight: 46,
              borderRadius: 14,
              backgroundColor: G.cta,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="edit" size={18} color="#FFFFFF" />
            <ILText role="label" color="#FFFFFF" style={[af, { marginLeft: 8, fontSize: 15 }]}>
              Raise a ticket
            </ILText>
          </Pressable>
        </Reanimated.View>

        <SettingsGroup label="Other ways" order={1}>
          <SettingsRow
            icon="inbox"
            tint="#E4EFEF"
            iconColor={G.dark}
            label="My tickets"
            sub="Replies and status"
            onPress={() => navigation.navigate('SupportTickets')}
          />
          <SettingsRow
            icon="mail-outline"
            tint="#FFEDD5"
            iconColor="#EA580C"
            label="Email us"
            sub={supportEmail}
            last
            onPress={() => openSupportEmail(supportEmail)}
          />
        </SettingsGroup>

        <SettingsGroup label="Common questions" note="Tap a question to see the answer." order={2}>
          {PROFILE_FAQ.map((item, i) => (
            <SettingsDisclosure
              key={item.q}
              label={item.q}
              open={openQ === i}
              onToggle={() => setOpenQ((cur) => (cur === i ? null : i))}
              last={i === PROFILE_FAQ.length - 1}
            >
              <SettingsAnswer>{item.a}</SettingsAnswer>
            </SettingsDisclosure>
          ))}
        </SettingsGroup>
      </ScrollView>
    </Page>
  );
}
