import { useEffect, useState } from 'react';
import { Check, Copy, Download, RefreshCw } from 'lucide-react';
import { StoreSettings } from '../types/pos';
import { CODE_GS_CODE, SETUP_GS_CODE } from '../data/appsScriptCode';
import { downloadTextFile, formatDateTimeID } from '../lib/format';
import { isValidAppsScriptUrl, pingSheets } from '../lib/sheetsApi';

interface SheetsViewProps {
  settings: StoreSettings;
  pendingCount: number;
  productCount: number;
  isBusy: boolean;
  embedded?: boolean;
  onSaveSettings: (next: StoreSettings) => void;
  onPullFromSheets: () => Promise<void>;
  onPushProductsToSheets: () => Promise<void>;
  onSyncPendingQueue: () => Promise<void>;
  onNotify?: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function SheetsView({
  settings,
  pendingCount,
  productCount,
  isBusy,
  embedded = false,
  onSaveSettings,
  onPullFromSheets,
  onPushProductsToSheets,
  onSyncPendingQueue,
  onNotify,
}: SheetsViewProps) {
  const [urlDraft, setUrlDraft] = useState(settings.appsScriptUrl);
  const [storeName, setStoreName] = useState(settings.storeName);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber || settings.phone);
  const [receiptFooter, setReceiptFooter] = useState(settings.receiptFooter);
  const [activeFile, setActiveFile] = useState<'setup' | 'code'>('setup');
  const [copiedFile, setCopiedFile] = useState<'setup' | 'code' | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    setStoreName(settings.storeName);
    setAddress(settings.address);
  }, [settings.storeName, settings.address]);

  const validUrl = isValidAppsScriptUrl(urlDraft);
  const activeCode = activeFile === 'setup' ? SETUP_GS_CODE : CODE_GS_CODE;
  const activeFilename = activeFile === 'setup' ? 'setup.gs' : 'code.gs';

  async function handleSaveAndTest(e: React.FormEvent) {
    e.preventDefault();
    const cleanedUrl = urlDraft.trim();
    onSaveSettings({
      ...settings,
      storeName: storeName.trim() || 'Es Krim Cak TU',
      address: address.trim(),
      phone: phone.trim(),
      whatsappNumber: whatsappNumber.trim(),
      receiptFooter: receiptFooter.trim(),
      appsScriptUrl: cleanedUrl,
    });

    if (!cleanedUrl) {
      const msg = 'Pengaturan toko disimpan. URL Apps Script kosong (mode penyimpanan lokal).';
      setTestResult({
        ok: true,
        message: msg,
      });
      onNotify?.('Pengaturan toko & struk berhasil disimpan (mode lokal).', 'success');
      return;
    }

    setTesting(true);
    setTestResult(null);
    const res = await pingSheets(cleanedUrl);
    setTesting(false);

    if (res.ok) {
      const sheetList = res.sheets && res.sheets.length > 0 ? res.sheets.join(', ') : '-';
      setTestResult({
        ok: true,
        message: `Terhubung ke "${res.store}". Sheet ditemukan: ${sheetList}.`,
      });
      onNotify?.(`Pengaturan disimpan & terhubung ke "${res.store}".`, 'success');
    } else {
      const errMsg = res.error || 'Gagal terhubung ke Google Sheets.';
      setTestResult({
        ok: false,
        message: errMsg,
      });
      onNotify?.(`Pengaturan disimpan lokal, tetapi koneksi gagal: ${errMsg}`, 'error');
    }
  }

  async function handleCopy(target: 'setup' | 'code') {
    const content = target === 'setup' ? SETUP_GS_CODE : CODE_GS_CODE;
    const filename = target === 'setup' ? 'setup.gs' : 'code.gs';
    try {
      await navigator.clipboard.writeText(content);
      setCopiedFile(target);
      onNotify?.(`Kode ${filename} berhasil disalin.`, 'success');
      window.setTimeout(() => setCopiedFile(null), 2000);
    } catch {
      downloadTextFile(filename, content);
      onNotify?.(`File ${filename} berhasil diunduh.`, 'success');
    }
  }

  return (
    <div className={embedded ? 'py-4' : 'mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:py-6'}>
      {!embedded && (
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#101828]">
            Integrasi Google Sheets
          </h1>
          <p className="mt-1 text-sm text-[#667085]">
            Hubungkan web app kasir ke spreadsheet Anda menggunakan{' '}
            <span className="font-mono text-xs text-[#101828]">setup.gs</span> dan{' '}
            <span className="font-mono text-xs text-[#101828]">code.gs</span>.
          </p>
        </div>
      )}

      <div className={`${embedded ? '' : 'mt-6'} grid grid-cols-1 gap-6 lg:grid-cols-12`}>
        {/* Left column: Connection & Store Settings */}
        <section className="space-y-6 lg:col-span-5">
          <form
            onSubmit={handleSaveAndTest}
            className="rounded-xl border border-[#E4E7EC] bg-white p-5 space-y-4"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-[#101828]">
                Koneksi Web App Apps Script
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                {settings.lastSyncedAt
                  ? `Sinkron terakhir: ${formatDateTimeID(settings.lastSyncedAt)}`
                  : 'Belum pernah tersinkronisasi.'}
              </p>
            </div>

            <div>
              <label htmlFor="apps-script-url" className="mb-1 block text-xs font-medium text-[#475467]">
                URL Deployment Web App (/exec)
              </label>
              <input
                id="apps-script-url"
                type="url"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-xs text-[#101828] placeholder:font-sans placeholder:text-sm placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>

            {testResult && (
              <p
                className={`rounded-lg border px-3 py-2.5 text-xs leading-relaxed ${
                  testResult.ok
                    ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#115E59]'
                    : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                }`}
              >
                {testResult.message}
              </p>
            )}

            <div className="border-t border-[#EEF0F3] pt-4 space-y-3">
              <h3 className="text-xs font-semibold text-[#475467]">Identitas Struk</h3>
              <div>
                <label htmlFor="store-name" className="mb-1 block text-xs font-medium text-[#667085]">
                  Nama Toko
                </label>
                <input
                  id="store-name"
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E4E7EC] px-3 text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="store-phone" className="mb-1 block text-xs font-medium text-[#667085]">
                    Telepon
                  </label>
                  <input
                    id="store-phone"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E4E7EC] px-3 text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
                <div>
                  <label htmlFor="store-address" className="mb-1 block text-xs font-medium text-[#667085]">
                    Alamat
                  </label>
                  <input
                    id="store-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E4E7EC] px-3 text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="store-wa" className="mb-1 block text-xs font-medium text-[#667085]">
                  Nomor WhatsApp Toko (untuk tombol WA melayang)
                </label>
                <input
                  id="store-wa"
                  type="tel"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="6281234567890"
                  className="h-10 w-full rounded-lg border border-[#E4E7EC] px-3 font-mono text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
              <div>
                <label htmlFor="store-footer" className="mb-1 block text-xs font-medium text-[#667085]">
                  Pesan Bawah Struk
                </label>
                <input
                  id="store-footer"
                  type="text"
                  value={receiptFooter}
                  onChange={(e) => setReceiptFooter(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E4E7EC] px-3 text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={testing}
              className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#0D655E] disabled:opacity-60 cursor-pointer"
            >
              {testing ? 'Menguji koneksi...' : 'Simpan & Tes Koneksi'}
            </button>
          </form>

          {/* Manual Sync Actions */}
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#101828]">
              Sinkronisasi Data
            </h2>
            <p className="text-xs text-[#667085]">
              Saat URL terhubung, setiap transaksi otomatis dikirim ke sheet{' '}
              <span className="font-mono text-[#101828]">Transaksi</span>,{' '}
              <span className="font-mono text-[#101828]">Detail_Transaksi</span>, dan stok dipotong
              di sheet <span className="font-mono text-[#101828]">Produk</span>.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={onPullFromSheets}
                disabled={!validUrl || isBusy}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] hover:bg-[#F6F7F9] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${isBusy ? 'animate-spin' : ''}`} />
                <span>Tarik Produk &amp; Riwayat dari Sheets</span>
              </button>
              <button
                type="button"
                onClick={onPushProductsToSheets}
                disabled={!validUrl || isBusy}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] hover:bg-[#F6F7F9] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                Kirim Semua Produk Lokal ({productCount}) ke Sheets
              </button>
              <button
                type="button"
                onClick={onSyncPendingQueue}
                disabled={!validUrl || isBusy || pendingCount === 0}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] hover:bg-[#F6F7F9] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                Kirim Antrean Transaksi ({pendingCount})
              </button>
            </div>
          </div>

          {/* Setup Guide */}
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
            <h2 className="font-display text-base font-semibold text-[#101828]">
              Langkah Pemasangan
            </h2>
            <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#475467] list-decimal list-inside">
              <li>Buat Google Spreadsheet baru di Google Drive Anda.</li>
              <li>
                Buka menu <strong className="text-[#101828]">Ekstensi → Apps Script</strong>.
              </li>
              <li>
                Buat file <span className="font-mono text-[#101828]">setup.gs</span> dan{' '}
                <span className="font-mono text-[#101828]">code.gs</span>, lalu tempel kode di
                samping.
              </li>
              <li>
                Pilih fungsi <span className="font-mono text-[#101828]">setupSpreadsheet</span> lalu
                klik <strong className="text-[#101828]">Jalankan</strong> untuk membuat 5 sheet
                otomatis.
              </li>
              <li>
                Klik <strong className="text-[#101828]">Terapkan → Deployment baru → Aplikasi web</strong>{' '}
                (Jalankan sebagai: <em>Saya</em>, Akses: <em>Siapa saja</em>), lalu tempel URL{' '}
                <span className="font-mono text-[#101828]">/exec</span> ke form di atas.
              </li>
            </ol>
          </div>
        </section>

        {/* Right column: Code viewer for setup.gs & code.gs */}
        <section className="lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7EC] px-4 py-3">
              <div className="inline-flex rounded-lg bg-[#EEF0F3] p-1">
                <button
                  type="button"
                  onClick={() => setActiveFile('setup')}
                  className={`min-h-[34px] rounded-md px-3.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeFile === 'setup' ? 'bg-white text-[#101828] shadow-xs' : 'text-[#475467]'
                  }`}
                >
                  setup.gs
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFile('code')}
                  className={`min-h-[34px] rounded-md px-3.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeFile === 'code' ? 'bg-white text-[#101828] shadow-xs' : 'text-[#475467]'
                  }`}
                >
                  code.gs
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(activeFile)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-semibold text-[#344054] hover:bg-[#F6F7F9] whitespace-nowrap cursor-pointer"
                >
                  {copiedFile === activeFile ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#0F766E]" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Salin Kode</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile(activeFilename, activeCode);
                    onNotify?.(`File ${activeFilename} berhasil diunduh.`, 'success');
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#101828] px-3 text-xs font-semibold text-white hover:bg-[#1D2939] whitespace-nowrap cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh {activeFilename}</span>
                </button>
              </div>
            </div>

            <pre className="max-h-[680px] overflow-auto bg-[#0F172A] p-5 font-mono text-[12px] leading-relaxed text-[#E2E8F0]">
              <code>{activeCode}</code>
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
