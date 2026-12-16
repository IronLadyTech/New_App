/**
 * Which C-suite talks and podcast episodes slide on Home, which are only in "See all", and which
 * are out of the app. Staff choose in the CMS (Guest app); one cms_guest row per list keeps it:
 * { kind: 'media_layout', for: 'csuite_talk', home: [ids in order], hidden: [ids] }.
 * An id is the item's assetKey: 'csuite:priyanka' for a built-in one, 'cms:<row id>' for an added one.
 */
import { GUEST_KINDS } from '../constants/cms';

export const PLACED_KINDS = [GUEST_KINDS.CSUITE, GUEST_KINDS.PODCAST];
export const isPlaced = (kind) => PLACED_KINDS.includes(kind);

/** The saved choice for one list. `home` is null until staff choose: then everything is on Home. */
export function layoutFor(rows, kind) {
  const row = (rows || []).find((r) => r.for === kind);
  return { home: Array.isArray(row?.home) ? row.home : null, hidden: Array.isArray(row?.hidden) ? row.hidden : [] };
}

/** Everything still in the app. Never empty: a page without one talk would look broken. */
export function shownItems(list, { hidden }) {
  if (!hidden.length) return list;
  const left = list.filter((x) => !hidden.includes(x.assetKey));
  return left.length ? left : list;
}

/** What slides on Home, in the order staff chose. */
export function homeItems(shown, { home }) {
  if (!home) return shown;
  const picked = home.map((id) => shown.find((x) => x.assetKey === id)).filter(Boolean);
  return picked.length ? picked : shown;
}

/** CMS: the same three groups, for the list staff edit. `items` carry `removed` for hidden rows. */
export function placeItems(items, layout) {
  const gone = (x) => x.removed || layout.hidden.includes(x.assetKey);
  const shown = items.filter((x) => !gone(x));
  const home = shown.length ? homeItems(shown, layout) : [];
  return { home, inside: shown.filter((x) => !home.includes(x)), removed: items.filter(gone) };
}
