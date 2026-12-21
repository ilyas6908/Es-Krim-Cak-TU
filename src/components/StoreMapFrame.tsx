import { ExternalLink, MapPin, Navigation } from 'lucide-react';

interface StoreMapFrameProps {
  storeName: string;
  address: string;
  heightClass?: string;
  showFooter?: boolean;
}

export function buildGoogleMapsSearchUrl(address: string, storeName?: string): string {
  const query = address.trim() || storeName?.trim() || 'Indonesia';
  const params = new URLSearchParams({
    api: '1',
    query,
  });
  return `https://www.google.com/maps/search/?${params.toString()}`;
}

export function buildGoogleMapsDirectionsUrl(address: string, storeName?: string): string {
  const destination = address.trim() || storeName?.trim() || 'Indonesia';
  const params = new URLSearchParams({
    api: '1',
    destination,
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function StoreMapFrame({
  storeName,
  address,
  heightClass = 'h-[280px] sm:h-[320px]',
  showFooter = true,
}: StoreMapFrameProps) {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const trimmedAddress = address.trim();
  const mapQuery = trimmedAddress || storeName.trim();

  const embedUrl =
    apiKey && mapQuery
      ? `https://www.google.com/maps/embed/v1/place?${new URLSearchParams({
          key: apiKey,
          q: mapQuery,
          language: 'id',
          region: 'ID',
          solution_id: 'gmp_mcp_codeassist_v1_aistudio',
        }).toString()}`
      : '';

  const searchUrl = buildGoogleMapsSearchUrl(trimmedAddress, storeName);
  const directionsUrl = buildGoogleMapsDirectionsUrl(trimmedAddress, storeName);

  return (
    <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white">
      <div className={`relative w-full min-h-[220px] min-w-[200px] bg-[#EEF0F3] ${heightClass}`}>
        {embedUrl ? (
          <iframe
            key={embedUrl}
            title={`Peta lokasi ${storeName}`}
            src={embedUrl}
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center">
            <MapPin className="h-7 w-7 text-[#667085]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#101828]">
              {!trimmedAddress ? 'Alamat toko belum diisi' : 'Pratinjau peta belum tersedia'}
            </p>
            <p className="max-w-sm text-xs leading-relaxed text-[#667085]">
              {!trimmedAddress
                ? 'Tuliskan alamat lengkap toko di menu Pengaturan agar peta lokasi dapat ditampilkan.'
                : 'Konfigurasi kunci Google Maps belum aktif di lingkungan ini. Anda tetap bisa membuka alamat langsung di Google Maps.'}
            </p>
            {trimmedAddress && (
              <a
                href={searchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 text-xs font-semibold text-white hover:bg-[#0D655E]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Buka di Google Maps</span>
              </a>
            )}
          </div>
        )}
      </div>

      {showFooter && (
        <div className="flex flex-col gap-3 border-t border-[#EEF0F3] bg-[#FAFBFB] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#101828]">{storeName}</p>
            <p className="mt-0.5 text-xs text-[#667085] break-words">
              {trimmedAddress || 'Belum ada alamat yang disimpan'}
            </p>
          </div>
          {mapQuery && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={searchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-semibold text-[#344054] transition-colors hover:bg-[#F6F7F9] whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Buka Maps</span>
              </a>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0D655E] whitespace-nowrap"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rute ke Toko</span>
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
