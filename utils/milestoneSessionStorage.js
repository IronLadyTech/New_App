import AsyncStorage from '@react-native-async-storage/async-storage';

const startedKey = (taskId) => `il:milestoneTableStarted:${taskId}`;
const skippedKey = (taskId) => `il:milestoneTableVideoSkipped:${taskId}`;
const draftKey = (taskId) => `il:milestoneTableDraft:${taskId}`;

export async function readMilestoneStarted(taskId) {
  try {
    return (await AsyncStorage.getItem(startedKey(taskId))) === '1';
  } catch {
    return false;
  }
}

export async function writeMilestoneStarted(taskId) {
  try {
    await AsyncStorage.setItem(startedKey(taskId), '1');
  } catch {
    /* ignore */
  }
}

export async function clearMilestoneStarted(taskId) {
  try {
    await AsyncStorage.removeItem(startedKey(taskId));
  } catch {
    /* ignore */
  }
}

export async function readMilestoneSkipped(taskId) {
  try {
    return (await AsyncStorage.getItem(skippedKey(taskId))) === '1';
  } catch {
    return false;
  }
}

export async function writeMilestoneSkipped(taskId) {
  try {
    await AsyncStorage.setItem(skippedKey(taskId), '1');
  } catch {
    /* ignore */
  }
}

export async function clearMilestoneSkipped(taskId) {
  try {
    await AsyncStorage.removeItem(skippedKey(taskId));
  } catch {
    /* ignore */
  }
}

export async function readMilestoneDraft(taskId) {
  try {
    return JSON.parse((await AsyncStorage.getItem(draftKey(taskId))) || 'null');
  } catch {
    return null;
  }
}

export async function writeMilestoneDraft(taskId, form) {
  try {
    const savedAt = Date.now();
    await AsyncStorage.setItem(draftKey(taskId), JSON.stringify({ savedAt, form }));
    return savedAt;
  } catch {
    return null;
  }
}