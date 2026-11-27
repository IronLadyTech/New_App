import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import {
  subscribeToProgramTasks,
  subscribeToUserProgramSubmissions,
  submitProgramTask,
  programProgressStats,
  submissionsByTaskId,
} from '../services/programs';
import { PROGRAM_JOURNEY } from '../constants/programs';
import { COURSE_TASKS } from '../constants/programCourseSlice';
import {
  getEnrolledPrograms,
  canOpenProgramTasks,
  learnerBatchId,
} from '../utils/programAccess';
import { mergeProgramTaskCatalog } from '../utils/mergeProgramTaskCatalog';
import { setMergedProgramTasks } from '../utils/programTaskCatalogOverlay';
import { useChangeProbe } from '../utils/perfHud';

function initialTasksByProgram() {
  const map = {};
  PROGRAM_JOURNEY.forEach((p) => {
    const staticTasks = COURSE_TASKS[p.id] || [];
    map[p.id] = staticTasks;
    setMergedProgramTasks(p.id, staticTasks);
  });
  return map;
}

const ProgramsContext = createContext(null);

export function ProgramsProvider({ children }) {
  const { user, profile } = useAuth();
  const [tasksByProgram, setTasksByProgram] = useState(initialTasksByProgram);
  const [subsByProgram, setSubsByProgram] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const enrolled = useMemo(() => getEnrolledPrograms(profile), [profile]);

  // Always subscribe to all three programs' tasks (small catalogs); filter by enrollment in UI
  useEffect(() => {
    setLoading(true);
    const unsubs = PROGRAM_JOURNEY.map((program) =>
      subscribeToProgramTasks(
        program.id,
        (remoteTasks) => {
          const staticTasks = COURSE_TASKS[program.id] || [];
          const merged = mergeProgramTaskCatalog(staticTasks, remoteTasks);
          setMergedProgramTasks(program.id, merged);
          setTasksByProgram((prev) => ({ ...prev, [program.id]: merged }));
          setLoading(false);
        },
        (err) => setError(err.message)
      )
    );
    return () => unsubs.forEach((u) => u());
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setSubsByProgram({});
      return undefined;
    }
    const unsubs = PROGRAM_JOURNEY.map((program) =>
      subscribeToUserProgramSubmissions(
        program.id,
        user.uid,
        (subs) => {
          setSubsByProgram((prev) => ({ ...prev, [program.id]: subs }));
        },
        (err) => setError(err.message)
      )
    );
    return () => unsubs.forEach((u) => u());
  }, [user?.uid]);

  const progressByProgram = useMemo(() => {
    const map = {};
    PROGRAM_JOURNEY.forEach((p) => {
      map[p.id] = programProgressStats(
        tasksByProgram[p.id] || [],
        subsByProgram[p.id] || []
      );
    });
    return map;
  }, [tasksByProgram, subsByProgram]);

  const submitTask = useCallback(
    async (programId, task, fields = {}) => {
      if (!user?.uid) throw new Error('Sign in required');
      const prevMap = submissionsByTaskId(subsByProgram[programId] || []);
      return submitProgramTask({
        programId,
        userId: user.uid,
        task,
        fields,
        // This program's batch — a learner in two programs must not tag LEP work with her 100BM batch.
        batchId: learnerBatchId(profile, programId),
        previousSubmission: prevMap[task.id] || null,
      });
    },
    [user?.uid, profile, subsByProgram]
  );

  const value = useMemo(
    () => ({
      enrolledPrograms: enrolled,
      allPrograms: PROGRAM_JOURNEY,
      tasksByProgram,
      subsByProgram,
      progressByProgram,
      loading,
      error,
      canOpen: (programId) => canOpenProgramTasks(programId, profile),
      getTaskSubmission: (programId, taskId) =>
        submissionsByTaskId(subsByProgram[programId] || [])[taskId] || null,
      submitTask,
      setError,
    }),
    [
      enrolled,
      tasksByProgram,
      subsByProgram,
      progressByProgram,
      loading,
      error,
      profile,
      submitTask,
    ]
  );

  useChangeProbe('Programs', value);
  return (
    <ProgramsContext.Provider value={value}>{children}</ProgramsContext.Provider>
  );
}

export function usePrograms() {
  const ctx = useContext(ProgramsContext);
  if (!ctx) throw new Error('usePrograms must be used within ProgramsProvider');
  return ctx;
}
