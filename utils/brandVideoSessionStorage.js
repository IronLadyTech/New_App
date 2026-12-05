import AsyncStorage from '@react-native-async-storage/async-storage';

const draftKey = (taskId) => `brand-video-draft:${taskId}`;

export async function writeBrandVideoDraft(taskId, form) {
  if (!taskId) return null;
  const at = Date.now();
  await AsyncStorage.setItem(draftKey(taskId), JSON.stringify({ form, savedAt: at }));
  return at;
}

export async function readBrandVideoDraft(taskId) {
  if (!taskId) return null;
  try {
    const raw = await AsyncStorage.getItem(draftKey(taskId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.form && parsed?.savedAt ? parsed : null;
  } catch {
    return null;
  }
}