import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  FileDown,
  PlusCircle,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';

interface OnboardingTourWidgetProps {
  onComplete?: () => void;
  onClose?: () => void;
}

const TOUR_STEPS = [
  {
    id: 'add-data',
    label: '+ Tambah Data',
    icon: PlusCircle,
    title: 'Tambah Produk & Transaksi Baru',
    description:
      'Gunakan tombol ini untuk menambahkan menu es krim baru, mencatat restok masuk, atau memasukkan jadwal pesanan acara ke kalender dengan cepat.',
    arrowLeft: '16.66%',
  },
  {
    id: 'filter-date',
    label: 'Filter Tanggal',
    icon: CalendarRange,
    title: 'Pilih Rentang Harian, Mingguan, atau Bulanan',
    description:
      'Saring laporan omzet dan grafik penjualan berdasarkan tanggal, 7 hari terakhir, atau bulan tertentu untuk memantau jam dan hari paling ramai.',
    arrowLeft: '50%',
  },
  {
    id: 'export-pdf',
    label: 'Ekspor PDF',
    icon: FileDown,
    title: 'Cetak Struk & Unduh Laporan',
    description:
      'Simpan ringkasan penjualan sebagai arsip PDF/cetak thermal 58mm & 80mm atau unduh spreadsheet CSV untuk pembukuan bulanan Anda.',
    arrowLeft: '83.33%',
  },
] as const;

export function OnboardingTourWidget({ onComplete, onClose }: OnboardingTourWidgetProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [completed, setCompleted] = useState(false);

  const current = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  function handleNext() {
    if (isLast) {
      setCompleted(true);
      onComplete?.();
    } else {
      setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
    }
  }

  function handlePrev() {
    setCompleted(false);
    setStepIndex((i) => Math.max(0, i - 1));
  }

  function handleRestart() {
    setCompleted(false);
    setStepIndex(0);
  }

  return (
    <section
      className="overflow-hidden rounded-2xl border border-[#1E293B] bg-[#0B1220] p-4 text-white shadow-2xl sm:p-5"
      aria-label="Tur Panduan Fitur Pemula Interaktif"
    >
      <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-4 w-4 text-[#34D399] shrink-0" aria-hidden="true" />
          <h2 className="font-display text-sm font-bold tracking-tight text-white truncate sm:text-base">
            Tur Panduan Fitur Pemula
          </h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-[11px] font-medium text-[#6EE7B7] tabular-nums">
            {completed ? 'Selesai' : `Langkah ${stepIndex + 1} dari ${TOUR_STEPS.length}`}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup tur panduan"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 3 Simulated Toolbar Buttons */}
      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3" role="tablist" aria-label="Menu simulasi panduan">
        {TOUR_STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isActive = !completed && idx === stepIndex;
          return (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setCompleted(false);
                setStepIndex(idx);
              }}
              className={`inline-flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition-all duration-200 sm:flex-row sm:gap-1.5 sm:px-3 sm:text-xs cursor-pointer ${
                isActive
                  ? 'tour-btn-active bg-[#0F2924] text-[#ECFDF5]'
                  : 'border-white/15 bg-white/5 text-[#CBD5E1] hover:border-white/30 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#34D399]' : 'text-[#94A3B8]'}`}
                aria-hidden="true"
              />
              <span className="leading-tight text-center">{step.label}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Guide Popover Below */}
      {completed ? (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#10B981]/40 bg-[#0F2924] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-white">Panduan Selesai!</p>
              <p className="mt-0.5 text-xs text-[#A7F3D0]">
                Anda sudah mengenal 3 tombol utama. Selamat berjualan di Es Krim Cak TU!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#34D399]/40 bg-white/10 px-3 text-xs font-semibold text-[#ECFDF5] transition-colors hover:bg-white/15 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ulangi</span>
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[38px] items-center justify-center rounded-lg bg-[#10B981] px-4 text-xs font-semibold text-[#052E2B] transition-colors hover:bg-[#34D399] whitespace-nowrap cursor-pointer"
              >
                Tutup
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="relative mt-4">
          {/* Dynamic Pointer Arrow following active button */}
          <span
            aria-hidden="true"
            className="absolute -top-[6px] h-3 w-3 -translate-x-1/2 rotate-45 border-l border-t border-[#10B981]/50 bg-[#111C2E] transition-all duration-300"
            style={{ left: current.arrowLeft }}
          />
          <div className="rounded-xl border border-[#10B981]/50 bg-[#111C2E] px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] font-semibold text-[#34D399] tabular-nums">
                Langkah {stepIndex + 1} dari {TOUR_STEPS.length}
              </span>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {TOUR_STEPS.map((step, idx) => (
                  <span
                    key={step.id}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      idx === stepIndex ? 'w-5 bg-[#34D399]' : 'w-1.5 bg-white/25'
                    }`}
                  />
                ))}
              </div>
            </div>

            <h3 className="mt-1.5 font-display text-sm font-bold text-white sm:text-[15px]">
              {current.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
              {current.description}
            </p>

            <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={handlePrev}
                disabled={isFirst}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-[#E2E8F0] transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kembali</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#10B981] px-4 text-xs font-semibold text-[#052E2B] transition-colors hover:bg-[#34D399] cursor-pointer"
              >
                <span>{isLast ? 'Selesai' : 'Lanjut'}</span>
                {!isLast && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

interface OnboardingTourModalProps {
  open: boolean;
  onClose: () => void;
  onComplete?: () => void;
}

export function OnboardingTourModal({ open, onClose, onComplete }: OnboardingTourModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Tur Panduan Fitur Pemula"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg">
        <OnboardingTourWidget onComplete={onComplete} onClose={onClose} />
      </div>
    </div>
  );
}
