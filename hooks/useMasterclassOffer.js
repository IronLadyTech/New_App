import { useMemo } from 'react';
import { GUEST_KINDS } from '../constants/cms';
import { masterclassOffer } from '../constants/masterclassOffer';
import { useGuestCms } from './useGuestCms';

/** The Masterclass a guest can book now: dates, price and link from the CMS, or the built-in ones. */
export function useMasterclassOffer() {
  const rows = useGuestCms(GUEST_KINDS.MC_OFFER, null);
  return useMemo(() => masterclassOffer(rows), [rows]);
}
