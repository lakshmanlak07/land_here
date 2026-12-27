// Incoming deep links (landhere://...) are untrusted: any web page or app can open one.
// Plain TypeScript with no imports, so lib/links.check.ts can run it under node.
//
// expo-router's URL parser depends on decode-uri-component, whose fallback path slows down
// exponentially on malformed percent-encoding and can freeze the app (GHSA-vcc3-ghjq-m6fr).
// The patched release is ESM only and cannot be loaded by the version of query-string that
// Expo SDK 54 ships. The fallback only runs when normal decoding fails, so a link that does
// not decode cleanly, or is absurdly long, opens the home screen instead.
const MAX_LINK = 2048;

export function safeLink(path: string): string {
  if (typeof path !== 'string' || path.length > MAX_LINK) return '/';
  try {
    decodeURIComponent(path);
  } catch {
    return '/';
  }
  return path;
}
