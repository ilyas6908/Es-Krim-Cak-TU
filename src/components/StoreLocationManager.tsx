import { useEffect, useState } from 'react';
import { Check, ExternalLink, MapPin, RotateCcw } from 'lucide-react';
import { StoreSettings } from '../types/pos';
import { StoreMapFrame, buildGoogleMapsSearchUrl } from './StoreMapFrame';

interface StoreLocationManagerProps {
  settings: StoreSettings;
  onSaveSettings: (next: StoreSettings) => void;
  onSavedToast?: (msg: string) => void;
}

export function StoreLocationManager({
  settings,
  onSaveSettings,
  onSavedToast,
}: StoreLocationManagerProps) {
  const [nameDraft, setNameDraft] = useState(settings.storeName);
  const [addressDraft, setAddressDraft] = useState(settings.address);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setNameDraft(settings.storeName);
  }, [settings.storeName]);

  useEffect(() => {
    setAddressDraft(settings.address);
  }, [settings.address]);

  const trimmedDraftAddress = addressDraft.trim();
  const trimmedDraftName = nameDraft.trim() || 'Es Krim Cak TU';
  const hasChanges =
    trimmedDraftAddress !== settings.address.trim() ||
    trimmedDraftName !== settings.storeName.trim();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      storeName: trimmedDraftName,
      address: trimmedDraftAddress,
    });
    setSavedNotice(true);
    onSavedToast?.('Lokasi toko & peta berhasil diperbarui.');
    window.setTimeout(() => setSavedNotice(false), 2400);
  }

  function handleReset() {
    setNameDraft(settings.storeName);
    setAddressDraft(settings.address);
  }

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#E4E7EC] bg-white p-5 space-y-5 lg:col-span-5"
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
            <MapPin className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold text-[#101828]">
              Lokasi Toko &amp; Alamat Peta
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#667085]">
              Ubah alamat toko di bawah ini. Peta di samping, tombol Lokasi di dekat nama toko,
              dan header struk akan otomatis mengikuti alamat terbaru.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="location-store-name"
              className="mb-1.5 block text-xs font-semibold text-[#344054]"
            >
              Nama Toko
            </label>
            <input
              id="location-store-name"
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Es Krim Cak TU"
              className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>

          <div>
            <label
              htmlFor="location-store-address"
              className="mb-1.5 block text-xs font-semibold text-[#344054]"
            >
              Alamat Lengkap Toko
            </label>
            <textarea
              id="location-store-address"
              rows={3}
              value={addressDraft}
              onChange={(e) => setAddressDraft(e.target.value)}
              placeholder="Contoh: Jl. Tunjungan No. 12, Genteng, Surabaya, Jawa Timur"
              className="w-full resize-none rounded-lg border border-[#D0D5DD] px-3 py-2.5 text-sm leading-relaxed text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#667085]">
              Tips: sertakan nama jalan, nomor, kecamatan/kota, atau patokan gedung agar titik pin
              Google Maps lebih akurat.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="submit"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] whitespace-nowrap cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Lokasi Tersimpan</span>
              </>
            ) : (
              <span>Simpan &amp; Perbarui Peta</span>
            )}
          </button>

          {hasChanges && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#D0D5DD] bg-white px-3.5 text-xs font-semibold text-[#344054] hover:bg-[#F6F7F9] whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Batal</span>
            </button>
          )}
        </div>

        {trimmedDraftAddress && (
          <div className="border-t border-[#EEF0F3] pt-4">
            <a
              href={buildGoogleMapsSearchUrl(trimmedDraftAddress, trimmedDraftName)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Uji alamat draf ini di Google Maps</span>
            </a>
          </div>
        )}
      </form>

      <section className="space-y-2.5 lg:col-span-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#101828]">
            Pratinjau Peta Lokasi Aktif
          </h2>
          {hasChanges && (
            <span className="text-xs font-medium text-[#B45309]">
              Klik Simpan untuk memperbarui peta
            </span>
          )}
        </div>
        <StoreMapFrame
          storeName={settings.storeName}
          address={settings.address}
          heightClass="h-[320px] sm:h-[380px]"
          showFooter
        />
      </section>
    </div>
  );
}
