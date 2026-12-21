import { useState } from 'react';
import { Check, KeyRound, Lock, RotateCcw, ShieldCheck } from 'lucide-react';
import { StoreSettings } from '../types/pos';
import { DEFAULT_OWNER_PIN, hashOwnerPin, verifyOwnerPin } from '../lib/ownerAuth';

interface OwnerSecurityManagerProps {
  settings: StoreSettings;
  onSaveSettings: (next: StoreSettings) => void;
  onLockOwner: () => void;
  onNotify?: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function OwnerSecurityManager({
  settings,
  onSaveSettings,
  onLockOwner,
  onNotify,
}: OwnerSecurityManagerProps) {
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState(false);

  const lockEnabled = settings.ownerLockEnabled !== false;
  const isDefaultPin = settings.ownerPinIsDefault !== false || !settings.ownerPinHash;

  async function handleChangePin(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSavedOk(false);

    const cleanOld = oldPin.replace(/\D/g, '');
    const cleanNew = newPin.replace(/\D/g, '');
    const cleanConfirm = confirmPin.replace(/\D/g, '');

    if (cleanNew.length < 4 || cleanNew.length > 8) {
      setFormError('PIN baru harus terdiri dari 4 sampai 8 digit angka.');
      return;
    }
    if (cleanNew !== cleanConfirm) {
      setFormError('Konfirmasi PIN baru tidak sama.');
      return;
    }

    setSaving(true);
    const oldValid = await verifyOwnerPin(cleanOld, settings.ownerPinHash);
    if (!oldValid) {
      setSaving(false);
      setFormError(
        isDefaultPin
          ? `PIN lama salah. PIN standar saat ini adalah ${DEFAULT_OWNER_PIN}.`
          : 'PIN lama tidak sesuai.',
      );
      return;
    }

    const nextHash = await hashOwnerPin(cleanNew);
    const nextIsDefault = cleanNew === DEFAULT_OWNER_PIN;
    onSaveSettings({
      ...settings,
      ownerPinHash: nextHash,
      ownerPinIsDefault: nextIsDefault,
    });

    setSaving(false);
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    setSavedOk(true);
    onNotify?.('PIN pemilik toko berhasil diperbarui.', 'success');
    window.setTimeout(() => setSavedOk(false), 2500);
  }

  async function handleResetDefaultPin() {
    setFormError(null);
    const defaultHash = await hashOwnerPin(DEFAULT_OWNER_PIN);
    onSaveSettings({
      ...settings,
      ownerPinHash: defaultHash,
      ownerPinIsDefault: true,
    });
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    onNotify?.(`PIN pemilik direset ke PIN standar (${DEFAULT_OWNER_PIN}).`, 'info');
  }

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Status & Toggle */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 space-y-5 lg:col-span-5">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold text-[#101828]">
              Kunci Pemilik Toko
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#667085]">
              Lindungi halaman <strong>Stok</strong>, <strong>Laporan</strong>,{' '}
              <strong>Riwayat</strong>, dan <strong>Pengaturan</strong> dengan PIN. Halaman{' '}
              <strong>Kasir</strong> dan <strong>Agenda</strong> tetap terbuka agar pelayanan cepat.
            </p>
          </div>
        </div>

        <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E4E7EC] px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-[#101828]">Aktifkan login PIN pemilik</p>
            <p className="text-xs text-[#667085]">
              Wajibkan PIN saat membuka menu khusus pemilik di perangkat ini.
            </p>
          </div>
          <input
            type="checkbox"
            checked={lockEnabled}
            onChange={(e) => {
              onSaveSettings({ ...settings, ownerLockEnabled: e.target.checked });
              onNotify?.(
                e.target.checked
                  ? 'Kunci PIN pemilik diaktifkan.'
                  : 'Kunci PIN pemilik dinonaktifkan.',
                e.target.checked ? 'success' : 'info',
              );
            }}
            className="h-5 w-5 rounded accent-[#0F766E]"
          />
        </label>

        {isDefaultPin ? (
          <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
            <p className="font-semibold">
              Anda masih menggunakan PIN standar:{' '}
              <span className="font-mono text-sm tracking-widest tabular-nums">
                {DEFAULT_OWNER_PIN}
              </span>
            </p>
            <p className="mt-1 leading-relaxed">
              Demi keamanan data omzet dan stok, segera ganti PIN standar dengan kode rahasia Anda
              melalui formulir di samping.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-4 py-3 text-xs text-[#115E59]">
            <p className="font-semibold">PIN khusus pemilik sudah aktif.</p>
            <p className="mt-1 leading-relaxed">
              PIN disimpan dalam bentuk hash terenkripsi satu arah pada perangkat ini.
            </p>
          </div>
        )}

        <div className="space-y-2 border-t border-[#EEF0F3] pt-4">
          <button
            type="button"
            onClick={onLockOwner}
            disabled={!lockEnabled}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#101828] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D2939] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>Kunci Mode Pemilik Sekarang</span>
          </button>

          {!isDefaultPin && (
            <button
              type="button"
              onClick={() => void handleResetDefaultPin()}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#D0D5DD] bg-white px-4 text-xs font-semibold text-[#344054] transition-colors hover:bg-[#F6F7F9] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset ke PIN Standar ({DEFAULT_OWNER_PIN})</span>
            </button>
          )}
        </div>

        <p className="text-[11px] leading-relaxed text-[#667085]">
          Catatan: Kunci PIN ini bekerja secara lokal di perangkat/browser ini untuk memisahkan
          akses kasir dan pemilik. Sesi otomatis terkunci kembali saat tab browser ditutup.
        </p>
      </section>

      {/* Right: Change PIN Form */}
      <form
        onSubmit={(e) => void handleChangePin(e)}
        className="rounded-xl border border-[#E4E7EC] bg-white p-5 space-y-4 lg:col-span-7"
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF0F3] text-[#344054]">
            <KeyRound className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold text-[#101828]">
              Ubah PIN Pemilik
            </h2>
            <p className="mt-0.5 text-xs text-[#667085]">
              Gunakan 4 sampai 8 digit angka yang mudah Anda ingat tetapi sulit ditebak orang lain.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-1 sm:max-w-md">
          <div>
            <label htmlFor="old-owner-pin" className="mb-1.5 block text-xs font-semibold text-[#344054]">
              PIN Saat Ini {isDefaultPin ? `(Standar: ${DEFAULT_OWNER_PIN})` : ''}
            </label>
            <input
              id="old-owner-pin"
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={oldPin}
              onChange={(e) => setOldPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder={isDefaultPin ? DEFAULT_OWNER_PIN : 'Masukkan PIN lama'}
              className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-sm tracking-widest text-[#101828] tabular-nums placeholder:font-sans placeholder:tracking-normal placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>

          <div>
            <label htmlFor="new-owner-pin" className="mb-1.5 block text-xs font-semibold text-[#344054]">
              PIN Baru (4–8 angka)
            </label>
            <input
              id="new-owner-pin"
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="Contoh: 250899"
              className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-sm tracking-widest text-[#101828] tabular-nums placeholder:font-sans placeholder:tracking-normal placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>

          <div>
            <label htmlFor="confirm-owner-pin" className="mb-1.5 block text-xs font-semibold text-[#344054]">
              Ulangi PIN Baru
            </label>
            <input
              id="confirm-owner-pin"
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="Ketik ulang PIN baru"
              className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-sm tracking-widest text-[#101828] tabular-nums placeholder:font-sans placeholder:tracking-normal placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>
        </div>

        {formError && (
          <p role="alert" className="text-xs font-medium text-[#B91C1C]">
            {formError}
          </p>
        )}

        <div className="pt-1 sm:max-w-md">
          <button
            type="submit"
            disabled={saving || !oldPin || !newPin || !confirmPin}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {savedOk ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>PIN Baru Tersimpan</span>
              </>
            ) : (
              <span>{saving ? 'Menyimpan...' : 'Simpan PIN Baru'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
