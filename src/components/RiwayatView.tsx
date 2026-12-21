import { useMemo, useState } from 'react';
import { ClipboardCheck, Download, ReceiptText, RefreshCw, RotateCcw } from 'lucide-react';
import { PaymentMethod, Transaction } from '../types/pos';
import { formatDateTimeID, formatRupiah, getDateKey, getTodayKey } from '../lib/format';
import { ConfettiCelebrationCard } from './ConfettiCelebrationCard';

interface RiwayatViewProps {
  transactions: Transaction[];
  hasAppsScriptUrl: boolean;
  isSyncingQueue: boolean;
  onShowReceipt: (trx: Transaction) => void;
  onVoidTransaction: (transactionId: string) => void;
  onSyncPendingQueue: () => void;
  onExportCsv: () => void;
  onOpenShiftModal: () => void;
}

export function RiwayatView({
  transactions,
  hasAppsScriptUrl,
  isSyncingQueue,
  onShowReceipt,
  onVoidTransaction,
  onSyncPendingQueue,
  onExportCsv,
  onOpenShiftModal,
}: RiwayatViewProps) {
  const [dateScope, setDateScope] = useState<'hari_ini' | 'semua'>('hari_ini');
  const [methodFilter, setMethodFilter] = useState<'Semua' | PaymentMethod>('Semua');
  const [voidTarget, setVoidTarget] = useState<Transaction | null>(null);

  const todayKey = getTodayKey();

  const todaySummary = useMemo(() => {
    const validToday = transactions.filter(
      (t) => t.status === 'Selesai' && getDateKey(t.createdAt) === todayKey,
    );
    const revenue = validToday.reduce((sum, t) => sum + t.total, 0);
    const count = validToday.length;
    const qty = validToday.reduce(
      (sum, t) => sum + t.items.reduce((s, i) => s + i.qty, 0),
      0,
    );
    const cashTotal = validToday
      .filter((t) => t.paymentMethod === 'Tunai')
      .reduce((sum, t) => sum + t.total, 0);
    return { revenue, count, qty, cashTotal, nonCashTotal: revenue - cashTotal };
  }, [transactions, todayKey]);

  const pendingCount = useMemo(
    () => transactions.filter((t) => t.syncStatus === 'pending').length,
    [transactions],
  );

  const latestSuccess = useMemo(
    () => transactions.find((t) => t.status === 'Selesai') || null,
    [transactions],
  );

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      const matchDate = dateScope === 'semua' || getDateKey(t.createdAt) === todayKey;
      const matchMethod = methodFilter === 'Semua' || t.paymentMethod === methodFilter;
      return matchDate && matchMethod;
    });
  }, [transactions, dateScope, methodFilter, todayKey]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#101828]">
            Riwayat Transaksi
          </h1>
          <p className="mt-1 text-sm text-[#667085]">
            Rekap penjualan harian, cetak ulang struk, pembatalan otomatis, dan ekspor CSV.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasAppsScriptUrl && pendingCount > 0 && (
            <button
              type="button"
              onClick={onSyncPendingQueue}
              disabled={isSyncingQueue}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#0D655E] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncingQueue ? 'animate-spin' : ''}`} />
              <span>Sinkron {pendingCount} Antrean</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenShiftModal}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#101828] px-4 text-sm font-semibold text-white hover:bg-[#1D2939] whitespace-nowrap cursor-pointer"
          >
            <ClipboardCheck className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
            <span>Tutup Shift</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            disabled={transactions.length === 0}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] hover:bg-[#F6F7F9] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      {/* Confetti Celebration Card for latest completed transaction */}
      <div className="mt-6">
        <ConfettiCelebrationCard
          title={latestSuccess ? 'Transaksi Terakhir Berhasil!' : 'Siap Merayakan Penjualan!'}
          totalAmount={latestSuccess?.total}
          transactionId={latestSuccess?.id}
          subtitle={
            latestSuccess
              ? `Pembayaran ${latestSuccess.paymentMethod} berhasil dicatat dan stok dipotong otomatis.`
              : 'Setiap transaksi yang selesai di halaman Kasir akan dirayakan dengan konfeti warna-warni di sini dan di struk.'
          }
          autoBurst={false}
        />
      </div>

      {/* Daily Summary Strip */}
      <div className="mt-6 grid grid-cols-2 divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-[#667085]">Omzet Hari Ini</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#101828] tabular-nums sm:text-2xl">
            {formatRupiah(todaySummary.revenue)}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-[#667085]">Transaksi Selesai</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#101828] tabular-nums sm:text-2xl">
            {todaySummary.count}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-[#667085]">Item Terjual</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#101828] tabular-nums sm:text-2xl">
            {todaySummary.qty}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-[#667085]">Tunai · Non-Tunai</p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#101828] tabular-nums">
            {formatRupiah(todaySummary.cashTotal)}
          </p>
          <p className="font-mono text-xs text-[#667085] tabular-nums">
            QRIS/Trf {formatRupiah(todaySummary.nonCashTotal)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-[#EEF0F3] p-1">
          <button
            type="button"
            onClick={() => setDateScope('hari_ini')}
            className={`min-h-[34px] rounded-md px-3 text-xs font-semibold whitespace-nowrap cursor-pointer ${
              dateScope === 'hari_ini' ? 'bg-white text-[#101828] shadow-xs' : 'text-[#475467]'
            }`}
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={() => setDateScope('semua')}
            className={`min-h-[34px] rounded-md px-3 text-xs font-semibold whitespace-nowrap cursor-pointer ${
              dateScope === 'semua' ? 'bg-white text-[#101828] shadow-xs' : 'text-[#475467]'
            }`}
          >
            Semua ({transactions.length})
          </button>
        </div>

        <div className="inline-flex rounded-lg bg-[#EEF0F3] p-1">
          {(['Semua', 'Tunai', 'QRIS', 'Transfer'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethodFilter(m)}
              className={`min-h-[34px] rounded-md px-3 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                methodFilter === m ? 'bg-white text-[#101828] shadow-xs' : 'text-[#475467]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Table / List */}
      <div className="mt-4 overflow-hidden rounded-xl border border-[#E4E7EC] bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-[#101828]">Belum ada transaksi</p>
            <p className="mt-1 text-xs text-[#667085]">
              Transaksi yang diproses di halaman Kasir akan tampil di sini.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E4E7EC] bg-[#FAFBFB] text-xs font-semibold text-[#475467]">
                    <th className="px-5 py-3">Transaksi</th>
                    <th className="px-4 py-3">Ringkasan Item</th>
                    <th className="px-4 py-3">Metode</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Status · Sync</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0F3]">
                  {filtered.map((trx) => {
                    const summary = trx.items.map((i) => `${i.name} x${i.qty}`).join(', ');
                    return (
                      <tr key={trx.id} className="hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-[#101828]">
                            {trx.id}
                          </div>
                          <div className="mt-0.5 text-xs text-[#667085]">
                            {formatDateTimeID(trx.createdAt)}
                            {trx.customerName ? ` · ${trx.customerName}` : ''}
                          </div>
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 text-xs text-[#344054]">
                          {summary}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#475467] whitespace-nowrap">
                          {trx.paymentMethod}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-[#101828] tabular-nums whitespace-nowrap">
                          {formatRupiah(trx.total)}
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          <span
                            className={
                              trx.status === 'Batal'
                                ? 'font-semibold text-[#DC2626]'
                                : 'font-medium text-[#101828]'
                            }
                          >
                            {trx.status}
                          </span>
                          <span className="mx-1.5 text-[#D0D5DD]">·</span>
                          <span
                            className={
                              trx.syncStatus === 'synced'
                                ? 'text-[#0F766E]'
                                : trx.syncStatus === 'pending'
                                ? 'text-[#B45309]'
                                : 'text-[#667085]'
                            }
                          >
                            {trx.syncStatus === 'synced'
                              ? 'Sheets'
                              : trx.syncStatus === 'pending'
                              ? 'Antrean'
                              : 'Lokal'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onShowReceipt(trx)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-white px-2.5 text-xs font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
                            >
                              <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Struk</span>
                            </button>
                            {trx.status === 'Selesai' && (
                              <button
                                type="button"
                                onClick={() => setVoidTarget(trx)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Batal</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[#EEF0F3] md:hidden">
              {filtered.map((trx) => {
                const summary = trx.items.map((i) => `${i.name} x${i.qty}`).join(', ');
                return (
                  <div key={trx.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-semibold text-[#101828]">{trx.id}</p>
                        <p className="mt-0.5 text-xs text-[#667085]">
                          {formatDateTimeID(trx.createdAt)} · {trx.paymentMethod}
                        </p>
                      </div>
                      <p className="font-mono text-sm font-bold text-[#101828] tabular-nums whitespace-nowrap">
                        {formatRupiah(trx.total)}
                      </p>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-[#344054]">{summary}</p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-xs text-[#667085]">
                        <span
                          className={
                            trx.status === 'Batal'
                              ? 'font-semibold text-[#DC2626]'
                              : 'font-medium text-[#101828]'
                          }
                        >
                          {trx.status}
                        </span>
                        {' · '}
                        <span
                          className={
                            trx.syncStatus === 'synced'
                              ? 'text-[#0F766E]'
                              : trx.syncStatus === 'pending'
                              ? 'text-[#B45309]'
                              : 'text-[#667085]'
                          }
                        >
                          {trx.syncStatus === 'synced'
                            ? 'Tersinkron Sheets'
                            : trx.syncStatus === 'pending'
                            ? 'Menunggu sync'
                            : 'Lokal'}
                        </span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onShowReceipt(trx)}
                          className="min-h-[36px] rounded-lg border border-[#E4E7EC] bg-white px-3 text-xs font-semibold text-[#344054] cursor-pointer"
                        >
                          Struk
                        </button>
                        {trx.status === 'Selesai' && (
                          <button
                            type="button"
                            onClick={() => setVoidTarget(trx)}
                            className="min-h-[36px] rounded-lg px-2.5 text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            Batal
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Void confirmation modal */}
      {voidTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl border border-[#E4E7EC] bg-white p-5 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-[#101828]">
              Batalkan transaksi?
            </h3>
            <p className="mt-1.5 text-sm text-[#475467]">
              Transaksi <span className="font-mono font-semibold text-[#101828]">{voidTarget.id}</span>{' '}
              senilai {formatRupiah(voidTarget.total)} akan ditandai Batal dan stok produk akan
              dikembalikan otomatis.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                className="min-h-[42px] rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => {
                  onVoidTransaction(voidTarget.id);
                  setVoidTarget(null);
                }}
                className="min-h-[42px] rounded-xl bg-[#DC2626] px-4 text-sm font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
              >
                Ya, Batalkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
