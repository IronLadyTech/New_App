import { useCallback, useEffect, useRef, useState } from 'react';
import { readMilestoneDraft, writeMilestoneDraft } from '../utils/milestoneSessionStorage';

/**
 * Keeps what she types on this phone while she works (no "Save draft" to remember).
 *
 * `restore(answers, source)` runs once when the screen opens, with her draft, or with `seed`
 * (answers carried from an earlier task) when there is no draft. Call `touch()` on every edit:
 * only her own typing is saved, never a form the screen filled in by itself.
 */
export function useBmDraft({ draftId, answers, seed, restore }) {
  const [savedAt, setSavedAt] = useState(null);
  const [draftRead, setDraftRead] = useState(false);
  const dirty = useRef(false);
  const restored = useRef(false);
  const restoreRef = useRef(restore);
  restoreRef.current = restore;
  const latest = useRef(answers);
  latest.current = answers;

  useEffect(() => {
    let alive = true;
    dirty.current = false;
    restored.current = false;
    setDraftRead(false);
    setSavedAt(null);
    readMilestoneDraft(draftId).then((draft) => {
      if (!alive) return;
      if (!dirty.current && Object.keys(draft?.form || {}).length) {
        restored.current = true;
        restoreRef.current?.(draft.form, 'draft');
      }
      setDraftRead(true);
    });
    return () => {
      alive = false;
      // Leaving within the second before a save: keep those last words too.
      if (dirty.current) writeMilestoneDraft(draftId, latest.current);
    };
  }, [draftId]);

  const seedKey = JSON.stringify(seed || {});
  useEffect(() => {
    if (!draftRead || restored.current || dirty.current || seedKey === '{}') return;
    restored.current = true;
    restoreRef.current?.(JSON.parse(seedKey), 'seed');
  }, [draftRead, seedKey]);

  const answersKey = JSON.stringify(answers || {});
  useEffect(() => {
    if (!dirty.current) return undefined;
    const t = setTimeout(async () => {
      const at = await writeMilestoneDraft(draftId, latest.current);
      if (at) setSavedAt(at);
    }, 800);
    return () => clearTimeout(t);
  }, [answersKey, draftId]);

  const touch = useCallback(() => {
    dirty.current = true;
  }, []);

  return { savedAt, touch };
}
