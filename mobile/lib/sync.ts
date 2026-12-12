import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import api from './api';
import { makeBackup } from './backup';

/**
 * Account copy of on-phone data (opt-in). Uses the same JSON as the backup file
 * (lib/backup.ts), stored by PUT /account/data. Restore goes through parseBackup.
 */
const flagKey = (userId: string) => `account-sync:${userId}`;
export const syncOn = async (userId: string) => (await AsyncStorage.getItem(flagKey(userId)).catch(() => null)) === '1';
export const setSyncOn = (userId: string, on: boolean) => AsyncStorage.setItem(flagKey(userId), on ? '1' : '0');

/** Everything saved under this account's suffix, as one backup string. */
export async function localBackup(userId: string): Promise<string> {
  const suffix = `:${userId}`;
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.endsWith(suffix));
  const pairs = (await AsyncStorage.multiGet(keys)).map(([k, raw]) => [k.slice(0, -suffix.length), raw] as const);
  return makeBackup(pairs, new Date().toISOString());
}

/**
 * Delete everything this account saved on the phone: photo files (vault and move-in log) and every
 * `:userId` key. Called after the account is deleted, so passport scans do not outlive it.
 */
export async function wipeDeviceData(userId: string): Promise<void> {
  const suffix = `:${userId}`;
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.endsWith(suffix));
  for (const name of ['doc-vault', 'move-in-log']) {
    try {
      const shots = JSON.parse((await AsyncStorage.getItem(`${name}${suffix}`)) ?? '[]') as { file?: unknown }[];
      for (const s of Array.isArray(shots) ? shots : []) {
        if (typeof s?.file === 'string' && /^(vault|movein)-\d+\.jpg$/.test(s.file)) {
          await FileSystem.deleteAsync(`${FileSystem.documentDirectory}${s.file}`, { idempotent: true }).catch(() => {});
        }
      }
    } catch { /* unreadable list: the keys below are still removed */ }
  }
  await AsyncStorage.multiRemove(keys);
}

export async function uploadNow(userId: string): Promise<void> {
  await api.put('/account/data', { data: await localBackup(userId) });
}

/** The saved copy's text, or null when the account has none yet. Other errors throw. */
export async function downloadSaved(): Promise<{ data: string; updated_at: string } | null> {
  try {
    return (await api.get<{ data: string; updated_at: string }>('/account/data')).data;
  } catch (e) {
    if ((e as { response?: { status?: number } }).response?.status === 404) return null;
    throw e;
  }
}

let lastUpload = 0;
/** Called when the app goes to the background. Quietly skips when off, signed out, or uploaded in the last 5 minutes. */
export async function backgroundSync(userId: string | undefined): Promise<void> {
  if (!userId || Date.now() - lastUpload < 5 * 60_000 || !(await syncOn(userId))) return;
  lastUpload = Date.now();
  await uploadNow(userId).catch(() => { lastUpload = 0; });
}
