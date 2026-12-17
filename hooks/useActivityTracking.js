import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { recordAppOpen, setActivityContext } from '../services/activityTracking';
import { setUsagePerson } from '../services/appUsage';
import { flushCrashes } from '../utils/crashRecorder';

/** Turns tracking on for a real signed-in learner and records an app open on each foreground. */
export function useActivityTracking() {
  const { user, accountProfile, journey, isPreview, demo } = useAuth();
  // Demo journeys and previews show a fake profile — never count them.
  const uid = user?.uid && user.uid !== 'preview' && !journey && !isPreview && !demo ? user.uid : null;
  const access = accountProfile?.programAccess;
  const batchKey = JSON.stringify(
    Object.fromEntries(
      Object.entries(access || {})
        .map(([pid, a]) => [pid, a?.batchId || null])
        .filter(([, id]) => id)
    )
  );
  const batchIds = useMemo(() => JSON.parse(batchKey), [batchKey]);

  // Her furthest program, for CMS > App usage.
  const segment = ['mbw', '100bm', 'lep'].find((p) => access?.[p]?.batchId) || ['mbw', '100bm', 'lep'].find((p) => access?.[p]) || 'other';
  // Not before her account has loaded: until then her program is not known.
  const known = Boolean(uid && accountProfile);
  useEffect(() => setUsagePerson(known ? { uid, segment } : null), [known, uid, segment]);

  useEffect(() => {
    setActivityContext({ uid, batchIds });
    if (uid) {
      recordAppOpen();
      flushCrashes(uid);
    }
  }, [uid, batchIds]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') recordAppOpen();
    });
    return () => sub.remove();
  }, []);

  useEffect(
    () => () => {
      setActivityContext({ uid: null });
      setUsagePerson(null);
    },
    []
  );
}
