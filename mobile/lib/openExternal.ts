import { Linking } from 'react-native';

/**
 * The one way to open a URL that came from the server, a restored backup or
 * user input. Only https is opened: a poisoned value such as `intent:`, `sms:`,
 * `tel:`, a custom scheme or plain http is ignored rather than handed to the OS.
 * Client-built `tel:` / `mailto:` links keep calling Linking directly.
 */
export function isHttpsUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    return new URL(url.trim()).protocol === 'https:';
  } catch {
    return false;
  }
}

export function openExternal(url: string | null | undefined): void {
  if (isHttpsUrl(url)) Linking.openURL(url.trim()).catch(() => {});
}
