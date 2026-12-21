import { ExternalLink, MapPin, Navigation, Pencil, X } from 'lucide-react';
import {
  StoreMapFrame,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsSearchUrl,
} from './StoreMapFrame';

interface StoreMapModalProps {
  open: boolean;
  storeName: string;
  address: string;
  onClose: () => void;
  onEditLocation: () => void;
}

export function StoreMapModal({
  open,
  storeName,
  address,
  onClose,
  onEditLocation,
}: StoreMapModalProps) {
  if (!open) return null;

  const trimmedAddress = address.trim();
  const searchUrl = buildGoogleMapsSearchUrl(trimmedAddress, storeName);
  const directionsUrl = buildGoogleMapsDirectionsUrl(trimmedAddress, storeName);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-map-modal-title"
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E7EC] px-5 py-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
              <MapPin className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="store-map-modal-title"
                className="font-display text-base font-bold text-[#101828]"
              >
                Lokasi {storeName}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#667085] break-words">
                {trimmedAddress || 'Belum ada alamat yang diatur. Tambahkan alamat toko di Pengaturan.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup peta lokasi"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#475467] transition-colors hover:bg-[#F6F7F9] hover:text-[#101828] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          <StoreMapFrame
            storeName={storeName}
            address={trimmedAddress}
            heightClass="h-[300px] sm:h-[360px]"
            showFooter={false}
          />
        </div>

        <div className="flex flex-col gap-2 border-t border-[#E4E7EC] bg-[#FAFBFB] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={searchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D0D5DD] bg-white px-3.5 text-xs font-semibold text-[#344054] transition-colors hover:bg-[#F6F7F9] whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Buka di Google Maps</span>
            </a>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#0D655E] whitespace-nowrap"
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Rute ke Toko</span>
            </a>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onEditLocation();
            }}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#E4E7EC] bg-white px-3.5 text-xs font-semibold text-[#101828] transition-colors hover:bg-[#F6F7F9] whitespace-nowrap cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
            <span>Ubah Alamat</span>
          </button>
        </div>
      </div>
    </div>
  );
}
