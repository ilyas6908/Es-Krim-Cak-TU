import { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Cloud,
  CloudOff,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  Upload,
} from 'lucide-react';

interface CloudSyncManagerProps {
  user: User | null;
  authReady: boolean;
  liveSyncEnabled: boolean;
  isBusy: boolean;
  productCount: number;
  transactionCount: number;
  shiftCount: number;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onToggleLiveSync: (enabled: boolean) => void;
  onUploadAll: () => Promise<void>;
  onPullOnce: () => Promise<void>;
}

export function CloudSyncManager({
  user,
  authReady,
  liveSyncEnabled,
  isBusy,
  productCount,
  transactionCount,
  shiftCount,
  onSignIn,
  onSignOut,
  onToggleLiveSync,
  onUploadAll,
  onPullOnce,
}: CloudSyncManagerProps) {
  const [signingIn, setSigningIn] = useState(false);

  async function handleSignInClick() {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 lg:col-span-7">
        <div className="flex items-start gap-3">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF7F5] text-[#0F766E]">
            {user ? (
              <Cloud className="h-5 w-5" aria-hidden="true" />
            ) : (
              <CloudOff className="h-5 w-5 text-[#667085]" aria-hidden="true" />
            )}
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#101828]">
              Sinkronisasi Cloud Real-Time (Firebase)
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#667085]">
              Masuk dengan akun Google agar data produk, stok, harga modal/HPP, pengaturan QRIS,
              rekening transfer, transaksi, dan rekap tutup shift tersinkron otomatis di banyak HP
              maupun PC secara aman.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-[#E4E7EC] bg-[#FAFBFB] p-4">
          {!authReady ? (
            <p className="text-xs text-[#667085]">Memeriksa status login akun...</p>
          ) : user ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#0F766E]">Terhubung ke Cloud</p>
                <p className="truncate text-sm font-semibold text-[#101828]">
                  {user.displayName || user.email}
                </p>
                <p className="truncate font-mono text-[11px] text-[#667085]">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void onSignOut()}
                disabled={isBusy}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3.5 text-xs font-semibold text-[#344054] hover:bg-[#F6F7F9] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#101828]">Belum masuk akun Google</p>
                <p className="text-xs text-[#667085]">
                  Saat ini data tersimpan lokal di browser ini (dan Google Sheets jika diaktifkan).
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSignInClick()}
                disabled={signingIn}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 text-xs font-semibold text-white hover:bg-[#0D655E] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{signingIn ? 'Membuka login...' : 'Masuk dengan Google'}</span>
              </button>
            </div>
          )}
        </div>

        {user && (
          <div className="mt-5 space-y-4">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E4E7EC] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-[#101828]">Sinkron Real-Time Otomatis</p>
                <p className="text-xs text-[#667085]">
                  Perubahan stok, transaksi baru, QRIS, dan shift langsung terpantau di perangkat
                  lain yang masuk dengan akun Google yang sama.
                </p>
              </div>
              <input
                type="checkbox"
                checked={liveSyncEnabled}
                onChange={(e) => onToggleLiveSync(e.target.checked)}
                className="h-5 w-5 shrink-0 rounded accent-[#0F766E]"
              />
            </label>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => void onUploadAll()}
                disabled={isBusy}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 text-xs font-semibold text-white hover:bg-[#0D655E] disabled:opacity-60 cursor-pointer"
              >
                {isBusy ? (
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Unggah Data Lokal ke Cloud</span>
              </button>
              <button
                type="button"
                onClick={() => void onPullOnce()}
                disabled={isBusy}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#D0D5DD] bg-white px-4 text-xs font-semibold text-[#344054] hover:bg-[#F6F7F9] disabled:opacity-60 cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Tarik Data Terbaru dari Cloud</span>
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-[#E4E7EC] bg-[#FAFBFB] p-5 lg:col-span-5">
        <h3 className="font-display text-sm font-semibold text-[#101828]">
          Ringkasan Data Perangkat Ini
        </h3>
        <dl className="mt-3 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-lg border border-[#E4E7EC] bg-white p-3">
            <dt className="text-[11px] text-[#667085]">Produk</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#101828] tabular-nums">
              {productCount}
            </dd>
          </div>
          <div className="rounded-lg border border-[#E4E7EC] bg-white p-3">
            <dt className="text-[11px] text-[#667085]">Transaksi</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#101828] tabular-nums">
              {transactionCount}
            </dd>
          </div>
          <div className="rounded-lg border border-[#E4E7EC] bg-white p-3">
            <dt className="text-[11px] text-[#667085]">Shift</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#101828] tabular-nums">
              {shiftCount}
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-xs leading-relaxed text-[#475467]">
          <strong>Catatan keamanan &amp; privasi:</strong> Setiap data toko dikunci khusus untuk
          akun Google Anda yang terverifikasi. Foto produk dan gambar QRIS statis tetap disimpan
          lokal di browser agar database cloud tetap cepat, ringan, dan hemat kuota.
        </p>
      </section>
    </div>
  );
}
