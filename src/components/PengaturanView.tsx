import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Download,
  Laptop,
  Lightbulb,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { CardSize, LayoutDensity, Product, StoreSettings, Transaction } from '../types/pos';
import { DevicePlatform } from '../hooks/usePWAInstall';
import { formatRupiah, getDateKey, getTodayKey } from '../lib/format';
import { SheetsView } from './SheetsView';
import { ProductPhotoManager } from './ProductPhotoManager';
import { StoreLocationManager } from './StoreLocationManager';
import { OwnerSecurityManager } from './OwnerSecurityManager';
import { PaymentSettingsManager } from './PaymentSettingsManager';
import { CloudSyncManager } from './CloudSyncManager';

interface PengaturanViewProps {
  settings: StoreSettings;
  products: Product[];
  transactions: Transaction[];
  pendingCount: number;
  isSyncBusy: boolean;
  platform: DevicePlatform;
  platformLabel: string;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstallApp: () => void;
  onOpenInstallGuide: () => void;
  onSaveSettings: (next: StoreSettings) => void;
  onPullFromSheets: () => Promise<void>;
  onPushProductsToSheets: () => Promise<void>;
  onSyncPendingQueue: () => Promise<void>;
  onGoToStok: () => void;
  onUpdateProductImage: (productId: string, nextImage: string | undefined) => void;
  requestedTab?: SettingsTab;
  requestedTabKey?: number;
  onSavedToast?: (msg: string) => void;
  onNotify?: (text: string, tone?: 'success' | 'info' | 'error') => void;
  onLockOwner: () => void;
  cloudUser: User | null;
  cloudAuthReady: boolean;
  cloudLiveSyncEnabled: boolean;
  cloudShiftCount: number;
  onCloudSignIn: () => Promise<void>;
  onCloudSignOut: () => Promise<void>;
  onToggleCloudLiveSync: (enabled: boolean) => void;
  onCloudUploadAll: () => Promise<void>;
  onCloudPullOnce: () => Promise<void>;
}

export type SettingsTab = 'perangkat' | 'lokasi' | 'pembayaran' | 'cloud' | 'foto' | 'keamanan' | 'saran' | 'sheets';

const DENSITY_OPTIONS: { id: LayoutDensity; label: string; desc: string }[] = [
  { id: 'auto', label: 'Otomatis', desc: 'Menyesuaikan lebar layar HP, tablet, atau PC.' },
  { id: 'compact', label: 'Kompak (HP)', desc: 'Jarak rapat agar lebih banyak menu terlihat.' },
  { id: 'comfortable', label: 'Seimbang (Tablet)', desc: 'Tombol sentuh lega dan nyaman dipakai berdiri.' },
  { id: 'spacious', label: 'Lega (Desktop)', desc: 'Grid lapang dengan kontras tinggi di monitor.' },
];

const CARD_SIZE_OPTIONS: { id: CardSize; label: string }[] = [
  { id: 'small', label: 'Ringkas' },
  { id: 'medium', label: 'Normal' },
  { id: 'large', label: 'Besar' },
];

export function PengaturanView({
  settings,
  products,
  transactions,
  pendingCount,
  isSyncBusy,
  platform,
  platformLabel,
  isInstallable,
  isInstalled,
  onInstallApp,
  onOpenInstallGuide,
  onSaveSettings,
  onPullFromSheets,
  onPushProductsToSheets,
  onSyncPendingQueue,
  onGoToStok,
  onUpdateProductImage,
  requestedTab,
  requestedTabKey,
  onSavedToast,
  onNotify,
  onLockOwner,
  cloudUser,
  cloudAuthReady,
  cloudLiveSyncEnabled,
  cloudShiftCount,
  onCloudSignIn,
  onCloudSignOut,
  onToggleCloudLiveSync,
  onCloudUploadAll,
  onCloudPullOnce,
}: PengaturanViewProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(requestedTab || 'perangkat');
  const [targetDraft, setTargetDraft] = useState(String(settings.dailyTarget || 500000));
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab, requestedTabKey]);

  const dynamicSuggestions = useMemo(() => {
    const tips: { title: string; detail: string; priority: 'Penting' | 'Peluang' | 'Tips' }[] = [];
    const outOfStock = products.filter((p) => p.stock <= 0);
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= p.minStock);

    if (outOfStock.length > 0) {
      tips.push({
        priority: 'Penting',
        title: `Restok ${outOfStock.length} menu yang sudah habis`,
        detail: `${outOfStock.map((p) => p.name).slice(0, 3).join(', ')} tidak bisa dipesan di kasir. Segera restok atau nonaktifkan sementara agar katalog rapi.`,
      });
    }

    if (lowStock.length > 0) {
      tips.push({
        priority: 'Penting',
        title: `${lowStock.length} menu mendekati batas stok minimum`,
        detail: `Periksa ${lowStock.map((p) => `${p.name} (sisa ${p.stock})`).slice(0, 3).join(', ')} sebelum jam ramai sore dan malam.`,
      });
    }

    const todayKey = getTodayKey();
    const todayTrx = transactions.filter(
      (t) => t.status === 'Selesai' && getDateKey(t.createdAt) === todayKey,
    );
    const todayRevenue = todayTrx.reduce((s, t) => s + t.total, 0);

    const qtyByProd = new Map<string, { name: string; qty: number }>();
    todayTrx.forEach((trx) => {
      trx.items.forEach((item) => {
        const prev = qtyByProd.get(item.productId) || { name: item.name, qty: 0 };
        prev.qty += item.qty;
        qtyByProd.set(item.productId, prev);
      });
    });
    const best = Array.from(qtyByProd.values()).sort((a, b) => b.qty - a.qty)[0];
    if (best) {
      tips.push({
        priority: 'Peluang',
        title: `Paket bundling untuk "${best.name}"`,
        detail: `Menu ini paling laris hari ini (${best.qty} terjual). Tawarkan tambahan topping kacang atau Oreo dengan selisih Rp 2.000–3.000 untuk menaikkan nilai transaksi.`,
      });
    }

    if (todayTrx.length > 0 && todayRevenue < settings.dailyTarget) {
      const gap = settings.dailyTarget - todayRevenue;
      tips.push({
        priority: 'Peluang',
        title: `Kurang ${formatRupiah(gap)} menuju target harian`,
        detail: 'Promosikan Paket Pint 500ml Mix atau Paket Keluarga 1 Liter untuk pembelian bawa pulang agar target lebih cepat tercapai.',
      });
    }

    if (!settings.appsScriptUrl.trim()) {
      tips.push({
        priority: 'Penting',
        title: 'Aktifkan pencadangan otomatis ke Google Sheets',
        detail: 'Saat ini transaksi masih tersimpan di browser perangkat ini saja. Hubungkan setup.gs & code.gs agar data aman meski HP atau browser berganti.',
      });
    }

    if (!isInstalled) {
      tips.push({
        priority: 'Tips',
        title: `Pasang aplikasi di ${platformLabel}`,
        detail: 'Mode aplikasi terinstal membuka layar lebih lega tanpa bilah alamat browser, lebih cepat disentuh kasir, dan tetap bisa dibuka saat sinyal lemah.',
      });
    }

    tips.push({
      priority: 'Tips',
      title: 'Saran pengembangan berikutnya untuk Es Krim Cak TU',
      detail: 'Pertimbangkan menambahkan: (1) pencatatan modal/HPP per rasa untuk melihat laba bersih otomatis, (2) nomor WhatsApp pelanggan untuk kirim struk digital & promo ulang tahun, serta (3) tombol tutup shift kasir untuk cocokkan uang laci.',
    });

    return tips;
  }, [products, transactions, settings, isInstalled, platformLabel]);

  function handleSaveDailyTarget() {
    const val = Math.max(0, Number(targetDraft.replace(/[^\d]/g, '')) || 500000);
    onSaveSettings({ ...settings, dailyTarget: val });
    setTargetDraft(String(val));
    setSavedNotice(true);
    onNotify?.(`Target omzet harian disimpan (${formatRupiah(val)}).`, 'success');
    window.setTimeout(() => setSavedNotice(false), 2000);
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#101828]">
            Pengaturan &amp; Saran
          </h1>
          <p className="mt-1 text-sm text-[#667085]">
            Sesuaikan tampilan multi-perangkat, instalasi PWA, saran operasional, dan Google Sheets.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-[#EEF0F3] p-1 self-start overflow-x-auto max-w-full">
          {(
            [
              { id: 'perangkat', label: 'Perangkat & Tampilan' },
              { id: 'lokasi', label: 'Lokasi Toko' },
              { id: 'pembayaran', label: 'Pembayaran' },
              { id: 'cloud', label: 'Cloud Sync' },
              { id: 'foto', label: 'Foto Produk' },
              { id: 'keamanan', label: 'Keamanan' },
              { id: 'saran', label: 'Saran' },
              { id: 'sheets', label: 'Sheets & Struk' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[36px] rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-[#101828] shadow-xs'
                  : 'text-[#475467] hover:text-[#101828]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'perangkat' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* PWA Multi-Device Install Card */}
          <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 lg:col-span-5">
            <h2 className="font-display text-base font-semibold text-[#101828]">
              Instalasi Multi-Perangkat (PWA)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#667085]">
              Bisa dipasang di HP Android, iPhone (iOS), iPad, tablet, PC, maupun laptop tanpa
              melalui Play Store / App Store.
            </p>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#E4E7EC] bg-[#FAFBFB] px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                {platform === 'ios' || platform === 'android' ? (
                  <Smartphone className="h-5 w-5 text-[#0F766E] shrink-0" aria-hidden="true" />
                ) : platform === 'ipad' ? (
                  <Tablet className="h-5 w-5 text-[#0F766E] shrink-0" aria-hidden="true" />
                ) : (
                  <Laptop className="h-5 w-5 text-[#0F766E] shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#101828]">{platformLabel}</p>
                  <p className="text-xs text-[#667085]">
                    {isInstalled ? 'Terinstal (mode layar penuh)' : 'Berjalan di browser'}
                  </p>
                </div>
              </div>
              {isInstalled && <Check className="h-5 w-5 text-[#0F766E] shrink-0" aria-label="Terinstal" />}
            </div>

            <div className="mt-4 flex flex-col gap-2">
              {!isInstalled && isInstallable && (
                <button
                  type="button"
                  onClick={onInstallApp}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#0D655E] cursor-pointer"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Pasang di Perangkat Ini</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenInstallGuide}
                className="inline-flex min-h-[42px] w-full items-center justify-center rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
              >
                Panduan iOS, iPad, Android &amp; PC
              </button>
            </div>

            <div className="mt-5 border-t border-[#EEF0F3] pt-4 text-xs leading-relaxed text-[#667085]">
              <p className="font-semibold text-[#344054]">Rekomendasi perangkat kasir:</p>
              <ul className="mt-1.5 space-y-1 list-disc list-inside">
                <li><strong>HP:</strong> Ideal untuk kasir keliling / bazar (keranjang slide-up).</li>
                <li><strong>Tablet / iPad:</strong> Gunakan posisi mendatar (landscape) untuk menu + keranjang berdampingan.</li>
                <li><strong>PC / Laptop:</strong> Cepat dengan cetak struk 80mm &amp; rekap bulanan.</li>
              </ul>
            </div>
          </section>

          {/* Adaptive Layout & Cashier Preferences */}
          <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 space-y-6 lg:col-span-7">
            <div>
              <h2 className="font-display text-base font-semibold text-[#101828]">
                Penyesuaian Tata Letak Kasir
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                Pengaturan tersimpan otomatis di perangkat ini sehingga tiap HP, tablet, atau PC
                bisa memiliki kenyamanan berbeda.
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[#344054]">Kepadatan Layar</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DENSITY_OPTIONS.map((opt) => {
                  const active = settings.density === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onSaveSettings({ ...settings, density: opt.id });
                        onNotify?.(`Kepadatan layar diubah ke ${opt.label}.`, 'success');
                      }}
                      className={`rounded-xl border px-3.5 py-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#0F766E] bg-[#F0FDFA]'
                          : 'border-[#E4E7EC] bg-white hover:border-[#D0D5DD]'
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#101828]">{opt.label}</p>
                      <p className="mt-0.5 text-xs text-[#667085]">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[#344054]">Ukuran Kartu Menu</p>
              <div className="inline-flex rounded-lg bg-[#EEF0F3] p-1">
                {CARD_SIZE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSaveSettings({ ...settings, cardSize: opt.id });
                      onNotify?.(`Ukuran kartu menu diubah ke ${opt.label}.`, 'success');
                    }}
                    className={`min-h-[38px] rounded-md px-4 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      settings.cardSize === opt.id
                        ? 'bg-white text-[#101828] shadow-xs'
                        : 'text-[#475467] hover:text-[#101828]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[#EEF0F3] pt-4">
              <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E4E7EC] px-4 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-[#101828]">Efek suara sentuhan kasir</p>
                  <p className="text-xs text-[#667085]">
                    Bunyi klik halus saat menambahkan menu ke keranjang.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.soundFeedback}
                  onChange={(e) => {
                    onSaveSettings({ ...settings, soundFeedback: e.target.checked });
                    onNotify?.(
                      e.target.checked
                        ? 'Efek suara sentuhan kasir diaktifkan.'
                        : 'Efek suara sentuhan kasir dinonaktifkan.',
                      e.target.checked ? 'success' : 'info',
                    );
                  }}
                  className="h-5 w-5 rounded accent-[#0F766E]"
                />
              </label>

              <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E4E7EC] px-4 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-[#101828]">Cetak struk otomatis</p>
                  <p className="text-xs text-[#667085]">
                    Langsung membuka dialog print setelah pembayaran selesai (cocok untuk PC kasir).
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoPrintReceipt}
                  onChange={(e) => {
                    onSaveSettings({ ...settings, autoPrintReceipt: e.target.checked });
                    onNotify?.(
                      e.target.checked
                        ? 'Cetak struk otomatis diaktifkan.'
                        : 'Cetak struk otomatis dinonaktifkan.',
                      e.target.checked ? 'success' : 'info',
                    );
                  }}
                  className="h-5 w-5 rounded accent-[#0F766E]"
                />
              </label>
            </div>

            <div className="border-t border-[#EEF0F3] pt-4">
              <label htmlFor="daily-target" className="mb-1.5 block text-xs font-semibold text-[#344054]">
                Target Omzet Harian (Rp) — tampil di Laporan
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="daily-target"
                  type="text"
                  inputMode="numeric"
                  value={targetDraft ? Number(targetDraft).toLocaleString('id-ID') : ''}
                  onChange={(e) => setTargetDraft(e.target.value.replace(/[^\d]/g, ''))}
                  className="h-11 flex-1 rounded-lg border border-[#D0D5DD] px-3 font-mono text-sm font-semibold text-[#101828] tabular-nums focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
                <button
                  type="button"
                  onClick={handleSaveDailyTarget}
                  className="min-h-[44px] rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white hover:bg-[#0D655E] whitespace-nowrap cursor-pointer"
                >
                  {savedNotice ? 'Tersimpan' : 'Simpan Target'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'lokasi' && (
        <StoreLocationManager
          settings={settings}
          onSaveSettings={onSaveSettings}
          onSavedToast={onSavedToast}
        />
      )}

      {activeTab === 'pembayaran' && (
        <PaymentSettingsManager
          settings={settings}
          onSaveSettings={onSaveSettings}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'cloud' && (
        <CloudSyncManager
          user={cloudUser}
          authReady={cloudAuthReady}
          liveSyncEnabled={cloudLiveSyncEnabled}
          isBusy={isSyncBusy}
          productCount={products.length}
          transactionCount={transactions.length}
          shiftCount={cloudShiftCount}
          onSignIn={onCloudSignIn}
          onSignOut={onCloudSignOut}
          onToggleLiveSync={onToggleCloudLiveSync}
          onUploadAll={onCloudUploadAll}
          onPullOnce={onCloudPullOnce}
        />
      )}

      {activeTab === 'foto' && (
        <ProductPhotoManager
          products={products}
          onUpdateProductImage={onUpdateProductImage}
        />
      )}

      {activeTab === 'keamanan' && (
        <OwnerSecurityManager
          settings={settings}
          onSaveSettings={onSaveSettings}
          onLockOwner={onLockOwner}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'saran' && (
        <div className="mt-6 space-y-4">
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
            <div className="flex items-start gap-3">
              <Lightbulb className="mt-0.5 h-5 w-5 text-[#0F766E] shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-semibold text-[#101828]">
                  Saran Cerdas Berdasarkan Data Es Krim Cak TU
                </h2>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Dihitung langsung dari kondisi stok, target harian, penjualan hari ini, dan status
                  perangkat Anda.
                </p>
              </div>
            </div>

            <div className="mt-5 divide-y divide-[#EEF0F3]">
              {dynamicSuggestions.map((tip, idx) => (
                <div key={idx} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#101828]">{tip.title}</h3>
                    <span
                      className={`text-xs font-semibold ${
                        tip.priority === 'Penting'
                          ? 'text-[#B45309]'
                          : tip.priority === 'Peluang'
                          ? 'text-[#0F766E]'
                          : 'text-[#667085]'
                      }`}
                    >
                      {tip.priority}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#475467]">{tip.detail}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-[#EEF0F3] pt-4">
              <button
                type="button"
                onClick={onGoToStok}
                className="min-h-[40px] rounded-lg border border-[#D0D5DD] bg-white px-4 text-xs font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
              >
                Kelola Stok Sekarang
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('sheets')}
                className="min-h-[40px] rounded-lg border border-[#D0D5DD] bg-white px-4 text-xs font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
              >
                Buka Pengaturan Sheets
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
            <h2 className="font-display text-base font-semibold text-[#101828]">
              Saran Pengembangan Menjadi Toko Online
            </h2>
            <p className="mt-0.5 text-xs text-[#667085]">
              Langkah bertahap agar web app Es Krim Cak TU siap menerima pesanan langsung dari
              pelanggan di HP maupun PC.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="border-t border-[#EEF0F3] pt-3">
                <p className="text-xs font-semibold text-[#0F766E]">Tahap 1 · Etalase &amp; Order WA</p>
                <h3 className="mt-1 text-sm font-semibold text-[#101828]">
                  Pisahkan Halaman Pembeli &amp; Kasir
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475467]">
                  Buat halaman depan khusus pelanggan (katalog, foto, harga, keranjang) dan kunci
                  halaman kasir/laporan dengan login atau PIN agar data omzet aman.
                </p>
              </div>

              <div className="border-t border-[#EEF0F3] pt-3">
                <p className="text-xs font-semibold text-[#0F766E]">Tahap 1 · Logistik Dingin</p>
                <h3 className="mt-1 text-sm font-semibold text-[#101828]">
                  Opsi Pick-Up, Ongkir &amp; Ice Gel
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475467]">
                  Tambahkan pilihan ambil di toko atau kurir instan, estimasi ongkir per km, slot
                  jam kirim, serta add-on ice gel / styrofoam box agar es krim tidak meleleh.
                </p>
              </div>

              <div className="border-t border-[#EEF0F3] pt-3">
                <p className="text-xs font-semibold text-[#0F766E]">Tahap 2 · Pembayaran</p>
                <h3 className="mt-1 text-sm font-semibold text-[#101828]">
                  Checkout QRIS &amp; Payment Gateway
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475467]">
                  Integrasikan Midtrans atau Xendit (QRIS, e-wallet, virtual account) sehingga status
                  pesanan berubah ke Lunas otomatis begitu pembayaran masuk.
                </p>
              </div>

              <div className="border-t border-[#EEF0F3] pt-3">
                <p className="text-xs font-semibold text-[#475467]">Tahap 2 · Database Pusat</p>
                <h3 className="mt-1 text-sm font-semibold text-[#101828]">
                  Upgrade dari Sheets ke Database Real-Time
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475467]">
                  Saat pesanan online ramai, pindahkan stok &amp; transaksi ke database real-time
                  (mis. Firestore atau PostgreSQL) agar dua pembeli tidak berebut stok terakhir.
                </p>
              </div>

              <div className="border-t border-[#EEF0F3] pt-3">
                <p className="text-xs font-semibold text-[#475467]">Tahap 3 · Pelacakan Order</p>
                <h3 className="mt-1 text-sm font-semibold text-[#101828]">
                  Status Pesanan &amp; Notifikasi WA
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475467]">
                  Tampilkan alur status (Menunggu Bayar → Disiapkan → Diantar → Selesai) dan kirim
                  update otomatis ke WhatsApp pelanggan lengkap dengan struk digital.
                </p>
              </div>

              <div className="border-t border-[#EEF0F3] pt-3">
                <p className="text-xs font-semibold text-[#475467]">Tahap 3 · Pemasaran</p>
                <h3 className="mt-1 text-sm font-semibold text-[#101828]">
                  Voucher, Paket Acara &amp; Poin Member
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475467]">
                  Tambahkan kode promo, form pre-order paket ultah/hajatan yang langsung masuk ke
                  tab Agenda, serta poin loyalitas berbasis nomor WhatsApp pelanggan.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'sheets' && (
        <div className="mt-2">
          <SheetsView
            embedded
            settings={settings}
            pendingCount={pendingCount}
            productCount={products.length}
            isBusy={isSyncBusy}
            onSaveSettings={onSaveSettings}
            onPullFromSheets={onPullFromSheets}
            onPushProductsToSheets={onPushProductsToSheets}
            onSyncPendingQueue={onSyncPendingQueue}
            onNotify={onNotify}
          />
        </div>
      )}
    </div>
  );
}
