import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useGameStore } from './gameStore';

/** Per account; ends in `:userId` so lib/sync.ts and backups include it. */
const keyFor = (userId: string) => `journey-ticks:${userId}`;
/** Pre-December single-device key, adopted by the first account that loads. */
const LEGACY_KEY = 'journey_completed_ids';

interface ProgressState {
  completedIds: Record<string, true>;
  /** Account the ticks belong to; null when signed out (ticks then are not saved). */
  owner: string | null;
  /** True once the persisted state has been loaded from AsyncStorage. */
  hydrated: boolean;
  toggle: (id: string) => void;
  isCompleted: (id: string) => boolean;
  completedCount: (ids: string[]) => number;
  /** Load the given account's ticks (none when signed out). Call whenever the signed-in user changes. */
  hydrate: (userId?: string | null) => Promise<void>;
  /**
   * Forget all progress, in memory and on disk. Called on every sign-out so the
   * next account on this device never sees the previous account's ticks.
   */
  clear: () => void;
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  completedIds: {},
  owner: null,
  hydrated: false,

  toggle: (id) => {
    const cur = get().completedIds;
    let next: Record<string, true>;
    if (cur[id]) {
      next = { ...cur };
      delete next[id];
    } else {
      next = { ...cur, [id]: true };
    }
    set({ completedIds: next });
    useGameStore.getState().tick(!cur[id]); // XP + streak for journey steps too
    // Persist in the background — never block the UI on storage.
    const owner = get().owner;
    if (owner) AsyncStorage.setItem(keyFor(owner), JSON.stringify(next)).catch(() => {});
  },

  isCompleted: (id) => !!get().completedIds[id],

  completedCount: (ids) => ids.filter((id) => !!get().completedIds[id]).length,

  hydrate: async (userId) => {
    if (!userId) { set({ completedIds: {}, owner: null, hydrated: true }); return; }
    try {
      let raw = await AsyncStorage.getItem(keyFor(userId));
      if (raw == null) {
        raw = await AsyncStorage.getItem(LEGACY_KEY);
        if (raw != null) {
          await AsyncStorage.setItem(keyFor(userId), raw);
          await AsyncStorage.removeItem(LEGACY_KEY);
        }
      }
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          set({ completedIds: parsed as Record<string, true>, owner: userId, hydrated: true });
          return;
        }
      }
    } catch {
      // Corrupt / missing storage — start fresh, don't block the app.
    }
    set({ completedIds: {}, owner: userId, hydrated: true });
  },

  // Forget in memory only: the ticks stay saved under their account's key and come back on sign-in.
  clear: () => {
    set({ completedIds: {}, owner: null });
  },
}));
