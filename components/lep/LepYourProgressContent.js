import React, { useMemo } from 'react';
import { View } from 'react-native';
import ILText from '../il/ILText';
import { G, af } from '../../constants/guestTheme';
import { PROGRAMS } from '../../constants/programs';
import { useAuth } from '../../context/AuthContext';
import { useLearnerCmsBatch } from '../../hooks/useLearnerCmsBatch';
import { useLepPracticeStreak } from '../../hooks/useLepPracticeStreak';
import { useLepRitualsUnlocked } from '../../hooks/useLepRitualsUnlocked';
import { useLepFiveRitualsTracker } from '../../hooks/useLepFiveRitualsTracker';
import { useLepPhaseBadges } from '../../hooks/useLepPhaseBadges';
import { programsOnProfile } from '../../utils/programAccess';
import { resolveLepDay1Iso } from '../../utils/lepEnrolledCohortPhase';
import { computeCourseProgress } from '../../utils/lepCourseProgress';
import RitualsSave from './RitualsSave';
import { PhasesGroup, ProgramsGroup, RitualsTodayList, StreakSummary } from './ProgressList';
import { SettingsGroup, SettingsRow } from '../il/SettingsList';

export default function LepYourProgressContent({ onOpenRitualsWeek, onOpenWeeklyBrief, onOpenPhase }) {
  const { profile } = useAuth();
  const streak = useLepPracticeStreak();
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const { taskIsDone, lepProgress, stamps } = useLepPhaseBadges();

  const has100bm = programsOnProfile(profile).some((p) => p.id === '100bm');
  const bmProgress = useMemo(
    () => (has100bm ? computeCourseProgress(PROGRAMS.BM100, true, null, taskIsDone) : null),
    [has100bm, taskIsDone]
  );

  const { unlocked: ritualsUnlocked } = useLepRitualsUnlocked({ cmsBatch });
  const day1Iso = resolveLepDay1Iso(profile, cmsBatch);
  const { today, model, toggleRitual, unmarkRitual, save: ritualsSave } = useLepFiveRitualsTracker(day1Iso);

  // The rule lives here (it was a line on the Home card): what makes a day active.
  const consistencyFoot = `${
    streak.weekActiveDays >= streak.weekTotal ? 'A full week. ' : ''
  }A day counts when you finish at least one practice or tick a ritual — Monday to Sunday. A missed day never resets this; it is a weekly measure.`;

  return (
    <View style={{ paddingBottom: 28, paddingTop: 6 }}>
      <StreakSummary streak={streak} />
      <ILText role="bodySm" color={G.meta} style={{ fontSize: 12, lineHeight: 17, marginTop: 6, marginHorizontal: 4 }}>
        {consistencyFoot}
      </ILText>

      <ProgramsGroup
        programs={[
          { label: 'Leadership Essentials', percent: lepProgress.percent },
          ...(bmProgress ? [{ label: '100BM', percent: bmProgress.percent }] : []),
        ]}
      />

      <PhasesGroup stamps={stamps} onOpen={onOpenPhase} />

      {ritualsUnlocked ? (
        <>
          <RitualsTodayList
            grid={model.grid}
            today={today}
            todayMarks={model.todayMarks}
            weekMarks={model.weekMarks}
            toggleRitual={toggleRitual}
            unmarkRitual={unmarkRitual}
          />
          {ritualsSave ? <RitualsSave {...ritualsSave} style={{ marginTop: 14 }} /> : null}
        </>
      ) : (
        <SettingsGroup label="5 Daily Rituals" order={3}>
          <SettingsRow icon="lock-outline" tint={G.mutedFill} iconColor={G.meta} label="Opens after Day 1 and Day 2" sub="Your ritual checklist appears here from that Monday." last />
        </SettingsGroup>
      )}

      <SettingsGroup label="More" order={4}>
        {ritualsUnlocked ? (
          <SettingsRow icon="calendar-view-week" tint="#E4EFEF" iconColor={G.dark} label="Rituals week and month" onPress={onOpenRitualsWeek} />
        ) : null}
        <SettingsRow
          icon="show-chart"
          tint={G.pink}
          iconColor={G.cta}
          label="Weekly brief"
          sub="Every Sunday: what you finished, what's next"
          onPress={onOpenWeeklyBrief}
          last
        />
      </SettingsGroup>
    </View>
  );
}
