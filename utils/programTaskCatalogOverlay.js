/** Merged catalogs (static + Firestore), refreshed by ProgramsProvider. */
const mergedByProgram = {};

export function setMergedProgramTasks(programId, tasks) {
  if (!programId) return;
  mergedByProgram[programId] = Array.isArray(tasks) ? tasks : [];
}

export function getMergedProgramTasks(programId) {
  return mergedByProgram[programId] || null;
}

export function mergedProgramTask(programId, taskId) {
  const list = mergedByProgram[programId];
  if (list === undefined || !taskId) return null;
  return list.find((t) => t.id === taskId) || null;
}

export function mergedProgramTasksForPhase(programId, phaseId) {
  const list = mergedByProgram[programId];
  if (list === undefined) return null;
  return list
    .filter((t) => !phaseId || t.phase === phaseId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}