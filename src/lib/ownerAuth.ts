export const DEFAULT_OWNER_PIN = '123456';
export const OWNER_SESSION_KEY = 'caktu_owner_session_v1';

// Deterministic non-cryptographic fallback used only if SubtleCrypto is unavailable (e.g. plain HTTP)
function fallbackDigest(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `fb_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function hashOwnerPin(pin: string): Promise<string> {
  const salted = `caktu-pos-owner-v1:${pin.trim()}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(salted);
      const buffer = await crypto.subtle.digest('SHA-256', data);
      const bytes = Array.from(new Uint8Array(buffer));
      return `sha256_${bytes.map((b) => b.toString(16).padStart(2, '0')).join('')}`;
    }
  } catch {
    // Fallback below
  }
  return fallbackDigest(salted);
}

export async function verifyOwnerPin(pin: string, storedHash?: string): Promise<boolean> {
  const cleanPin = pin.trim();
  if (!cleanPin) return false;

  if (!storedHash) {
    return cleanPin === DEFAULT_OWNER_PIN;
  }

  const candidate = await hashOwnerPin(cleanPin);
  if (candidate === storedHash) return true;

  // Support matching legacy/fallback hash if device switched contexts
  if (storedHash.startsWith('fb_')) {
    return fallbackDigest(`caktu-pos-owner-v1:${cleanPin}`) === storedHash;
  }
  return false;
}

export function loadOwnerSession(): boolean {
  try {
    return sessionStorage.getItem(OWNER_SESSION_KEY) === 'unlocked';
  } catch {
    return false;
  }
}

export function saveOwnerSession(unlocked: boolean): void {
  try {
    if (unlocked) {
      sessionStorage.setItem(OWNER_SESSION_KEY, 'unlocked');
    } else {
      sessionStorage.removeItem(OWNER_SESSION_KEY);
    }
  } catch {
    // Ignore restricted sessionStorage errors
  }
}
