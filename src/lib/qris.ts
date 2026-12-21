/**
 * Real EMVCo QRIS Static -> Dynamic payload converter (Indonesia standard).
 * Switches Point of Initiation (Tag 01) from "11" (static) to "12" (dynamic),
 * injects exact Transaction Amount (Tag 54), and recalculates CRC-16/CCITT-FALSE (Tag 63).
 */

interface TlvEntry {
  tag: string;
  value: string;
}

function parseTlv(payload: string): TlvEntry[] | null {
  const entries: TlvEntry[] = [];
  let i = 0;
  while (i < payload.length) {
    if (i + 4 > payload.length) return null;
    const tag = payload.slice(i, i + 2);
    const lenStr = payload.slice(i + 2, i + 4);
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(lenStr)) return null;
    const len = Number(lenStr);
    const start = i + 4;
    const end = start + len;
    if (end > payload.length) return null;
    entries.push({ tag, value: payload.slice(start, end) });
    i = end;
  }
  return entries;
}

function formatTlv(tag: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${tag}${len}${value}`;
}

export function computeCrc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i += 1) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function isValidQrisPayload(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (trimmed.length < 24 || !trimmed.startsWith('000201')) return false;
  const entries = parseTlv(trimmed);
  if (!entries || entries.length < 4) return false;
  const hasCrc = entries[entries.length - 1]?.tag === '63';
  const hasCurrencyOrCountry = entries.some((e) => e.tag === '53' || e.tag === '58');
  return hasCrc && hasCurrencyOrCountry;
}

export function buildDynamicQrisPayload(staticPayload: string, amount: number): string | null {
  const trimmed = (staticPayload || '').trim();
  const safeAmount = Math.round(amount);
  if (!Number.isFinite(safeAmount) || safeAmount <= 0) return null;
  if (!isValidQrisPayload(trimmed)) return null;

  const entries = parseTlv(trimmed);
  if (!entries) return null;

  // Strip old CRC (63) and old Amount (54); switch Tag 01 to dynamic "12"
  const filtered = entries.filter((e) => e.tag !== '63' && e.tag !== '54');
  const updated: TlvEntry[] = [];
  let hasTag01 = false;
  let insertedAmount = false;

  for (const entry of filtered) {
    if (entry.tag === '01') {
      hasTag01 = true;
      updated.push({ tag: '01', value: '12' });
      continue;
    }
    if (!insertedAmount && Number(entry.tag) >= 58) {
      updated.push({ tag: '54', value: String(safeAmount) });
      insertedAmount = true;
    }
    updated.push(entry);
  }

  if (!hasTag01) {
    updated.splice(1, 0, { tag: '01', value: '12' });
  }
  if (!insertedAmount) {
    updated.push({ tag: '54', value: String(safeAmount) });
  }

  const body = updated.map((e) => formatTlv(e.tag, e.value)).join('') + '6304';
  const crc = computeCrc16Ccitt(body);
  return `${body}${crc}`;
}
