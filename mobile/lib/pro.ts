import { useRouter, type Href } from 'expo-router';
import api from './api';
import { useContentUnlocked } from './purchaseStore';

/** Surfaces that open the paywall. Must match PRO_FEATURES in app/routes/updates.py. */
export type ProFeature = 'vault' | 'calendar' | 'checklist-pdf' | 'path-pdf' | 'account-copy' | 'university' | 'rankings' | 'direct';

/** Anonymous count (POST /events): event name only, no user data. Fire-and-forget. */
export function logEvent(name: string) {
  api.post('/events', { name }).catch(() => {});
}

export const paywallHref = (from: ProFeature) => `/paywall?from=${from}` as Href;

/**
 * LandHere Pro convenience features: account copy, document vault, calendar and PDF exports.
 * `gate(fn)` runs fn for Pro accounts and opens the paywall (with where it came from) otherwise.
 * The server enforces what it stores (PUT /account/data); these gates only cover on-device features.
 */
export function useProGate(feature: ProFeature) {
  const unlocked = useContentUnlocked();
  const router = useRouter();
  const gate = (fn: () => void | Promise<void>) => () => { if (unlocked) void fn(); else router.push(paywallHref(feature)); };
  return { unlocked, gate, label: (text: string) => (unlocked ? text : `${text} · Pro`) };
}
