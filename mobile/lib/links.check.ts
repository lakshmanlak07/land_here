/**
 * Runnable checks for the deep-link guard.
 *
 *   node --experimental-strip-types lib/links.check.ts
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { safeLink } from './links.ts';

// Ordinary links pass through untouched.
for (const ok of ['/', '/paywall?from=journey', '/country/US', '/life-kit?tool=a%20b', 'landhere://university/123']) {
  assert.equal(safeLink(ok), ok);
}

// Malformed encoding and oversized links go home, and quickly.
const started = Date.now();
for (const bad of ['/search?q=%E0%A4%A', '/search?q=%', `/search?q=${'%80'.repeat(600)}`, `/${'a'.repeat(5000)}`]) {
  assert.equal(safeLink(bad), '/');
}
assert.ok(Date.now() - started < 1000, 'the guard itself must be fast');
assert.equal(safeLink(undefined as unknown as string), '/');

// The guard only works while expo-router's hook file calls it.
const hook = readFileSync(fileURLToPath(import.meta.url).replace(/lib.links\.check\.ts$/, 'app/+native-intent.tsx'), 'utf8');
assert.match(hook, /redirectSystemPath/);
assert.match(hook, /safeLink\(path\)/);

console.log('links: all checks passed');
