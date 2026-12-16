/** Tasks removed from the product but may still exist in Firestore catalogs. */
// lep-resume-prepare: merged into lep-resume-template-study (one resume upload; see
// MERGED_TASK_IDS in services/programs.js for her earlier upload).
// bm100-wk14, bm100-wk16: dropped from the 100BM weekly sheet (the web LMS retired them too).
const RETIRED_TASK_IDS = new Set(['lep-photo-nsdc', 'lep-resume-prepare', 'bm100-wk14', 'bm100-wk16']);

/**
 * A built-in form task (it has a templateId, e.g. Promises and Agreements) keeps its form
 * when the Firestore copy carries another type: the form screen needs the template, and a
 * stale admin type (e.g. "checklist") would leave a task that can never be submitted.
 * The admin's title, dates, order and links still apply.
 */
/** Documents taken out of the program; hidden even if a Firestore task still links them. */
const RETIRED_DOC_RE = /resume[- ]template/i;

export function isRetiredDocLink(l) {
  return RETIRED_DOC_RE.test(`${l?.url || ''} ${l?.label || ''}`);
}

function dropRetiredLinks(links) {
  if (!Array.isArray(links)) return links;
  return links.filter((l) => !isRetiredDocLink(l));
}

/**
 * Tasks whose kind is decided in the app, whatever an older Firestore copy says.
 * Resume Template and Samples: she uploads her resume (the old copy was a "studied the template" tick).
 */
const APP_DEFINED_TASK_IDS = new Set(['lep-resume-template-study']);

function mergeOne(staticTask, remoteTask) {
  const merged = { ...(staticTask || {}), ...remoteTask, id: remoteTask.id };
  if (merged.resourceLinks) merged.resourceLinks = dropRetiredLinks(merged.resourceLinks);
  const appDefined = staticTask && APP_DEFINED_TASK_IDS.has(remoteTask.id);
  if (
    (staticTask?.templateId || appDefined) &&
    remoteTask.type &&
    remoteTask.type !== staticTask.type
  ) {
    merged.type = staticTask.type;
    if (staticTask.templateId) merged.templateId = staticTask.templateId;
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