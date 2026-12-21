import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, ClipboardCheck, History, Printer, X } from 'lucide-react';
import { ShiftRecord, StoreSettings, Transaction } from '../types/pos';
import { formatDateTimeID, formatRupiah, getAppCreditFooter, getDateKey, getTodayKey } from '../lib/format';

interface TutupShiftModalProps {
  open: boolean;
  onClose: () => void;
  transactions: Transaction[];
  shifts: ShiftRecord[];
  settings: StoreSettings;
  onSaveShift: (record: ShiftRecord) => void;
  onNotify?: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function TutupShiftModal({
  open,
  onClose,
  transactions,
  shifts,
  settings,
  onSaveShift,
  onNotify,
}: TutupShiftModalProps) {
  const [tab, setTab] = useState<'form' | 'history'>('form');
  const [cashierName, setCashierName] = useState('');
  const [openingCashInput, setOpeningCashInput] = useState('100000');
  const [actualCashInput, setActualCashInput] = useState('');
  const [note, setNote] = useState('');
  const [savedShift, setSavedShift] = useState<ShiftRecord | null>(null);

  const todayKey = getTodayKey();

  const todayStats = useMemo(() => {
    const validToday = transactions.filter(
      (t) => t.status === 'Selesai' && getDateKey(t.createdAt) === todayKey,
    );
    const cashSales = validToday
      .filter((t) => t.paymentMethod === 'Tunai')
      .reduce((s, t) => s + t.total, 0);
    const qrisSales = validToday
      .filter((t) => t.paymentMethod === 'QRIS')
      .reduce((s, t) => s + t.total, 0);
    const transferSales = validToday
      .filter((t) => t.paymentMethod === 'Transfer')
      .reduce((s, t) => s + t.total, 0);
    const totalSales = cashSales + qrisSales + transferSales;
    const totalDiscount = validToday.reduce((s, t) => s + t.discount, 0);
    return {
      cashSales,
      qrisSales,
      transferSales,
      totalSales,
      totalDiscount,
      transactionCount: validToday.length,
    };
  }, [transactions, todayKey]);

  const openingCash = Number(openingCashInput.replace(/[^\d]/g, '')) || 0;
  const expectedDrawerCash = openingCash + todayStats.cashSales;
  const hasActualInput = actualCashInput.trim().length > 0;
  const actualDrawerCash = hasActualInput
    ? Number(actualCashInput.replace(/[^\d]/g, '')) || 0
    : 0;
  const difference = actualDrawerCash - expectedDrawerCash;

  if (!open) return null;

  function handleSaveShift() {
    const record: ShiftRecord = {
      id: `SHIFT-${todayKey.replace(/-/g, '')}-${String(shifts.length + 1).padStart(2, '0')}`,
      dateKey: todayKey,
      closedAt: new Date().toISOString(),
      cashierName: cashierName.trim() || 'Kasir',
      openingCash,
      cashSales: todayStats.cashSales,
      qrisSales: todayStats.qrisSales,
      transferSales: todayStats.transferSales,
      totalSales: todayStats.totalSales,
      totalDiscount: todayStats.totalDiscount,
      transactionCount: todayStats.transactionCount,
      expectedDrawerCash,
      actualDrawerCash: hasActualInput ? actualDrawerCash : expectedDrawerCash,
      difference: hasActualInput ? difference : 0,
      note: note.trim(),
    };
    onSaveShift(record);
    setSavedShift(record);
    onNotify?.(`Rekap Tutup Shift ${record.id} berhasil disimpan.`, 'success');
  }

  function handlePrintShift(record: ShiftRecord) {
    setSavedShift(record);
    window.setTimeout(() => {
      try {
        window.print();
      } catch {
        onNotify?.('Gagal membuka dialog cetak.', 'error');
      }
    }, 120);
  }

  const printPortal =
    savedShift && typeof document !== 'undefined'
      ? createPortal(
          <div id="struk-print-root" className="print-only-root">
            <div className="struk-paper struk-paper-80 bg-white font-mono text-xs text-[#101828]">
              <div className="struk-divider border-b border-dashed border-[#D0D5DD] pb-3 text-center">
                <p className="font-display text-base font-bold">{settings.storeName}</p>
                <p className="text-[11px] font-semibold">REKAP TUTUP SHIFT KASIR</p>
                <p className="struk-muted text-[10px]">{formatDateTimeID(savedShift.closedAt)}</p>
              </div>
              <div className="struk-divider space-y-1 border-b border-dashed border-[#D0D5DD] py-2.5 text-[11px]">
                <div className="flex justify-between">
                  <span>ID Shift</span>
                  <span className="font-semibold">{savedShift.id}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kasir</span>
                  <span>{savedShift.cashierName}</span>
                </div>
                <div className="flex justify-between">
                  <span>Jumlah Transaksi</span>
                  <span>{savedShift.transactionCount} trx</span>
                </div>
              </div>
              <div className="struk-divider space-y-1 border-b border-dashed border-[#D0D5DD] py-2.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Modal Awal Laci</span>
                  <span>{formatRupiah(savedShift.openingCash)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Penjualan Tunai</span>
                  <span>{formatRupiah(savedShift.cashSales)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Penjualan QRIS</span>
                  <span>{formatRupiah(savedShift.qrisSales)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Penjualan Transfer</span>
                  <span>{formatRupiah(savedShift.transferSales)}</span>
                </div>
                <div className="flex justify-between font-bold pt-1">
                  <span>Total Omzet</span>
                  <span>{formatRupiah(savedShift.totalSales)}</span>
                </div>
              </div>
              <div className="space-y-1 py-2.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Seharusnya di Laci</span>
                  <span className="font-semibold">{formatRupiah(savedShift.expectedDrawerCash)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Fisik Uang Laci</span>
                  <span className="font-semibold">{formatRupiah(savedShift.actualDrawerCash)}</span>
                </div>
                <div className="flex justify-between font-bold pt-1">
                  <span>Selisih</span>
                  <span>
                    {savedShift.difference === 0
                      ? 'PAS (Rp 0)'
                      : `${savedShift.difference > 0 ? '+' : '-'} ${formatRupiah(Math.abs(savedShift.difference))}`}
                  </span>
                </div>
              </div>
              {savedShift.note && (
                <p className="struk-divider border-t border-dashed border-[#D0D5DD] pt-2 text-[10px]">
                  Catatan: {savedShift.note}
                </p>
              )}
              <p className="struk-divider mt-3 border-t border-dashed border-[#D0D5DD] pt-2 text-center font-sans text-[10px]">
                {getAppCreditFooter(settings.storeName)}
              </p>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <div
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-label="Tutup Shift Kasir"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF7F5] text-[#0F766E]">
                <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#101828]">
                  Tutup Shift Kasir
                </h2>
                <p className="text-[11px] text-[#667085]">
                  Cocokkan uang fisik di laci dengan rekap hari ini ({todayKey})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal shift"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#475467] hover:bg-[#F6F7F9] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 border-b border-[#EEF0F3] bg-[#FAFBFB] px-5 py-2">
            <button
              type="button"
              onClick={() => {
                setTab('form');
                setSavedShift(null);
              }}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                tab === 'form'
                  ? 'bg-white text-[#101828] shadow-xs border border-[#E4E7EC]'
                  : 'text-[#475467] hover:text-[#101828]'
              }`}
            >
              Rekap Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                tab === 'history'
                  ? 'bg-white text-[#101828] shadow-xs border border-[#E4E7EC]'
                  : 'text-[#475467] hover:text-[#101828]'
              }`}
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Riwayat Shift ({shifts.length})</span>
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {tab === 'history' ? (
              shifts.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#667085]">
                  Belum ada rekap tutup shift yang tersimpan.
                </p>
              ) : (
                <ul className="divide-y divide-[#EEF0F3]">
                  {shifts.map((s) => (
                    <li key={s.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs font-bold text-[#101828]">{s.id}</p>
                          <p className="text-[11px] text-[#667085]">
                            {formatDateTimeID(s.closedAt)} · {s.cashierName} · {s.transactionCount} trx
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePrintShift(s)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#E4E7EC] bg-white px-2.5 text-[11px] font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Cetak</span>
                        </button>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2 rounded-lg bg-[#FAFBFB] p-2.5 text-[11px] tabular-nums">
                        <div>
                          <span className="text-[#667085]">Omzet</span>
                          <p className="font-mono font-semibold text-[#101828]">
                            {formatRupiah(s.totalSales)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#667085]">Fisik Laci</span>
                          <p className="font-mono font-semibold text-[#101828]">
                            {formatRupiah(s.actualDrawerCash)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#667085]">Selisih</span>
                          <p
                            className={`font-mono font-bold ${
                              s.difference === 0
                                ? 'text-[#0F766E]'
                                : s.difference > 0
                                ? 'text-[#1D4ED8]'
                                : 'text-[#DC2626]'
                            }`}
                          >
                            {s.difference === 0
                              ? 'Pas'
                              : `${s.difference > 0 ? '+' : '-'}${formatRupiah(Math.abs(s.difference))}`}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )
            ) : savedShift ? (
              <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-[#0F766E]" aria-hidden="true" />
                <p className="mt-2 font-display text-base font-bold text-[#101828]">
                  Shift {savedShift.id} Tersimpan!
                </p>
                <p className="mt-1 text-xs text-[#475467]">
                  Selisih kas:{' '}
                  <strong className="font-mono">
                    {savedShift.difference === 0
                      ? 'PAS (Rp 0)'
                      : `${savedShift.difference > 0 ? '+' : '-'} ${formatRupiah(Math.abs(savedShift.difference))}`}
                  </strong>
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePrintShift(savedShift)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 text-xs font-semibold text-white hover:bg-[#0D655E] cursor-pointer"
                  >
                    <Printer className="h-4 w-4" aria-hidden="true" />
                    <span>Cetak Rekap Shift</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-[40px] items-center rounded-xl border border-[#D0D5DD] bg-white px-4 text-xs font-semibold text-[#344054] cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#E4E7EC] bg-[#FAFBFB] p-3.5 text-xs tabular-nums">
                  <div>
                    <span className="text-[#667085]">Tunai Masuk</span>
                    <p className="font-mono text-sm font-bold text-[#101828]">
                      {formatRupiah(todayStats.cashSales)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#667085]">QRIS + Transfer</span>
                    <p className="font-mono text-sm font-bold text-[#101828]">
                      {formatRupiah(todayStats.qrisSales + todayStats.transferSales)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#667085]">Total Omzet ({todayStats.transactionCount} trx)</span>
                    <p className="font-mono text-sm font-bold text-[#0F766E]">
                      {formatRupiah(todayStats.totalSales)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#667085]">Total Diskon</span>
                    <p className="font-mono text-sm font-semibold text-[#475467]">
                      {formatRupiah(todayStats.totalDiscount)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#344054]">
                      Nama Kasir
                    </label>
                    <input
                      type="text"
                      value={cashierName}
                      onChange={(e) => setCashierName(e.target.value)}
                      placeholder="Mis. Budi / Pemilik"
                      className="h-10 w-full rounded-lg border border-[#D0D5DD] px-3 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#344054]">
                      Modal Awal Laci (Rp)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={openingCashInput}
                      onChange={(e) => setOpeningCashInput(e.target.value.replace(/[^\d]/g, ''))}
                      className="h-10 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-sm font-semibold tabular-nums focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-[#E4E7EC] bg-white p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#475467]">Uang Tunai Seharusnya di Laci</span>
                    <span className="font-mono text-sm font-bold text-[#101828] tabular-nums">
                      {formatRupiah(expectedDrawerCash)}
                    </span>
                  </div>
                  <div className="mt-3">
                    <label className="mb-1 block text-xs font-semibold text-[#344054]">
                      Uang Fisik Dihitung (Rp)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={actualCashInput}
                      onChange={(e) => setActualCashInput(e.target.value.replace(/[^\d]/g, ''))}
                      placeholder={String(expectedDrawerCash)}
                      className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-base font-bold text-[#101828] tabular-nums focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                    />
                  </div>
                  {hasActualInput && (
                    <div className="mt-2.5 flex items-center justify-between border-t border-[#EEF0F3] pt-2 text-xs">
                      <span className="font-medium text-[#475467]">Selisih Kas</span>
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${
                          difference === 0
                            ? 'text-[#0F766E]'
                            : difference > 0
                            ? 'text-[#1D4ED8]'
                            : 'text-[#DC2626]'
                        }`}
                      >
                        {difference === 0
                          ? 'PAS (Rp 0)'
                          : `${difference > 0 ? 'Lebih +' : 'Kurang -'} ${formatRupiah(Math.abs(difference))}`}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#344054]">
                    Catatan Shift (Opsional)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Mis. ambil uang beli es batu Rp 15.000"
                    className="h-10 w-full rounded-lg border border-[#D0D5DD] px-3 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
              </>
            )}
          </div>

          {/* Footer Action */}
          {tab === 'form' && !savedShift && (
            <div className="flex items-center justify-end gap-2 border-t border-[#E4E7EC] bg-[#FAFBFB] px-5 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveShift}
                className="min-h-[42px] rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white hover:bg-[#0D655E] cursor-pointer"
              >
                Simpan Tutup Shift
              </button>
            </div>
          )}
        </div>
      </div>
      {printPortal}
    </>
  );
}
