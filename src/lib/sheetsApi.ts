import { Product, StockLog, Transaction } from '../types/pos';

export interface SheetsResponse<T = Record<string, unknown>> {
  ok: boolean;
  error?: string;
  data?: T;
}

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'script.google.com' || parsed.hostname === 'script.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

async function parseJsonSafe(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(
      'Respon bukan JSON valid. Pastikan akses Web App diatur ke "Siapa saja" (Anyone) dan URL berakhiran /exec.',
    );
  }
}

export async function pingSheets(url: string): Promise<{ ok: boolean; store?: string; sheets?: string[]; error?: string }> {
  if (!isValidAppsScriptUrl(url)) {
    return {
      ok: false,
      error: 'Format URL tidak valid. Gunakan URL Web App https://script.google.com/macros/s/.../exec',
    };
  }
  try {
    const sep = url.includes('?') ? '&' : '?';
    const res = await fetch(`${url.trim()}${sep}action=ping`, { method: 'GET', redirect: 'follow' });
    const json = await parseJsonSafe(res);
    if (!json.ok) {
      return { ok: false, error: String(json.error || 'Gagal menghubungi Google Sheets.') };
    }
    return {
      ok: true,
      store: String(json.store || 'Spreadsheet'),
      sheets: Array.isArray(json.sheets) ? (json.sheets as string[]) : [],
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal terhubung ke Apps Script.',
    };
  }
}

export async function pullAllFromSheets(url: string): Promise<{
  ok: boolean;
  products?: Product[];
  transactions?: Transaction[];
  stockLogs?: StockLog[];
  error?: string;
}> {
  if (!isValidAppsScriptUrl(url)) {
    return { ok: false, error: 'URL Apps Script belum valid.' };
  }
  try {
    const sep = url.includes('?') ? '&' : '?';
    const res = await fetch(`${url.trim()}${sep}action=all`, { method: 'GET', redirect: 'follow' });
    const json = await parseJsonSafe(res);
    if (!json.ok) {
      return { ok: false, error: String(json.error || 'Gagal memuat data dari Sheets.') };
    }
    return {
      ok: true,
      products: Array.isArray(json.products) ? (json.products as Product[]) : [],
      transactions: Array.isArray(json.transactions) ? (json.transactions as Transaction[]) : [],
      stockLogs: Array.isArray(json.stockLogs) ? (json.stockLogs as StockLog[]) : [],
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menarik data dari Google Sheets.',
    };
  }
}

async function postToSheets(url: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (!isValidAppsScriptUrl(url)) {
    throw new Error('URL Apps Script belum valid.');
  }
  // Gunakan text/plain agar browser tidak mengirim preflight OPTIONS yang ditolak Apps Script.
  const res = await fetch(url.trim(), {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  });
  const json = await parseJsonSafe(res);
  if (!json.ok) {
    throw new Error(String(json.error || 'Permintaan ke Google Sheets ditolak.'));
  }
  return json;
}

export async function pushTransactionToSheets(url: string, transaction: Transaction): Promise<{ ok: boolean; error?: string }> {
  try {
    await postToSheets(url, { action: 'create_transaction', transaction });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Gagal mengirim transaksi.' };
  }
}

export async function voidTransactionInSheets(url: string, transactionId: string, reason?: string): Promise<{ ok: boolean; error?: string }> {
  try {
    await postToSheets(url, { action: 'void_transaction', transactionId, reason: reason || '' });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Gagal membatalkan transaksi di Sheets.' };
  }
}

export async function adjustStockInSheets(
  url: string,
  payload: { productId: string; delta: number; type: string; note: string },
): Promise<{ ok: boolean; error?: string }> {
  try {
    await postToSheets(url, { action: 'adjust_stock', ...payload });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Gagal memperbarui stok di Sheets.' };
  }
}

export async function saveProductInSheets(url: string, product: Product): Promise<{ ok: boolean; error?: string }> {
  try {
    await postToSheets(url, { action: 'save_product', product });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Gagal menyimpan produk di Sheets.' };
  }
}

export async function deleteProductInSheets(url: string, productId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    await postToSheets(url, { action: 'delete_product', productId });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Gagal menghapus produk di Sheets.' };
  }
}

export async function syncAllProductsToSheets(url: string, products: Product[]): Promise<{ ok: boolean; count?: number; error?: string }> {
  try {
    const json = await postToSheets(url, { action: 'sync_products', products });
    return { ok: true, count: Number(json.count) || products.length };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Gagal menyinkronkan produk.' };
  }
}
