import { Download, Laptop, Share, Smartphone, Tablet, X } from 'lucide-react';
import { DevicePlatform } from '../hooks/usePWAInstall';

interface PWAInstallModalProps {
  open: boolean;
  platform: DevicePlatform;
  platformLabel: string;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstall: () => Promise<boolean>;
  onClose: () => void;
}

export function PWAInstallModal({
  open,
  platform,
  platformLabel,
  isInstallable,
  isInstalled,
  onInstall,
  onClose,
}: PWAInstallModalProps) {
  if (!open) return null;

  const isApple = platform === 'ios' || platform === 'ipad';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#101828]">
              Pasang Es Krim Cak TU
            </h2>
            <p className="text-xs text-[#667085]">Perangkat terdeteksi: {platformLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan instalasi"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#475467] hover:bg-[#F6F7F9] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-4 overflow-y-auto px-5 py-4 text-sm text-[#344054]">
          {isInstalled ? (
            <p className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-4 py-3 text-xs font-medium text-[#115E59]">
              Aplikasi sudah terinstal dan berjalan dalam mode layar penuh (standalone).
            </p>
          ) : isInstallable ? (
            <div className="rounded-xl border border-[#E4E7EC] bg-[#FAFBFB] p-4">
              <p className="text-xs leading-relaxed text-[#475467]">
                Browser Anda mendukung instalasi langsung satu klik agar aplikasi terbuka seperti
                aplikasi native dan bisa dipakai saat sinyal lemah.
              </p>
              <button
                type="button"
                onClick={async () => {
                  const ok = await onInstall();
                  if (ok) onClose();
                }}
                className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#0D655E] cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Pasang Sekarang</span>
              </button>
            </div>
          ) : null}

          <div className="space-y-3">
            <div
              className={`rounded-xl border p-3.5 ${
                isApple ? 'border-[#0F766E] bg-[#F0FDFA]/50' : 'border-[#E4E7EC] bg-white'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-[#101828]">
                <Smartphone className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                <span>iPhone &amp; iPad (Safari)</span>
              </div>
              <ol className="mt-2 space-y-1 text-xs leading-relaxed text-[#475467] list-decimal list-inside">
                <li>Pastikan membuka aplikasi ini menggunakan browser <strong>Safari</strong>.</li>
                <li>
                  Ketuk ikon <strong className="inline-flex items-center gap-1">Bagikan <Share className="inline h-3 w-3" /></strong> di toolbar bawah (iPhone) atau kanan atas (iPad).
                </li>
                <li>Gulir lalu pilih <strong>Tambahkan ke Layar Utama</strong> (Add to Home Screen).</li>
                <li>Ketuk <strong>Tambah</strong>. Ikon Cak TU POS muncul di layar utama.</li>
              </ol>
            </div>

            <div
              className={`rounded-xl border p-3.5 ${
                platform === 'android' ? 'border-[#0F766E] bg-[#F0FDFA]/50' : 'border-[#E4E7EC] bg-white'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-[#101828]">
                <Tablet className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                <span>HP &amp; Tablet Android (Chrome / Edge)</span>
              </div>
              <ol className="mt-2 space-y-1 text-xs leading-relaxed text-[#475467] list-decimal list-inside">
                <li>Ketuk menu <strong>⋮</strong> di sudut kanan atas browser.</li>
                <li>Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</li>
                <li>Konfirmasi dengan mengetuk <strong>Instal</strong>.</li>
              </ol>
            </div>

            <div
              className={`rounded-xl border p-3.5 ${
                platform === 'desktop' ? 'border-[#0F766E] bg-[#F0FDFA]/50' : 'border-[#E4E7EC] bg-white'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-[#101828]">
                <Laptop className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                <span>PC &amp; Laptop (Chrome / Edge / macOS Safari)</span>
              </div>
              <ol className="mt-2 space-y-1 text-xs leading-relaxed text-[#475467] list-decimal list-inside">
                <li>Klik ikon <strong>Instal</strong> di sisi kanan bilah alamat Chrome/Edge.</li>
                <li>Di Safari macOS, pilih menu <strong>File → Tambah ke Dock</strong>.</li>
                <li>Aplikasi berjalan di jendela tersendiri tanpa toolbar browser.</li>
              </ol>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E4E7EC] bg-[#FAFBFB] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] w-full rounded-xl border border-[#D0D5DD] bg-white text-sm font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
