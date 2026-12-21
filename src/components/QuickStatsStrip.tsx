import { useMemo } from 'react';
import { BarChart3, Boxes, CalendarDays, TrendingUp } from 'lucide-react';
import { Product, Transaction } from '../types/pos';
import { formatRupiah, getDateKey, getTodayKey } from '../lib/format';

interface QuickStatsStripProps {
  products: Product[];
  transactions: Transaction[];
  onOpenStok: () => void;
  onOpenLaporan: () => void;
}

function getMonthKey(iso: string): string {
  try {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

export function QuickStatsStrip({
  products,
  transactions,
  onOpenStok,
  onOpenLaporan,
}: QuickStatsStripProps) {
  const stats = useMemo(() => {
    const todayKey = getTodayKey();
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    const weekStartKey = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;

    let dailyRev = 0;
    let dailyCount = 0;
    let weeklyRev = 0;
    let weeklyCount = 0;
    let monthlyRev = 0;
    let monthlyCount = 0;

    transactions.forEach((t) => {
      if (t.status !== 'Selesai') return;
      const dKey = getDateKey(t.createdAt);
      const mKey = getMonthKey(t.createdAt);

      if (dKey === todayKey) {
        dailyRev += t.total;
        dailyCount += 1;
      }
      if (dKey >= weekStartKey && dKey <= todayKey) {
        weeklyRev += t.total;
        weeklyCount += 1;
      }
      if (mKey === monthKey) {
        monthlyRev += t.total;
        monthlyCount += 1;
      }
    });

    const totalUnits = products.reduce((sum, p) => sum + Math.max(0, p.stock), 0);
    const lowCount = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
    const outCount = products.filter((p) => p.stock <= 0).length;

    return {
      totalUnits,
      lowCount,
      outCount,
      skuCount: products.length,
      dailyRev,
      dailyCount,
      weeklyRev,
      weeklyCount,
      monthlyRev,
      monthlyCount,
    };
  }, [products, transactions]);

  return (
    <section
      className="mb-5 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4"
      aria-label="Statistik stok dan penjualan"
    >
      <button
        type="button"
        onClick={onOpenStok}
        className="flex flex-col items-start rounded-xl border border-[#E4E7EC] bg-white px-3.5 py-3 text-left transition-colors hover:border-[#0F766E]/40 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#667085]">
          <Boxes className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
          <span>Stok Produk</span>
        </span>
        <span className="mt-1 font-mono text-lg font-bold text-[#101828] tabular-nums">
          {stats.totalUnits} <span className="text-xs font-medium text-[#667085]">unit</span>
        </span>
        <span
          className={`mt-0.5 text-[11px] tabular-nums ${
            stats.outCount > 0 || stats.lowCount > 0 ? 'text-[#B45309]' : 'text-[#667085]'
          }`}
        >
          {stats.skuCount} SKU · {stats.lowCount} menipis · {stats.outCount} habis
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenLaporan}
        className="flex flex-col items-start rounded-xl border border-[#E4E7EC] bg-white px-3.5 py-3 text-left transition-colors hover:border-[#0F766E]/40 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#667085]">
          <TrendingUp className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
          <span>Harian</span>
        </span>
        <span className="mt-1 font-mono text-lg font-bold text-[#0F766E] tabular-nums truncate max-w-full">
          {formatRupiah(stats.dailyRev)}
        </span>
        <span className="mt-0.5 text-[11px] text-[#667085] tabular-nums">
          {stats.dailyCount} transaksi hari ini
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenLaporan}
        className="flex flex-col items-start rounded-xl border border-[#E4E7EC] bg-white px-3.5 py-3 text-left transition-colors hover:border-[#0F766E]/40 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#667085]">
          <CalendarDays className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
          <span>Mingguan (7 hr)</span>
        </span>
        <span className="mt-1 font-mono text-lg font-bold text-[#101828] tabular-nums truncate max-w-full">
          {formatRupiah(stats.weeklyRev)}
        </span>
        <span className="mt-0.5 text-[11px] text-[#667085] tabular-nums">
          {stats.weeklyCount} transaksi minggu ini
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenLaporan}
        className="flex flex-col items-start rounded-xl border border-[#E4E7EC] bg-white px-3.5 py-3 text-left transition-colors hover:border-[#0F766E]/40 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#667085]">
          <BarChart3 className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
          <span>Bulanan</span>
        </span>
        <span className="mt-1 font-mono text-lg font-bold text-[#101828] tabular-nums truncate max-w-full">
          {formatRupiah(stats.monthlyRev)}
        </span>
        <span className="mt-0.5 text-[11px] text-[#667085] tabular-nums">
          {stats.monthlyCount} transaksi bulan ini
        </span>
      </button>
    </section>
  );
}
