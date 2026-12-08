/** Batch calendar / schedule web links — not in-app PDFs (schedule task uses CMS PDF only). */
export function isBatchCalendarMaterial(link) {
  const label = String(link?.label || link?.title || '').toLowerCase();
  const url = String(link?.url || '').toLowerCase();
  if (/batch calendar|your batch calendar|open batch schedule/.test(label)) return true;
  if (url.includes('calendar.google') || url.includes('calendar.app.google')) return true;
  if (url.includes('outlook.live') || url.includes('outlook.office.com')) return true;
  if (url.includes('lmsironlady') && url.includes('/app/') && !url.includes('.pdf')) return true;
  return false;
}

const SKIP_CMS_LIBRARY = new Set(['session', 'event', 'announcement', 'highlight', 'podcast', 'csuite']);

/** Learner task materials only — not session recordings or engage feed items. */
export function cmsRowEligibleForTaskMaterial(row) {
  const lib = String(row?.library || 'task').toLowerCase();
  if (SKIP_CMS_LIBRARY.has(lib)) return false;
  return true;
}

const ALLOW_IMAGES_ON_TASK = new Set(['lep-via-survey']);

export function shouldDropCmsMaterialLink(link, taskId) {
  if (!link?.url) return true;
  if (isBatchCalendarMaterial(link)) return true;
  const type = String(link.cmsType || '').toLowerCase();
  if ((type === 'image' || String(link.mimeType || '').startsWith('image/')) && !ALLOW_IMAGES_ON_TASK.has(taskId)) {
    return true;
  }
  if (type === 'video' || String(link.mimeType || '').startsWith('video/')) return true;
  if (taskId === 'lep-day1-beliefs' && /whatsapp/i.test(String(link.label || ''))) return true;
  return false;
}