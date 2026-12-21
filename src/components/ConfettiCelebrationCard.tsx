import { useCallback, useEffect, useState } from 'react';
import { Check, PartyPopper } from 'lucide-react';
import { formatRupiah } from '../lib/format';

interface ConfettiCelebrationCardProps {
  title?: string;
  subtitle?: string;
  totalAmount?: number;
  autoBurst?: boolean;
}

interface ConfettiPiece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  size: number;
  color: string;
  rotation: number;
  drift: number;
  shape: 'rect' | 'circle';
}

const CONFETTI_COLORS = [
  '#0F766E',
  '#14B8A6',
  '#F59E0B',
  '#F43F5E',
  '#3B82F6',
  '#10B981',
  '#A855F7',
  '#FACC15',
];

function createBurst(seed: number, count = 34): ConfettiPiece[] {
  return Array.from({ length: count }, (_, i) => {
    const pseudo = ((seed * 9301 + (i + 1) * 49297) % 233280) / 233280;
    const pseudo2 = ((seed * 4321 + (i + 3) * 19313) % 233280) / 233280;
    const pseudo3 = ((seed * 7177 + (i + 7) * 31991) % 233280) / 233280;
    return {
      id: seed * 100 + i,
      left: 6 + pseudo * 88,
      delay: pseudo2 * 0.35,
      duration: 1.55 + pseudo3 * 1.15,
      size: 6 + Math.round(pseudo2 * 5),
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      rotation: Math.round(pseudo * 360),
      drift: Math.round((pseudo3 - 0.5) * 90),
      shape: i % 3 === 0 ? 'circle' : 'rect',
    };
  });
}

export function ConfettiCelebrationCard({
  title = 'Transaksi Berhasil!',
  subtitle = 'Pembayaran tercatat dan stok telah dipotong otomatis.',
  totalAmount,
  autoBurst = true,
}: ConfettiCelebrationCardProps) {
  const [burstCount, setBurstCount] = useState(autoBurst ? 1 : 0);
  const [pieces, setPieces] = useState<ConfettiPiece[]>(() =>
    autoBurst ? createBurst(1, 32) : [],
  );

  const triggerConfetti = useCallback(() => {
    setBurstCount((prev) => {
      const next = prev + 1;
      setPieces(createBurst(next, 36));
      return next;
    });
  }, []);

  useEffect(() => {
    if (burstCount === 0) return;
    const timer = window.setTimeout(() => {
      setPieces([]);
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [burstCount]);

  return (
    <div className="no-print relative overflow-hidden rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] px-5 py-5 text-center">
      {/* Colorful Confetti Background Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {pieces.map((p) => (
          <span
            key={p.id}
            className="confetti-piece absolute -top-3"
            style={
              {
                left: `${p.left}%`,
                width: `${p.size}px`,
                height: p.shape === 'circle' ? `${p.size}px` : `${Math.round(p.size * 0.55)}px`,
                backgroundColor: p.color,
                borderRadius: p.shape === 'circle' ? '9999px' : '2px',
                transform: `rotate(${p.rotation}deg)`,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`,
                '--confetti-drift': `${p.drift}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0F766E] text-white shadow-md shadow-[#0F766E]/25">
          <Check className="h-8 w-8" strokeWidth={2.8} aria-hidden="true" />
        </div>

        <h3 className="mt-3 font-display text-xl font-bold text-[#0F172A]">{title}</h3>
        {typeof totalAmount === 'number' && (
          <p className="mt-0.5 font-mono text-lg font-bold text-[#0F766E] tabular-nums">
            {formatRupiah(totalAmount)}
          </p>
        )}
        <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#475467]">{subtitle}</p>

        <button
          type="button"
          onClick={triggerConfetti}
          className="mt-3.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#0F766E]/30 bg-white px-3.5 text-xs font-semibold text-[#0F766E] transition-colors hover:bg-[#EBF7F5] active:scale-[0.98] cursor-pointer"
        >
          <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Rayakan Konfeti</span>
        </button>
      </div>
    </div>
  );
}
