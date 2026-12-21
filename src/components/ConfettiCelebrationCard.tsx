import { useCallback, useEffect, useState } from 'react';
import { Check, PartyPopper } from 'lucide-react';
import { formatRupiah } from '../lib/format';

interface ConfettiCelebrationCardProps {
  title?: string;
  subtitle?: string;
  totalAmount?: number;
  transactionId?: string;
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
  shape: 'rect' | 'circle' | 'ribbon';
}

const CONFETTI_COLORS = [
  '#0F766E',
  '#14B8A6',
  '#F59E0B',
  '#F43F5E',
  '#3B82F6',
  '#10B981',
  '#EC4899',
  '#FACC15',
];

// Decorative background confetti pieces that remain gently visible behind the checkmark
const STATIC_CONFETTI: {
  top: string;
  left: string;
  w: number;
  h: number;
  color: string;
  rotate: number;
  radius: string;
  opacity: number;
}[] = [
  { top: '14%', left: '7%', w: 12, h: 6, color: '#F59E0B', rotate: -24, radius: '2px', opacity: 0.72 },
  { top: '36%', left: '4%', w: 8, h: 8, color: '#F43F5E', rotate: 0, radius: '9999px', opacity: 0.68 },
  { top: '68%', left: '9%', w: 14, h: 6, color: '#3B82F6', rotate: 32, radius: '2px', opacity: 0.65 },
  { top: '82%', left: '20%', w: 7, h: 7, color: '#10B981', rotate: 18, radius: '2px', opacity: 0.7 },
  { top: '18%', left: '22%', w: 10, h: 5, color: '#EC4899', rotate: 42, radius: '2px', opacity: 0.65 },
  { top: '12%', left: '76%', w: 11, h: 5, color: '#14B8A6', rotate: -35, radius: '2px', opacity: 0.72 },
  { top: '26%', left: '89%', w: 9, h: 9, color: '#FACC15', rotate: 0, radius: '9999px', opacity: 0.75 },
  { top: '54%', left: '93%', w: 14, h: 6, color: '#F43F5E', rotate: 28, radius: '2px', opacity: 0.68 },
  { top: '76%', left: '83%', w: 12, h: 6, color: '#3B82F6', rotate: -22, radius: '2px', opacity: 0.7 },
  { top: '84%', left: '66%', w: 8, h: 8, color: '#F59E0B', rotate: 0, radius: '9999px', opacity: 0.65 },
  { top: '28%', left: '14%', w: 6, h: 12, color: '#3B82F6', rotate: 14, radius: '2px', opacity: 0.5 },
  { top: '62%', left: '78%', w: 6, h: 12, color: '#EC4899', rotate: -18, radius: '2px', opacity: 0.55 },
  { top: '46%', left: '85%', w: 9, h: 4, color: '#10B981', rotate: 50, radius: '2px', opacity: 0.6 },
  { top: '48%', left: '11%', w: 9, h: 4, color: '#FACC15', rotate: -48, radius: '2px', opacity: 0.68 },
];

function createBurst(seed: number, count = 48): ConfettiPiece[] {
  return Array.from({ length: count }, (_, i) => {
    const pseudo = ((seed * 9301 + (i + 1) * 49297) % 233280) / 233280;
    const pseudo2 = ((seed * 4321 + (i + 3) * 19313) % 233280) / 233280;
    const pseudo3 = ((seed * 7177 + (i + 7) * 31991) % 233280) / 233280;
    return {
      id: seed * 100 + i,
      left: 4 + pseudo * 92,
      delay: pseudo2 * 0.4,
      duration: 1.5 + pseudo3 * 1.2,
      size: 6 + Math.round(pseudo2 * 6),
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      rotation: Math.round(pseudo * 360),
      drift: Math.round((pseudo3 - 0.5) * 110),
      shape: i % 3 === 0 ? 'circle' : i % 3 === 1 ? 'ribbon' : 'rect',
    };
  });
}

export function ConfettiCelebrationCard({
  title = 'Transaksi Berhasil!',
  subtitle = 'Pembayaran tercatat dan stok telah dipotong otomatis.',
  totalAmount,
  transactionId,
  autoBurst = true,
}: ConfettiCelebrationCardProps) {
  const [burstCount, setBurstCount] = useState(autoBurst ? 1 : 0);
  const [pieces, setPieces] = useState<ConfettiPiece[]>(() =>
    autoBurst ? createBurst(1, 44) : [],
  );
  const [popped, setPopped] = useState(false);

  const triggerConfetti = useCallback(() => {
    setPopped(true);
    setBurstCount((prev) => {
      const next = prev + 1;
      setPieces(createBurst(next, 48));
      return next;
    });
    window.setTimeout(() => setPopped(false), 320);
  }, []);

  useEffect(() => {
    if (burstCount === 0) return;
    const timer = window.setTimeout(() => {
      setPieces([]);
    }, 2900);
    return () => window.clearTimeout(timer);
  }, [burstCount]);

  return (
    <div className="no-print relative overflow-hidden rounded-2xl border border-[#99F6E4] bg-gradient-to-br from-[#F0FDFA] via-white to-[#FEFCE8] px-6 py-7 text-center shadow-xs">
      {/* Persistent Colorful Scattered Confetti Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {STATIC_CONFETTI.map((s, idx) => (
          <span
            key={`static-${idx}`}
            className="absolute"
            style={{
              top: s.top,
              left: s.left,
              width: `${s.w}px`,
              height: `${s.h}px`,
              backgroundColor: s.color,
              borderRadius: s.radius,
              opacity: s.opacity,
              transform: `rotate(${s.rotate}deg)`,
            }}
          />
        ))}

        {/* Active Falling Confetti Burst */}
        {pieces.map((p) => (
          <span
            key={p.id}
            className="confetti-piece absolute -top-4"
            style={
              {
                left: `${p.left}%`,
                width: p.shape === 'ribbon' ? `${Math.max(4, Math.round(p.size * 0.45))}px` : `${p.size}px`,
                height:
                  p.shape === 'circle'
                    ? `${p.size}px`
                    : p.shape === 'ribbon'
                    ? `${Math.round(p.size * 1.45)}px`
                    : `${Math.round(p.size * 0.6)}px`,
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

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col items-center">
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-full bg-[#0F766E] text-white shadow-lg shadow-[#0F766E]/30 ring-4 ring-[#CCFBF1] transition-transform duration-200 ${
            popped ? 'scale-110' : 'scale-100'
          }`}
        >
          <Check className="h-9 w-9" strokeWidth={3} aria-hidden="true" />
        </div>

        <h3 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          {title}
        </h3>

        {typeof totalAmount === 'number' && (
          <p className="mt-1 font-mono text-xl font-bold text-[#0F766E] tabular-nums">
            {formatRupiah(totalAmount)}
          </p>
        )}

        {transactionId && (
          <p className="mt-0.5 font-mono text-xs text-[#64748B]">{transactionId}</p>
        )}

        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#475467]">{subtitle}</p>

        <button
          type="button"
          onClick={triggerConfetti}
          className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white shadow-sm shadow-[#0F766E]/25 transition-all hover:bg-[#0D655E] active:scale-[0.97] cursor-pointer"
        >
          <PartyPopper className="h-4 w-4" aria-hidden="true" />
          <span>Rayakan Konfeti</span>
        </button>
      </div>
    </div>
  );
}
