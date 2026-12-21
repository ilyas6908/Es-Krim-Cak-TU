import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Product, Transaction } from '../types/pos';
import { downloadTextFile, formatRupiah, getAppCreditFooter, getDateKey, getTodayKey } from '../lib/format';

interface LaporanViewProps {
  transactions: Transaction[];
  products: Product[];
  dailyTarget: number;
  storeName?: string;
  onGoToKasir: () => void;
  onNotify?: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getMonthKey(iso: string): string {
  try {
    const d = new Date(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  } catch {
    return '';
  }
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
}

function formatDateLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function LaporanView({
  transactions,
  products,
  dailyTarget,
  storeName,
  onGoToKasir,
  onNotify,
}: LaporanViewProps) {
  const todayKey = getTodayKey();
  const [periodMode, setPeriodMode] = useState<'harian' | 'mingguan' | 'bulanan'>('harian');
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey);

  const weekDates = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const end = y && m && d ? new Date(y, m - 1, d) : new Date();
    const list: { key: string; shortLabel: string; longLabel: string }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      list.push({
        key,
        shortLabel: dt.toLocaleDateString('id-ID', { weekday: 'short' }),
        longLabel: dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
      });
    }
    return list;
  }, [selectedDate]);

  const weekStartKey = weekDates[0]?.key || todayKey;
  const weekEndKey = weekDates[weekDates.length - 1]?.key || todayKey;

  const stockStats = useMemo(() => {
    const totalSku = products.length;
    const totalUnits = products.reduce((sum, p) => sum + Math.max(0, p.stock), 0);
    const assetValue = products.reduce((sum, p) => sum + Math.max(0, p.stock) * p.price, 0);
    const outCount = products.filter((p) => p.stock <= 0).length;
    const lowCount = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
    const safeCount = Math.max(0, totalSku - outCount - lowCount);
    const safePct = totalSku > 0 ? Math.round((safeCount / totalSku) * 100) : 0;
    const lowPct = totalSku > 0 ? Math.round((lowCount / totalSku) * 100) : 0;
    const outPct = totalSku > 0 ? Math.max(0, 100 - safePct - lowPct) : 0;
    return { totalSku, totalUnits, assetValue, safeCount, lowCount, outCount, safePct, lowPct, outPct };
  }, [products]);

  // Ringkasan HARI INI (selalu tampil sesuai permintaan pengguna)
  const todayStats = useMemo(() => {
    const valid = transactions.filter(
      (t) => t.status === 'Selesai' && getDateKey(t.createdAt) === todayKey,
    );
    const revenue = valid.reduce((sum, t) => sum + t.total, 0);
    const count = valid.length;
    const itemQty = valid.reduce((sum, t) => sum + t.items.reduce((s, i) => s + i.qty, 0), 0);

    const productMap = new Map<string, { name: string; category: string; qty: number; revenue: number }>();
    valid.forEach((trx) => {
      trx.items.forEach((item) => {
        const prev = productMap.get(item.productId) || {
          name: item.name,
          category: item.category,
          qty: 0,
          revenue: 0,
        };
        prev.qty += item.qty;
        prev.revenue += item.subtotal;
        productMap.set(item.productId, prev);
      });
    });

    const ranked = Array.from(productMap.values()).sort((a, b) => b.qty - a.qty || b.revenue - a.revenue);
    const bestSeller = ranked[0] || null;
    const targetPct = dailyTarget > 0 ? Math.min(100, Math.round((revenue / dailyTarget) * 100)) : 0;

    return { revenue, count, itemQty, bestSeller, targetPct };
  }, [transactions, todayKey, dailyTarget]);

  // Transaksi terfilter berdasarkan mode Harian / Mingguan / Bulanan
  const periodTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (t.status !== 'Selesai') return false;
      const dKey = getDateKey(t.createdAt);
      if (periodMode === 'harian') return dKey === selectedDate;
      if (periodMode === 'mingguan') return dKey >= weekStartKey && dKey <= weekEndKey;
      return getMonthKey(t.createdAt) === selectedMonth;
    });
  }, [transactions, periodMode, selectedDate, selectedMonth, weekStartKey, weekEndKey]);

  const cancelledCount = useMemo(() => {
    return transactions.filter((t) => {
      if (t.status !== 'Batal') return false;
      const dKey = getDateKey(t.createdAt);
      if (periodMode === 'harian') return dKey === selectedDate;
      if (periodMode === 'mingguan') return dKey >= weekStartKey && dKey <= weekEndKey;
      return getMonthKey(t.createdAt) === selectedMonth;
    }).length;
  }, [transactions, periodMode, selectedDate, selectedMonth, weekStartKey, weekEndKey]);

  const reportData = useMemo(() => {
    const revenue = periodTransactions.reduce((sum, t) => sum + t.total, 0);
    const discountTotal = periodTransactions.reduce((sum, t) => sum + t.discount, 0);
    const trxCount = periodTransactions.length;
    const totalQty = periodTransactions.reduce(
      (sum, t) => sum + t.items.reduce((s, i) => s + i.qty, 0),
      0,
    );
    const avgBasket = trxCount > 0 ? Math.round(revenue / trxCount) : 0;

    // Hitung HPP (Modal) & Laba Bersih berdasarkan snapshot item atau HPP produk saat ini
    const productCostMap = new Map<string, number>();
    products.forEach((p) => {
      if (p.costPrice !== undefined && p.costPrice > 0) {
        productCostMap.set(p.id, p.costPrice);
      }
    });
    let totalCost = 0;
    let costedItemsCount = 0;
    periodTransactions.forEach((trx) => {
      trx.items.forEach((item) => {
        const unitCost =
          item.costPrice !== undefined && item.costPrice > 0
            ? item.costPrice
            : productCostMap.get(item.productId) || 0;
        if (unitCost > 0) {
          totalCost += unitCost * item.qty;
          costedItemsCount += item.qty;
        }
      });
    });
    const netProfit = revenue - totalCost;
    const profitMargin = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0;
    const hasAnyCostData = costedItemsCount > 0;

    // Ranking produk
    const prodMap = new Map<string, { id: string; name: string; category: string; qty: number; revenue: number }>();
    const catMap = new Map<string, { category: string; qty: number; revenue: number }>();
    const methodMap = new Map<string, { method: string; count: number; total: number }>([
      ['Tunai', { method: 'Tunai', count: 0, total: 0 }],
      ['QRIS', { method: 'QRIS', count: 0, total: 0 }],
      ['Transfer', { method: 'Transfer', count: 0, total: 0 }],
    ]);

    periodTransactions.forEach((trx) => {
      const m = methodMap.get(trx.paymentMethod) || {
        method: trx.paymentMethod,
        count: 0,
        total: 0,
      };
      m.count += 1;
      m.total += trx.total;
      methodMap.set(trx.paymentMethod, m);

      trx.items.forEach((item) => {
        const p = prodMap.get(item.productId) || {
          id: item.productId,
          name: item.name,
          category: item.category,
          qty: 0,
          revenue: 0,
        };
        p.qty += item.qty;
        p.revenue += item.subtotal;
        prodMap.set(item.productId, p);

        const c = catMap.get(item.category) || {
          category: item.category,
          qty: 0,
          revenue: 0,
        };
        c.qty += item.qty;
        c.revenue += item.subtotal;
        catMap.set(item.category, c);
      });
    });

    const topProducts = Array.from(prodMap.values()).sort(
      (a, b) => b.qty - a.qty || b.revenue - a.revenue,
    );
    const byCategory = Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue);
    const byMethod = Array.from(methodMap.values());

    // Chart buckets
    let chartBars: { label: string; value: number; count: number; tooltip: string }[] = [];
    if (periodMode === 'harian') {
      const hours = Array.from({ length: 14 }, (_, i) => i + 8); // 08:00 - 21:00
      const bucketMap = new Map<number, { value: number; count: number }>();
      hours.forEach((h) => bucketMap.set(h, { value: 0, count: 0 }));

      periodTransactions.forEach((trx) => {
        const h = new Date(trx.createdAt).getHours();
        const safeHour = Math.min(21, Math.max(8, h));
        const curr = bucketMap.get(safeHour) || { value: 0, count: 0 };
        curr.value += trx.total;
        curr.count += 1;
        bucketMap.set(safeHour, curr);
      });

      chartBars = hours.map((h) => {
        const item = bucketMap.get(h) || { value: 0, count: 0 };
        const label = `${String(h).padStart(2, '0')}`;
        return {
          label,
          value: item.value,
          count: item.count,
          tooltip: `Pukul ${label}:00 · ${formatRupiah(item.value)} (${item.count} trx)`,
        };
      });
    } else if (periodMode === 'mingguan') {
      const dayMap = new Map<string, { value: number; count: number }>();
      weekDates.forEach((wd) => dayMap.set(wd.key, { value: 0, count: 0 }));

      periodTransactions.forEach((trx) => {
        const key = getDateKey(trx.createdAt);
        const curr = dayMap.get(key) || { value: 0, count: 0 };
        curr.value += trx.total;
        curr.count += 1;
        dayMap.set(key, curr);
      });

      chartBars = weekDates.map((wd) => {
        const item = dayMap.get(wd.key) || { value: 0, count: 0 };
        return {
          label: wd.shortLabel,
          value: item.value,
          count: item.count,
          tooltip: `${wd.shortLabel} (${wd.longLabel}) · ${formatRupiah(item.value)} (${item.count} trx)`,
        };
      });
    } else {
      const [y, m] = selectedMonth.split('-').map(Number);
      const daysInMonth = y && m ? new Date(y, m, 0).getDate() : 30;
      const dayMap = new Map<number, { value: number; count: number }>();
      for (let d = 1; d <= daysInMonth; d++) {
        dayMap.set(d, { value: 0, count: 0 });
      }
      periodTransactions.forEach((trx) => {
        const d = new Date(trx.createdAt).getDate();
        const curr = dayMap.get(d) || { value: 0, count: 0 };
        curr.value += trx.total;
        curr.count += 1;
        dayMap.set(d, curr);
      });
      chartBars = Array.from({ length: daysInMonth }, (_, idx) => {
        const d = idx + 1;
        const item = dayMap.get(d) || { value: 0, count: 0 };
        return {
          label: String(d),
          value: item.value,
          count: item.count,
          tooltip: `Tgl ${d} · ${formatRupiah(item.value)} (${item.count} trx)`,
        };
      });
    }

    const maxBarValue = Math.max(1, ...chartBars.map((b) => b.value));
    const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;

    return {
      revenue,
      discountTotal,
      trxCount,
      totalQty,
      avgBasket,
      totalCost,
      netProfit,
      profitMargin,
      hasAnyCostData,
      topProducts,
      byCategory,
      byMethod,
      chartBars,
      maxBarValue,
      lowStockCount,
    };
  }, [periodTransactions, periodMode, selectedMonth, weekDates, products]);

  const periodModeLabel =
    periodMode === 'harian' ? 'Harian' : periodMode === 'mingguan' ? 'Mingguan' : 'Bulanan';

  function handleExportReportCsv() {
    const label =
      periodMode === 'harian'
        ? selectedDate
        : periodMode === 'mingguan'
        ? `${weekStartKey}_sd_${weekEndKey}`
        : selectedMonth;
    const headers = ['Produk', 'Kategori', 'Qty_Terjual', 'Pendapatan_Rp'];
    const rows = reportData.topProducts.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      p.category,
      p.qty,
      p.revenue,
    ]);
    const summaryRows = [
      [],
      ['Ringkasan', `Laporan ${periodModeLabel}`, label],
      ['Total Pendapatan', reportData.revenue],
      ['Total HPP (Modal)', reportData.totalCost],
      ['Laba Bersih Estimasi', reportData.netProfit],
      ['Total Transaksi Selesai', reportData.trxCount],
      ['Total Item Terjual', reportData.totalQty],
      ['Total Diskon', reportData.discountTotal],
      ['Transaksi Batal', cancelledCount],
      [],
      [`"${getAppCreditFooter(storeName).replace(/"/g, '""')}"`],
    ];
    const csv = [
      headers.join(','),
      ...rows.map((r) => r.join(',')),
      ...summaryRows.map((r) => r.join(',')),
    ].join('\n');

    downloadTextFile(
      `laporan-${periodMode}-caktu-${label}.csv`,
      csv,
      'text/csv;charset=utf-8',
    );
    onNotify?.(
      `Laporan ${periodModeLabel.toLowerCase()} berhasil diekspor ke CSV.`,
      'success',
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:py-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#101828]">
            Laporan Penjualan
          </h1>
          <p className="mt-1 text-sm text-[#667085]">
            Ringkasan pendapatan hari ini, produk terlaris, dan rekap harian maupun bulanan.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportReportCsv}
          disabled={reportData.topProducts.length === 0}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] transition-colors hover:bg-[#F6F7F9] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Unduh CSV {periodModeLabel}</span>
        </button>
      </div>

      {/* Ringkasan Hari Ini (Always Visible Focal Strip) */}
      <section className="mt-6 rounded-xl border border-[#E4E7EC] bg-white">
        <div className="flex items-center justify-between border-b border-[#EEF0F3] px-5 py-3">
          <h2 className="text-xs font-semibold text-[#475467]">
            Ringkasan Hari Ini · {formatDateLabel(todayKey)}
          </h2>
          <span className="font-mono text-xs text-[#667085] tabular-nums">
            Target {todayStats.targetPct}%
          </span>
        </div>
        <div className="grid grid-cols-1 divide-y divide-[#EEF0F3] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-[#667085]">Total Pendapatan Hari Ini</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0F766E] tabular-nums">
              {formatRupiah(todayStats.revenue)}
            </p>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF0F3]">
              <div
                className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
                style={{ width: `${todayStats.targetPct}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] text-[#667085] tabular-nums">
              Target harian {formatRupiah(dailyTarget)}
            </p>
          </div>

          <div className="px-5 py-4">
            <p className="text-xs font-medium text-[#667085]">Produk Terlaris Hari Ini</p>
            {todayStats.bestSeller ? (
              <>
                <p className="mt-1 truncate font-display text-lg font-bold text-[#101828]">
                  {todayStats.bestSeller.name}
                </p>
                <p className="mt-1 font-mono text-xs text-[#475467] tabular-nums">
                  {todayStats.bestSeller.qty} terjual · {formatRupiah(todayStats.bestSeller.revenue)}
                </p>
              </>
            ) : (
              <>
                <p className="mt-1 text-sm font-semibold text-[#475467]">Belum ada penjualan</p>
                <p className="mt-1 text-xs text-[#667085]">
                  Transaksi hari ini akan otomatis diranking.
                </p>
              </>
            )}
          </div>

          <div className="px-5 py-4">
            <p className="text-xs font-medium text-[#667085]">Transaksi Hari Ini</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#101828] tabular-nums">
              {todayStats.count}
            </p>
            <p className="mt-1 text-xs text-[#667085] tabular-nums">
              {todayStats.itemQty} item terjual
            </p>
          </div>

          <div className="px-5 py-4">
            <p className="text-xs font-medium text-[#667085]">Stok Perlu Perhatian</p>
            <p
              className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                reportData.lowStockCount > 0 ? 'text-[#B45309]' : 'text-[#101828]'
              }`}
            >
              {reportData.lowStockCount}
            </p>
            <p className="mt-1 text-xs text-[#667085]">
              Produk menipis atau habis
            </p>
          </div>
        </div>
      </section>

      {/* Statistik Stok Saat Ini */}
      <section className="mt-5 rounded-xl border border-[#E4E7EC] bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-[#101828]">
            Statistik Stok Saat Ini
          </h2>
          <span className="font-mono text-xs text-[#667085] tabular-nums">
            Nilai aset stok {formatRupiah(stockStats.assetValue)}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-[#EEF0F3] bg-[#FAFBFB] px-3.5 py-2.5">
            <p className="text-[11px] text-[#667085]">Total SKU</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-[#101828] tabular-nums">
              {stockStats.totalSku}
            </p>
          </div>
          <div className="rounded-lg border border-[#EEF0F3] bg-[#FAFBFB] px-3.5 py-2.5">
            <p className="text-[11px] text-[#667085]">Total Unit Tersedia</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-[#0F766E] tabular-nums">
              {stockStats.totalUnits}
            </p>
          </div>
          <div className="rounded-lg border border-[#EEF0F3] bg-[#FAFBFB] px-3.5 py-2.5">
            <p className="text-[11px] text-[#667085]">Stok Menipis</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-[#B45309] tabular-nums">
              {stockStats.lowCount}
            </p>
          </div>
          <div className="rounded-lg border border-[#EEF0F3] bg-[#FAFBFB] px-3.5 py-2.5">
            <p className="text-[11px] text-[#667085]">Stok Habis</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-[#DC2626] tabular-nums">
              {stockStats.outCount}
            </p>
          </div>
        </div>
        <div className="mt-3.5 flex h-2 w-full overflow-hidden rounded-full bg-[#EEF0F3]">
          <div
            className="h-full bg-[#0F766E]"
            style={{ width: `${stockStats.safePct}%` }}
            title={`Aman: ${stockStats.safeCount} SKU`}
          />
          <div
            className="h-full bg-[#F59E0B]"
            style={{ width: `${stockStats.lowPct}%` }}
            title={`Menipis: ${stockStats.lowCount} SKU`}
          />
          <div
            className="h-full bg-[#DC2626]"
            style={{ width: `${stockStats.outPct}%` }}
            title={`Habis: ${stockStats.outCount} SKU`}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-[#667085] tabular-nums">
          Aman: {stockStats.safeCount} ({stockStats.safePct}%) · Menipis: {stockStats.lowCount} · Habis: {stockStats.outCount}
        </p>
      </section>

      {/* Period Controls */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-lg bg-[#EEF0F3] p-1 self-start overflow-x-auto max-w-full">
          {(
            [
              { id: 'harian', label: 'Harian' },
              { id: 'mingguan', label: 'Mingguan (7 hr)' },
              { id: 'bulanan', label: 'Bulanan' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setPeriodMode(mode.id)}
              className={`min-h-[38px] rounded-md px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                periodMode === mode.id
                  ? 'bg-white text-[#101828] shadow-xs'
                  : 'text-[#475467] hover:text-[#101828]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="report-period-input" className="text-xs font-medium text-[#475467] whitespace-nowrap">
            {periodMode === 'harian'
              ? 'Tanggal:'
              : periodMode === 'mingguan'
              ? 'Akhir 7 hari:'
              : 'Bulan:'}
          </label>
          {periodMode === 'bulanan' ? (
            <input
              id="report-period-input"
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value || getCurrentMonthKey())}
              className="h-10 rounded-lg border border-[#D0D5DD] bg-white px-3 font-mono text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
          ) : (
            <input
              id="report-period-input"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value || todayKey)}
              className="h-10 rounded-lg border border-[#D0D5DD] bg-white px-3 font-mono text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
          )}
        </div>
      </div>

      {/* Period KPI Row */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-[#E4E7EC] bg-white px-4 py-3.5">
          <p className="text-xs text-[#667085]">
            Pendapatan {periodModeLabel}
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-[#101828] tabular-nums sm:text-xl">
            {formatRupiah(reportData.revenue)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E7EC] bg-white px-4 py-3.5">
          <p className="text-xs text-[#667085]">Transaksi Selesai</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#101828] tabular-nums sm:text-xl">
            {reportData.trxCount}
            {cancelledCount > 0 && (
              <span className="ml-2 font-sans text-xs font-medium text-[#DC2626]">
                · {cancelledCount} batal
              </span>
            )}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E7EC] bg-white px-4 py-3.5">
          <p className="text-xs text-[#667085]">Rata-rata / Struk</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#101828] tabular-nums sm:text-xl">
            {formatRupiah(reportData.avgBasket)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E7EC] bg-white px-4 py-3.5">
          <p className="text-xs text-[#667085]">Total Diskon</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#101828] tabular-nums sm:text-xl">
            {formatRupiah(reportData.discountTotal)}
          </p>
        </div>
      </div>

      {/* HPP & Net Profit Card */}
      <div className="mt-3 rounded-xl border border-[#E4E7EC] bg-[#FAFBFB] px-4 py-3.5 sm:px-5">
        {reportData.hasAnyCostData ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5 text-xs">
              <div>
                <span className="text-[#667085]">Total HPP (Modal): </span>
                <span className="font-mono font-semibold text-[#344054] tabular-nums">
                  {formatRupiah(reportData.totalCost)}
                </span>
              </div>
              <div>
                <span className="text-[#667085]">Margin: </span>
                <span className="font-mono font-semibold text-[#0F766E] tabular-nums">
                  {reportData.profitMargin}%
                </span>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[11px] font-medium text-[#667085]">Estimasi Laba Bersih ({periodModeLabel})</p>
              <p
                className={`font-mono text-lg font-bold tabular-nums ${
                  reportData.netProfit >= 0 ? 'text-[#0F766E]' : 'text-[#DC2626]'
                }`}
              >
                {formatRupiah(reportData.netProfit)}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#667085]">
            Isi kolom <strong>Modal / HPP</strong> pada menu <strong>Stok</strong> agar laporan
            menghitung laba bersih dan margin secara otomatis.
          </p>
        )}
      </div>

      {/* Empty State or Detailed Charts + Tables */}
      {periodTransactions.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#E4E7EC] bg-white px-6 py-14 text-center">
          <p className="text-sm font-semibold text-[#101828]">
            Belum ada transaksi selesai pada{' '}
            {periodMode === 'harian'
              ? formatDateLabel(selectedDate)
              : periodMode === 'mingguan'
              ? `${weekDates[0]?.longLabel} – ${weekDates[weekDates.length - 1]?.longLabel}`
              : formatMonthLabel(selectedMonth)}
          </p>
          <p className="mt-1 text-xs text-[#667085]">
            Grafik dan daftar produk terlaris akan terisi otomatis begitu ada transaksi.
          </p>
          <button
            type="button"
            onClick={onGoToKasir}
            className="mt-4 inline-flex min-h-[42px] items-center rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white hover:bg-[#0D655E] cursor-pointer"
          >
            Buka Kasir
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Bar Chart */}
          <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 lg:col-span-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#101828]">
                {periodMode === 'harian'
                  ? `Grafik Penjualan per Jam (${formatDateLabel(selectedDate)})`
                  : periodMode === 'mingguan'
                  ? `Grafik Penjualan 7 Hari (${weekDates[0]?.longLabel} – ${weekDates[weekDates.length - 1]?.longLabel})`
                  : `Grafik Penjualan per Hari (${formatMonthLabel(selectedMonth)})`}
              </h2>
              <span className="font-mono text-xs text-[#667085] tabular-nums">
                Puncak: {formatRupiah(reportData.maxBarValue)}
              </span>
            </div>

            <div className="mt-5 overflow-x-auto pb-2">
              <div
                className={`flex h-52 items-end gap-1.5 border-b border-[#E4E7EC] px-1 ${
                  periodMode === 'bulanan' ? 'min-w-[640px]' : 'min-w-[420px]'
                }`}
              >
                {reportData.chartBars.map((bar) => {
                  const pct = bar.value > 0 ? Math.max(6, Math.round((bar.value / reportData.maxBarValue) * 100)) : 0;
                  return (
                    <div
                      key={bar.label}
                      title={bar.tooltip}
                      className="group relative flex h-full flex-1 flex-col items-center justify-end"
                    >
                      <div
                        className={`w-full max-w-[34px] rounded-t-md transition-all duration-200 ${
                          bar.value > 0
                            ? 'bg-[#0F766E] group-hover:bg-[#0D655E]'
                            : 'bg-[#EEF0F3] h-[2px]'
                        }`}
                        style={bar.value > 0 ? { height: `${pct}%` } : undefined}
                      />
                    </div>
                  );
                })}
              </div>
              <div
                className={`mt-2 flex items-center gap-1.5 px-1 ${
                  periodMode === 'bulanan' ? 'min-w-[640px]' : 'min-w-[420px]'
                }`}
              >
                {reportData.chartBars.map((bar) => (
                  <span
                    key={`lbl-${bar.label}`}
                    className="flex-1 text-center font-mono text-[10px] text-[#667085] tabular-nums"
                  >
                    {bar.label}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Payment Methods & Category Split */}
          <section className="space-y-6 lg:col-span-4">
            <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
              <h2 className="font-display text-base font-semibold text-[#101828]">
                Metode Pembayaran
              </h2>
              <ul className="mt-4 space-y-3">
                {reportData.byMethod.map((m) => {
                  const pct =
                    reportData.revenue > 0 ? Math.round((m.total / reportData.revenue) * 100) : 0;
                  return (
                    <li key={m.method}>
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-semibold text-[#101828]">
                          {m.method} <span className="font-normal text-[#667085]">· {m.count} trx</span>
                        </span>
                        <span className="font-mono font-semibold text-[#101828] tabular-nums">
                          {formatRupiah(m.total)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF0F3]">
                        <div
                          className="h-full rounded-full bg-[#0F766E]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
              <h2 className="font-display text-base font-semibold text-[#101828]">
                Per Kategori Menu
              </h2>
              <ul className="mt-4 space-y-3">
                {reportData.byCategory.map((c) => {
                  const pct =
                    reportData.revenue > 0 ? Math.round((c.revenue / reportData.revenue) * 100) : 0;
                  return (
                    <li key={c.category}>
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-semibold text-[#101828]">
                          {c.category} <span className="font-normal text-[#667085]">· {c.qty} unit</span>
                        </span>
                        <span className="font-mono font-semibold text-[#101828] tabular-nums">
                          {formatRupiah(c.revenue)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF0F3]">
                        <div
                          className="h-full rounded-full bg-[#475467]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          {/* Best Sellers Table */}
          <section className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white lg:col-span-12">
            <div className="border-b border-[#E4E7EC] px-5 py-3.5">
              <h2 className="font-display text-base font-semibold text-[#101828]">
                Peringkat Produk Terlaris
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E4E7EC] bg-[#FAFBFB] text-xs font-semibold text-[#475467]">
                    <th className="w-12 px-5 py-3">#</th>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3 text-right">Qty Terjual</th>
                    <th className="px-4 py-3 text-right">Kontribusi</th>
                    <th className="px-5 py-3 text-right">Pendapatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0F3]">
                  {reportData.topProducts.map((item, idx) => {
                    const share =
                      reportData.revenue > 0
                        ? Math.round((item.revenue / reportData.revenue) * 100)
                        : 0;
                    return (
                      <tr key={item.id} className="hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3 font-mono text-xs text-[#667085] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#101828] whitespace-nowrap">
                          {item.name}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#475467] whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-[#101828] tabular-nums whitespace-nowrap">
                          {item.qty}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-[#667085] tabular-nums whitespace-nowrap">
                          {share}%
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-bold text-[#0F766E] tabular-nums whitespace-nowrap">
                          {formatRupiah(item.revenue)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
