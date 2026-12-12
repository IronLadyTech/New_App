import { useEffect, useMemo, useState } from 'react';
import { fetchGuestItems } from '../services/guestContent';
import { withBuiltIn } from '../utils/guestMedia';

const cache = {};
const asking = {};
const TTL_MS = 5 * 60 * 1000;

/** One request per kind, however many parts of the page ask for it. */
function load(kind) {
  if (!asking[kind]) {
    asking[kind] = fetchGuestItems(kind)
      .then((rows) => {
        cache[kind] = { at: Date.now(), items: rows };
        return rows;
      })
      .finally(() => {
        delete asking[kind];
      });
  }
  return asking[kind];
}

/**
 * Published CMS rows of one guest kind, or `fallback` until they load — and whenever the
 * CMS has none or cannot be reached, so the guest app never goes blank.
 */
export function useGuestCms(kind, fallback) {
  const hit = cache[kind];
  const [items, setItems] = useState(hit?.items?.length ? hit.items : null);

  useEffect(() => {
    let alive = true;
    if (hit && Date.now() - hit.at < TTL_MS) return undefined;
    load(kind)
      .then((rows) => {
        if (alive) setItems(rows.length ? rows : null);
      })
      .catch(() => {
        if (alive) setItems(null);
      });
    return () => {
      alive = false;
    };
  }, [kind]);

  return items || fallback;
}

/** Built-in episodes, talks, videos or drills, plus the ones CX added. `base`: another built-in list. */
export function useGuestMedia(kind, base) {
  const rows = useGuestCms(kind, null);
  return useMemo(() => withBuiltIn(kind, rows, base), [kind, rows, base]);
}
