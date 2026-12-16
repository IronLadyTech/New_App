import { useEffect, useMemo, useState } from 'react';
import { GUEST_KINDS } from '../constants/cms';
import { fetchGuestItems } from '../services/guestContent';
import { withBuiltIn } from '../utils/guestMedia';
import { homeItems, layoutFor } from '../utils/mediaLayout';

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
  const layouts = useGuestCms(GUEST_KINDS.MEDIA_LAYOUT, null);
  return useMemo(() => withBuiltIn(kind, rows, base, layoutFor(layouts, kind)), [kind, rows, base, layouts]);
}

/** The ones staff chose for the sliders (Home, Engage), and how many "See all" has. */
export function useHomeMedia(kind, base) {
  const all = useGuestMedia(kind, base);
  const layouts = useGuestCms(GUEST_KINDS.MEDIA_LAYOUT, null);
  return useMemo(() => ({ items: homeItems(all, layoutFor(layouts, kind)), total: all.length }), [all, layouts, kind]);
}

/** Ids of the talks and episodes staff took out of the app, for cards that pick one by themselves. */
export function useRemovedMedia() {
  const layouts = useGuestCms(GUEST_KINDS.MEDIA_LAYOUT, null);
  return useMemo(() => new Set((layouts || []).flatMap((r) => r.hidden || [])), [layouts]);
}
