import { useState } from 'react';
import { ArrowLeft, Delete, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { DEFAULT_OWNER_PIN, verifyOwnerPin } from '../lib/ownerAuth';

interface OwnerLoginViewProps {
  storeName: string;
  targetLabel: string;
  storedPinHash?: string;
  isDefaultPin: boolean;
  onSuccess: () => void;
  onBackToKasir: () => void;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'del'] as const;

export function OwnerLoginView({
  storeName,
  targetLabel,
  storedPinHash,
  isDefaultPin,
  onSuccess,
  onBackToKasir,
}: OwnerLoginViewProps) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const maxLength = 8;

  async function submitPin(candidate: string) {
    const clean = candidate.replace(/\D/g, '');
    if (clean.length < 4) {
      setErrorMsg('Masukkan minimal 4 digit PIN pemilik.');
      return;
    }
    setChecking(true);
    setErrorMsg(null);
    const valid = await verifyOwnerPin(clean, storedPinHash);
    setChecking(false);

    if (valid) {
      setPin('');
      onSuccess();
    } else {
      setErrorMsg(
        isDefaultPin
          ? `PIN salah. PIN standar adalah ${DEFAULT_OWNER_PIN}.`
          : 'PIN pemilik salah. Silakan coba lagi.',
      );
      setPin('');
    }
  }

  function handleKeyPress(key: (typeof KEYPAD_KEYS)[number]) {
    setErrorMsg(null);
    if (key === 'C') {
      setPin('');
      return;
    }
    if (key === 'del') {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    if (pin.length >= maxLength) return;
    const next = `${pin}${key}`;
    setPin(next);

    // Auto-submit when entering the standard 6-digit PIN length while using default PIN
    if (isDefaultPin && next.length === DEFAULT_OWNER_PIN.length && next === DEFAULT_OWNER_PIN) {
      void submitPin(next);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitPin(pin);
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md flex-col justify-center px-4 py-8 sm:px-6">
      <div className="overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-sm">
        <div className="border-b border-[#EEF0F3] bg-[#FAFBFB] px-6 py-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF7F5] text-[#0F766E]">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-3 font-display text-xl font-bold tracking-tight text-[#101828]">
            Login Pemilik Toko
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[#667085]">
            Masukkan PIN pemilik untuk membuka menu <strong className="text-[#344054]">{targetLabel}</strong>{' '}
            di {storeName}.
          </p>
        </div>

        <form onSubmit={handleFormSubmit} className="p-6 space-y-5">
          {isDefaultPin && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-3.5 py-3 text-xs text-[#115E59]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
              <div className="leading-relaxed">
                <p>
                  PIN standar pemilik:{' '}
                  <strong className="font-mono text-sm tracking-widest text-[#0F766E] tabular-nums">
                    {DEFAULT_OWNER_PIN}
                  </strong>
                </p>
                <p className="mt-0.5 text-[11px] text-[#0F766E]/90">
                  Segera ganti PIN di menu <strong>Pengaturan → Keamanan</strong> setelah masuk.
                </p>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="owner-pin-input" className="mb-1.5 block text-xs font-semibold text-[#344054]">
              PIN Pemilik (4–8 angka)
            </label>
            <div className="relative">
              <input
                id="owner-pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="off"
                maxLength={maxLength}
                value={pin}
                onChange={(e) => {
                  setErrorMsg(null);
                  setPin(e.target.value.replace(/\D/g, '').slice(0, maxLength));
                }}
                placeholder="Masukkan PIN..."
                className="h-12 w-full rounded-xl border border-[#D0D5DD] bg-white pl-4 pr-11 text-center font-mono text-lg font-bold tracking-[0.35em] text-[#101828] tabular-nums placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#667085] hover:bg-[#F6F7F9] hover:text-[#101828] cursor-pointer"
              >
                {showPin ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errorMsg && (
              <p role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
                {errorMsg}
              </p>
            )}
          </div>

          {/* Touch-friendly numeric keypad for tablet / phone POS */}
          <div className="grid grid-cols-3 gap-2">
            {KEYPAD_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleKeyPress(key)}
                className={`flex min-h-[48px] items-center justify-center rounded-xl border text-base font-semibold transition-colors active:scale-[0.98] cursor-pointer ${
                  key === 'C' || key === 'del'
                    ? 'border-[#E4E7EC] bg-[#FAFBFB] text-xs font-semibold text-[#475467] hover:bg-[#EEF0F3]'
                    : 'border-[#E4E7EC] bg-white font-mono text-[#101828] tabular-nums hover:border-[#D0D5DD] hover:bg-[#F6F7F9]'
                }`}
                aria-label={key === 'del' ? 'Hapus satu digit' : key === 'C' ? 'Hapus semua' : `Angka ${key}`}
              >
                {key === 'del' ? <Delete className="h-4.5 w-4.5" aria-hidden="true" /> : key}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={checking || pin.length < 4}
            className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {checking ? 'Memeriksa PIN...' : 'Masuk Mode Pemilik'}
          </button>

          <button
            type="button"
            onClick={onBackToKasir}
            className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-[#475467] transition-colors hover:bg-[#F6F7F9] hover:text-[#101828] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Kasir</span>
          </button>
        </form>
      </div>
    </div>
  );
}
