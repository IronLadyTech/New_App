import AsyncStorage from '@react-native-async-storage/async-storage';

const startedKey = (taskId) => `il:coreStoryStarted:${taskId}`;
const skippedKey = (taskId) => `il:coreStoryVideoSkipped:${taskId}`;
const draftKey = (taskId) => `il:coreStoryDraft:${taskId}`;

export async function readCoreStoryStarted(taskId) {
  try {
    return (await AsyncStorage.getItem(startedKey(taskId))) === '1';
  } catch {
    return false;
  }
}

export async function writeCoreStoryStarted(taskId) {
  try {
    await AsyncStorage.setItem(startedKey(taskId), '1');
  } catch {
    /* ignore */
  }
}

export async function clearCoreStoryStarted(taskId) {
  try {
    await AsyncStorage.removeItem(startedKey(taskId));
  } catch {
    /* ignore */
  }
}

export async function readCoreStorySkipped(taskId) {
  try {
    return (await AsyncStorage.getItem(skippedKey(taskId))) === '1';
  } catch {
    return false;
  }
}

export async function writeCoreStorySkipped(taskId) {
  try {
    await AsyncStorage.setItem(skippedKey(taskId), '1');
  } catch {
    /* ignore */
  }
}

export async function clearCoreStorySkipped(taskId) {
  try {
    await AsyncStorage.removeItem(skippedKey(taskId));
  } catch {
    /* ignore */
  }
}

export async function writeCoreStoryDraft(taskId, fields) {
  try {
    const savedAt = Date.now();
    await AsyncStorage.setItem(draftKey(taskId), JSON.stringify({ savedAt, fields }));
    return savedAt;
  } catch {
    return null;
  }
}

export async function readCoreStoryDraft(taskId) {
  try {
    const raw = await AsyncStorage.getItem(draftKey(taskId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}