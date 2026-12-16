import { LESSON_VIDEOS, TASK_VIDEOS } from '../constants/lessonAssets';
import { auth } from '../services/firebase';
import { fetchLessonAsset } from '../services/functions';

export function getAssetVideoUrl(assetKey) {
  if (!assetKey) return null;
  return LESSON_VIDEOS[assetKey] || null;
}

export function getTaskVideoUrl(taskId) {
  if (!taskId) return null;
  return TASK_VIDEOS[taskId] || LESSON_VIDEOS[taskId] || null;
}

export function getPracticeVideoUrl(practiceId, enrolled = true) {
  if (practiceId === 'lep-principles-video' && !enrolled) {
    return LESSON_VIDEOS['lep-principles-video-preview'] || LESSON_VIDEOS['lep-principles-video'];
  }
  return LESSON_VIDEOS[practiceId] || null;
}

/** Programs whose sessions are recorded batch by batch: CX adds the link on the LMS CX page. */
const BATCH_RECORDED = /^(bm100|mbw)-/;
const RECHECK_MS = 60 * 1000;
const batchAnswers = new Map();

/**
 * This batch's own recording for a task (LMS → CX → Batches → Session recordings), or null.
 * The server checks her batch and payment. The answer is kept for a minute, so moving between
 * screens does not ask again, and a link CX has just added still shows soon after.
 */
export function batchRecordingUrl(task) {
  const id = String(task?.id || '');
  if (!BATCH_RECORDED.test(id)) return Promise.resolve(null);
  const key = `${auth?.currentUser?.uid || ''}:${id}`;
  const kept = batchAnswers.get(key);
  if (kept && Date.now() - kept.at < RECHECK_MS) return kept.answer;
  const answer = fetchLessonAsset(id).then((asset) => asset?.url || null);
  batchAnswers.set(key, { at: Date.now(), answer });
  return answer;
}

/** Inline task field → registry → Cloud Function (paid gate). */
export async function resolveTaskVideoUrl(task) {
  if (!task) return null;
  const direct = task.videoUrl || task.youtubeUrl || getTaskVideoUrl(task.id);
  if (direct) return direct;
  if (BATCH_RECORDED.test(String(task.id || ''))) return batchRecordingUrl(task);
  const asset = await fetchLessonAsset(task.id);
  return asset?.url || null;
}
