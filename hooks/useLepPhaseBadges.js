import { useMemo } from 'react';
import { PROGRAMS } from '../constants/programs';
import { useAuth } from '../context/AuthContext';
import { useCourseDemo } from '../context/CourseDemoContext';
import { usePrograms } from '../context/ProgramsContext';
import { useLearnerCmsBatch } from './useLearnerCmsBatch';
import { isLepEnrolled } from '../utils/lepState';
import { makeTaskDoneChecker } from '../utils/taskDone';
import { isPhaseOpen } from '../constants/programCourseSlice';
import { lepFlowContextFromBatch } from '../utils/lepFlowGates';
import { todayIsoIST } from '../utils/lepDailyPractice';
import { resolveLepDay1Iso } from '../utils/lepEnrolledCohortPhase';
import {
  computeCourseProgress,
  LEP_PHASE_BADGE_META,
  LEP_PROGRESS_BADGE_PHASE_IDS,
  resolvePhaseBadgeState,
} from '../utils/lepCourseProgress';

/**
 * LEP phase badges (stamps) and course progress, one source for Profile and Your progress.
 * A stamp is earned when every task in the phase is done.
 */
export function useLepPhaseBadges() {
  const { profile } = useAuth();
  const demo = useCourseDemo();
  const { getTaskSubmission } = usePrograms();
  const { batch: cmsBatch } = useLearnerCmsBatch('lep');
  const enrolled = isLepEnrolled(profile);
  const lepFlow = useMemo(
    () => ({
      ...lepFlowContextFromBatch({ cmsBatch, day1Iso: resolveLepDay1Iso(profile, cmsBatch) }),
      todayIso: todayIsoIST(),
    }),
    [cmsBatch, profile]
  );
  const taskIsDone = useMemo(
    () => makeTaskDoneChecker({ isDone: demo.isDone, getTaskSubmission }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [demo.isDone, demo.done, getTaskSubmission]
  );
  const lepProgress = useMemo(
    () => computeCourseProgress(PROGRAMS.LEP, enrolled, lepFlow, taskIsDone),
    [enrolled, lepFlow, taskIsDone]
  );
  const badges = useMemo(() => {
    const currentId = lepProgress.phaseId;
    return LEP_PROGRESS_BADGE_PHASE_IDS.map((phaseId) => {
      const meta = LEP_PHASE_BADGE_META[phaseId] || { num: '—', short: phaseId };
      const state = resolvePhaseBadgeState(phaseId, {
        phases: lepProgress.phases,
        currentPhaseId: currentId,
        enrolled,
        lepFlow,
        taskIsDone,
        isPhaseOpen,
      });
      return { phaseId, ...meta, state };
    });
  }, [enrolled, lepFlow, lepProgress.phaseId, lepProgress.phases, taskIsDone]);
  // As stamps: earned, where she is now, earlier ones still to finish, and locked ones ahead.
  const stamps = useMemo(
    () =>
      badges.map((b) => ({
        id: b.phaseId,
        label: b.short,
        state:
          b.state === 'done'
            ? 'stamped'
            : b.state === 'locked'
              ? 'locked'
              : b.phaseId === lepProgress.phaseId
                ? 'current'
                : 'open',
      })),
    [badges, lepProgress.phaseId]
  );
  return { enrolled, lepFlow, taskIsDone, lepProgress, badges, stamps };
}
