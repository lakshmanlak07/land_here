import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from './store';

/**
 * JSON state saved in AsyncStorage under `${name}:${userId}`, so one account's data never shows for another.
 * `validate` turns whatever is stored (or corrupt) into a safe value.
 */
export function useSavedState<T>(name: string, initial: T, validate: (raw: unknown) => T): [T, (next: T) => void, boolean] {
  const userId = useAuthStore((s) => s.user?.id ?? 'guest');
  const key = `${name}:${userId}`;
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    setLoaded(false);
    AsyncStorage.getItem(key)
      .then((raw) => { if (!alive) return; try { setValue(validate(raw ? JSON.parse(raw) : null)); } catch { setValue(initial); } })
      .catch(() => alive && setValue(initial))
      .finally(() => alive && setLoaded(true));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const save = (next: T) => { setValue(next); AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {}); };
  return [value, save, loaded];
}
