import React from 'react';
import { FREEZE_HIDDEN_SCREENS } from '../utils/freezeHidden';
import { returnToOriginTab } from '../utils/tabReturn';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LepProfileScreen from '../screens/lep/LepProfileScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import HelpSupportScreen from '../screens/profile/HelpSupportScreen';
import LegalWebScreen from '../screens/profile/LegalWebScreen';
import PrivacyCenterScreen from '../screens/profile/PrivacyCenterScreen';
import {
  LepCertificateScreen,
  LepNudgeSettingsScreen,
  LepProgressScreen,
} from '../screens/lep/LepFlowScreens';

const Stack = createNativeStackNavigator();

export default function ProfileStack() {
  return (
    <Stack.Navigator screenListeners={returnToOriginTab} screenOptions={{ headerShown: false, freezeOnBlur: FREEZE_HIDDEN_SCREENS }}>
      <Stack.Screen name="ProfileHome" component={LepProfileScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
      <Stack.Screen
        name="SupportTickets"
        getComponent={() => require('../screens/profile/SupportTicketsScreen').default}
      />
      <Stack.Screen name="LegalWeb" component={LegalWebScreen} />
      <Stack.Screen name="PrivacyCenter" component={PrivacyCenterScreen} />
      <Stack.Screen name="LepProgress" component={LepProgressScreen} />
      <Stack.Screen
        name="WeeklyBrief"
        getComponent={() => require('../screens/lep/LepWeeklyBriefScreen').default}
      />
      <Stack.Screen name="NudgeSettings" component={LepNudgeSettingsScreen} />
      <Stack.Screen name="LepCertificate" component={LepCertificateScreen} />
      <Stack.Screen
        name="Settings"
        getComponent={() => require('../screens/profile/SettingsScreen').default}
      />
      <Stack.Screen
        name="Certificates"
        getComponent={() => require('../screens/profile/CertificatesScreen').default}
      />
      <Stack.Screen
        name="PaymentEnrollment"
        getComponent={() => require('../screens/payment/PaymentEnrollmentScreen').default}
      />
      <Stack.Screen
        name="Confirm100bmCohort"
        getComponent={() => require('../screens/profile/Confirm100bmCohortScreen').default}
      />
      <Stack.Screen
        name="Orders"
        getComponent={() => require('../screens/payment/OrdersScreen').default}
      />
      <Stack.Screen
        name="OrderReceipt"
        getComponent={() => require('../screens/payment/OrderReceiptScreen').default}
      />
      <Stack.Screen
        name="Watch"
        getComponent={() => require('../screens/program/WatchScreen').default}
      />
    </Stack.Navigator>
  );
}
