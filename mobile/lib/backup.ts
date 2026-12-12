/**
 * Backup and restore of everything saved on this device for one account. Pure; checked by lib/timeline.check.ts.
 * Photo logs are left out: their entries point at image files that do not travel with a text backup.
 */
export const BACKUP_SKIP = ['move-in-log', 'doc-vault', 'account-sync'];
const NAME = /^[A-Za-z][\w:.-]{0,119}$/;
const MAX = 2_000_000;

/** `pairs` are [saved-state name without the account suffix, raw stored JSON]. */
export function makeBackup(pairs: readonly (readonly [string, string | null])[], exported: string): string {
  const data: Record<string, string> = {};
  for (const [name, raw] of pairs) if (raw && NAME.test(name) && !BACKUP_SKIP.includes(name)) data[name] = raw;
  return JSON.stringify({ app: 'landhere', version: 1, exported, data });
}

/** Accepts only a LandHere backup whose every entry has a safe name and holds valid JSON. Never throws. */
export function parseBackup(text: string): { data: [string, string][] } | { error: string } {
  if (text.length > MAX) return { error: 'That backup is too large.' };
  let p: unknown;
  try { p = JSON.parse(text); } catch { return { error: 'That is not a LandHere backup: paste the whole file.' }; }
  const b = p as { app?: unknown; version?: unknown; data?: unknown } | null;
  if (!b || typeof b !== 'object' || b.app !== 'landhere' || b.version !== 1 || !b.data || typeof b.data !== 'object' || Array.isArray(b.data)) return { error: 'That is not a LandHere backup.' };
  const data: [string, string][] = [];
  for (const [name, raw] of Object.entries(b.data as Record<string, unknown>)) {
    if (!NAME.test(name) || BACKUP_SKIP.includes(name) || typeof raw !== 'string') return { error: 'The backup has an entry LandHere does not recognise. Nothing was restored.' };
    try { JSON.parse(raw); } catch { return { error: 'The backup is damaged. Nothing was restored.' }; }
    data.push([name, raw]);
  }
  return data.length ? { data } : { error: 'The backup is empty.' };
}
