import { useRouter, type Href } from 'expo-router';
import { useContentUnlocked } from './purchaseStore';

/**
 * LandHere Pro convenience features: account copy, document vault, calendar and PDF exports.
 * `gate(fn)` runs fn for Pro accounts and opens the paywall otherwise. The server enforces what it
 * stores (PUT /account/data); these gates only cover on-device features.
 */
export function useProGate() {
  const unlocked = useContentUnlocked();
  const router = useRouter();
  const gate = (fn: () => void | Promise<void>) => () => { if (unlocked) void fn(); else router.push('/paywall' as Href); };
  return { unlocked, gate, label: (text: string) => (unlocked ? text : `${text} · Pro`) };
}
