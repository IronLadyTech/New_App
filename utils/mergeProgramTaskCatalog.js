/** Tasks removed from the product but may still exist in Firestore catalogs. */
const RETIRED_TASK_IDS = new Set(['lep-photo-nsdc']);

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
    byId.set(t.id, { ...(byId.get(t.id) || {}), ...t, id: t.id });
  });
  return [...byId.values()]
    .filter((t) => !RETIRED_TASK_IDS.has(t.id))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}