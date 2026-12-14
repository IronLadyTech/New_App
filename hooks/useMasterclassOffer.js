import { useEffect, useMemo, useState } from 'react';
import { GUEST_KINDS } from '../constants/cms';
import { masterclassOffer } from '../constants/masterclassOffer';
import { getMasterclassBatch } from '../services/razorpay';
import { useGuestCms } from './useGuestCms';

// One server read per app session is enough: the server caches Zoho for 10 minutes too.
let known = { live: false, batch: null };
let load = null;
function loadServer() {
  if (!load) {
    load = getMasterclassBatch().then((r) => {
      known = r;
      if (!r.live) load = null; // try again next time a ticket opens
      return r;
    });
  }
  return load;
}

function useServer() {
  const [r, setR] = useState(known);
  useEffect(() => {
    let alive = true;
    loadServer().then((x) => alive && setR(x));
    return () => {
      alive = false;
    };
  }, []);
  return r;
}

/** True once the server takes registration payments in the app (it answered). */
export function useRegistrationLive() {
  return useServer().live;
}

/**
 * The Masterclass a guest can book now. First choice: the batch open for admission in Zoho
 * (Meeting Link Manager) — she pays for that one in the app and its date goes on her Lead.
 * Otherwise the CMS dates, or the built-in ones, booked on the website.
 * `inApp` is true only for the Zoho batch.
 */
export function useMasterclassOffer() {
  const rows = useGuestCms(GUEST_KINDS.MC_OFFER, null);
  const { live, batch } = useServer();
  return useMemo(() => {
    if (live && batch) {
      const offer = masterclassOffer([batch]);
      if (offer.row) return { ...offer, inApp: true };
    }
    return { ...masterclassOffer(rows), inApp: false };
  }, [rows, live, batch]);
}
