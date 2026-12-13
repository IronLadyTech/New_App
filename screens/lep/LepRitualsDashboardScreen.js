import React from 'react';
import { ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import ILText from '../../components/il/ILText';
import { G } from '../../constants/guestTheme';
import { GuestBackBar } from '../guest/GuestBits';
import { Page } from './LepBits';
import { useAuth } from '../../context/AuthContext';
import { useLearnerCmsBatch } from '../../hooks/useLearnerCmsBatch';
import { useLepRitualsUnlocked } from '../../hooks/useLepRitualsUnlocked';
import { resolveLepDay1Iso } from '../../utils/lepEnrolledCohortPhase';
import { useLepFiveRitualsTracker } from '../../hooks/useLepFiveRitualsTracker';
import LepRitualsTrackerPanel from '../../components/lep/LepRitualsTrackerPanel';
import LepRitualsMonthCard from '../../components/lep/LepRitualsMonthCard';
import { RitualsTodayList } from '../../components/lep/ProgressList';

export default function LepRitualsDashboardScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const day1Iso = resolveLepDay1Iso(profile, cmsBatch);
  const { unlocked } = useLepRitualsUnlocked({ cmsBatch });
  const { today, model, toggleRitual, unmarkRitual, save } = useLepFiveRitualsTracker(day1Iso);

  if (!unlocked) {
    return (
      <Page>
        <View style={{ paddingTop: Math.max(insets.top, 8) }}>
          <GuestBackBar title="5 Daily Rituals" onBack={() => navigation.goBack()} />
        </View>
        <ILText role="body" color={G.meta} align="center" style={{ marginTop: 40, paddingHorizontal: 24 }}>
          Your tracker opens from Monday after Day 1 and Day 2 (Week 1).
        </ILText>
      </Page>
    );
  }

  return (
    <Page>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8) }}>
        <GuestBackBar title="5 Daily Rituals" onBack={() => navigation.goBack()} />
      </View>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: Math.max(insets.bottom, 16) + 24,
        }}
      >
        <RitualsTodayList
          label="Today"
          order={0}
          grid={model.grid}
          today={today}
          todayMarks={model.todayMarks}
          weekMarks={model.weekMarks}
          toggleRitual={toggleRitual}
          unmarkRitual={unmarkRitual}
        />
        <ILText role="label" color={G.meta} style={{ marginTop: 22, marginLeft: 4, fontSize: 13 }}>
          This week · missed one earlier? Tap its box to mark it.
        </ILText>
        <LepRitualsTrackerPanel
          today={today}
          model={model}
          toggleRitual={toggleRitual}
          unmarkRitual={unmarkRitual}
          save={save}
          showVideoLink
          hideSummary
        />
        {/* The month at a glance, under the week. */}
        <LepRitualsMonthCard today={today} />
      </ScrollView>
    </Page>
  );
}
