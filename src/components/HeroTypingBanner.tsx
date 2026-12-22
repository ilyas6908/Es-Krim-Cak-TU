import { useEffect, useState } from 'react';
import { CalendarDays, Download, BarChart3, MapPin } from 'lucide-react';

interface HeroTypingBannerProps {
  storeName: string;
  storeAddress: string;
  showInstallButton: boolean;
  onInstallClick: () => void;
  onOpenAgenda: () => void;
  onOpenLaporan: () => void;
  onOpenMap: () => void;
}

const TYPING_PHRASES = [
  'Kasir Cepat & Hitung Kembalian Otomatis',
  'Potong Stok Real-Time & Sync Google Sheets',
  'Laporan Harian, Bulanan & Produk Terlaris',
  'Kalender Agenda Pesanan Terhubung WhatsApp',
];

export function HeroTypingBanner({
  storeName,
  storeAddress,
  showInstallButton,
  onInstallClick,
  onOpenAgenda,
  onOpenLaporan,
  onOpenMap,
}: HeroTypingBannerProps) {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setCharCount(TYPING_PHRASES[phraseIndex].length);
      return;
    }

    const current = TYPING_PHRASES[phraseIndex];
    let delay = isDeleting ? 28 : 52;

    if (!isDeleting && charCount === current.length) {
      delay = 1900;
    } else if (isDeleting && charCount === 0) {
      delay = 280;
    }

    const timer = window.setTimeout(() => {
      if (!isDeleting && charCount < current.length) {
        setCharCount((c) => c + 1);
      } else if (!isDeleting && charCount === current.length) {
        setIsDeleting(true);
      } else if (isDeleting && charCount > 0) {
        setCharCount((c) => c - 1);
      } else {
        setIsDeleting(false);
        setPhraseIndex((idx) => (idx + 1) % TYPING_PHRASES.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phraseIndex, charCount, isDeleting]);

  const activeText = TYPING_PHRASES[phraseIndex].slice(0, charCount);

  return (
    <section
      className="relative mb-5 overflow-hidden rounded-2xl border border-[#1E293B] bg-[#0B1220] px-5 py-5 text-white sm:px-7 sm:py-6"
      aria-label="Sorotan fitur Es Krim Cak TU"
    >
      {/* Subtle top-right light glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full opacity-55"
        style={{
          background:
            'radial-gradient(circle, rgba(20, 184, 166, 0.45) 0%, rgba(15, 118, 110, 0.16) 45%, rgba(11, 18, 32, 0) 75%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-20 top-0 h-32 w-48 opacity-25"
        style={{
          background:
            'radial-gradient(ellipse at top, rgba(253, 230, 138, 0.35), transparent 70%)',
        }}
      />

      <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="font-medium tracking-wide text-[#5EEAD4]">
              {storeName} · Operasional Kasir &amp; Agenda
            </span>
            <button
              type="button"
              onClick={onOpenMap}
              className="inline-flex min-w-0 max-w-full items-center gap-1 text-[#CBD5E1] transition-colors hover:text-[#5EEAD4] cursor-pointer"
              title="Lihat peta lokasi toko"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
              <span className="truncate underline decoration-white/30 underline-offset-2 hover:decoration-[#5EEAD4]">
                {storeAddress.trim() || 'Atur lokasi toko'}
              </span>
            </button>
          </div>
          <h1 className="mt-2 min-h-[2.6em] font-display text-2xl font-extrabold leading-[1.18] tracking-tight sm:min-h-[1.35em] sm:text-3xl lg:text-[34px]">
            <span className="gradient-text-animated">{activeText}</span>
            <span
              aria-hidden="true"
              className="typing-cursor ml-1 inline-block h-[0.9em] w-[3px] translate-y-[2px] rounded-full bg-[#5EEAD4]"
            />
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
            Kelola transaksi harian, potong stok otomatis, cetak struk perayaan, dan jadwalkan
            pesanan acara langsung terhubung ke WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAgenda}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F1F5F9] whitespace-nowrap cursor-pointer"
          >
            <CalendarDays className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            <span>Agenda Kalender</span>
          </button>
          <button
            type="button"
            onClick={onOpenLaporan}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 whitespace-nowrap cursor-pointer"
          >
            <BarChart3 className="h-4 w-4 text-[#5EEAD4]" aria-hidden="true" />
            <span>Laporan</span>
          </button>
          {showInstallButton && (
            <button
              type="button"
              onClick={onInstallClick}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#2DD4BF]/40 bg-[#0F766E]/40 px-3.5 text-xs font-semibold text-[#CCFBF1] transition-colors hover:bg-[#0F766E]/60 whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pasang App</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
