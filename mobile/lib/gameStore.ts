import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CHECKLISTS, sanitizeExtra, type Saved } from './checklists';
import { applyListDone, applyTick, dayOf, EMPTY_GAME, milestone, sanitize, type GameState } from './gamify';

/**
 * Game state (XP, streak, badges) saved per account under `game:<userId>`.
 * Deliberately does not import the auth store (it imports progressStore, which imports this):
 * app/_layout.tsx calls `load(userId)` whenever the signed-in user changes.
 */
/** Every checklist's ticks and student-added data for one account, for the My path overview. */
export async function loadSaved(userId: string): Promise<Saved> {
  const out: Saved = {};
  try {
    const pairs = await AsyncStorage.multiGet(CHECKLISTS.flatMap((c) => [`checklist:${c.id}:${userId}`, `checklist-extra:${c.id}:${userId}`]));
    const get = (k: string) => { try { return JSON.parse(pairs.find((p) => p[0] === k)?.[1] ?? 'null'); } catch { return null; } };
    for (const c of CHECKLISTS) {
      const done = get(`checklist:${c.id}:${userId}`);
      out[c.id] = { done: Array.isArray(done) ? done.filter((x) => typeof x === 'string') : [], extra: sanitizeExtra(get(`checklist-extra:${c.id}:${userId}`)) };
    }
  } catch { /* storage unavailable: show everything as not started */ }
  return out;
}

interface GameStore {
  userId: string;
  game: GameState;
  /** Message for the celebration overlay; null when nothing to celebrate. */
  celebrate: string | null;
  load: (userId: string) => Promise<void>;
  tick: (done: boolean) => void;
  listDone: (listId: string) => void;
  setGoal: (goal: number) => void;
  dismiss: () => void;
}

export const useGameStore = create<GameStore>((set, get) => {
  const commit = (next: GameState) => {
    const { game, userId, celebrate } = get();
    if (next === game) return;
    set({ game: next, celebrate: milestone(game, next, dayOf(new Date())) ?? celebrate });
    AsyncStorage.setItem(`game:${userId}`, JSON.stringify(next)).catch(() => {});
  };
  return {
    userId: 'guest',
    game: EMPTY_GAME,
    celebrate: null,
    load: async (userId) => {
      set({ userId, game: EMPTY_GAME, celebrate: null });
      let game = EMPTY_GAME;
      try { const raw = await AsyncStorage.getItem(`game:${userId}`); if (raw) game = sanitize(JSON.parse(raw)); } catch { /* corrupt: start fresh */ }
      if (get().userId === userId) set({ game });
    },
    tick: (done) => commit(applyTick(get().game, done, dayOf(new Date()))),
    listDone: (listId) => commit(applyListDone(get().game, listId)),
    setGoal: (goal) => { const game = sanitize({ ...get().game, goal }); set({ game }); AsyncStorage.setItem(`game:${get().userId}`, JSON.stringify(game)).catch(() => {}); },
    dismiss: () => set({ celebrate: null }),
  };
});
