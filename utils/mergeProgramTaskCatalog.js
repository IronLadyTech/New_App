/** Tasks removed from the product but may still exist in Firestore catalogs. */
const RETIRED_TASK_IDS = new Set(['lep-photo-nsdc']);

/**
 * A built-in form task (it has a templateId, e.g. Promises and Agreements) keeps its form
 * when the Firestore copy carries another type: the form screen needs the template, and a
 * stale admin type (e.g. "checklist") would leave a task that can never be submitted.
 * The admin's title, dates, order and links still apply.
 */
function mergeOne(staticTask, remoteTask) {
  const merged = { ...(staticTask || {}), ...remoteTask, id: remoteTask.id };
  if (staticTask?.templateId && remoteTask.type && remoteTask.type !== staticTask.type) {
    merged.type = staticTask.type;
    merged.templateId = staticTask.templateId;
    merged.description = staticTask.description;
    delete merged.checklistItems;
  }
  return merged;
}

/**
 * Same merge rules as web LMS (lepService / bm100Service / mbwService getTasks):
 * Firestore overrides static fields per id; static fills gaps; remote-only tasks are kept.
 */
export function mergeProgramTaskCatalog(staticTasks, remoteTasks) {
  const base = Array.isArray(staticTasks) ? staticTasks : [];
  const remote = Array.isArray(remoteTasks) ? remoteTasks : [];
  if (!remote.length) {
    return base
      .filter((t) => !RETIRED_TASK_IDS.has(t.id))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  const byId = new Map(base.map((t) => [t.id, t]));
  remote.forEach((t) => {
    if (!t?.id) return;
    byId.set(t.id, mergeOne(byId.get(t.id), t));
  });
  return [...byId.values()]
    .filter((t) => !RETIRED_TASK_IDS.has(t.id))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}