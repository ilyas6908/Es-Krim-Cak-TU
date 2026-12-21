import { Printer, X } from 'lucide-react';
import { StoreSettings, Transaction } from '../types/pos';
import { formatDateTimeID, formatRupiah } from '../lib/format';
import { ConfettiCelebrationCard } from './ConfettiCelebrationCard';

interface ReceiptModalProps {
  transaction: Transaction | null;
  settings: StoreSettings;
  showCelebration?: boolean;
  onClose: () => void;
}

export function ReceiptModal({
  transaction,
  settings,
  showCelebration = false,
  onClose,
}: ReceiptModalProps) {
  if (!transaction) return null;

  const syncLabel =
    transaction.syncStatus === 'synced'
      ? 'Tersimpan di Google Sheets'
      : transaction.syncStatus === 'pending'
      ? 'Tersimpan lokal · Menunggu sinkron Sheets'
      : 'Tersimpan lokal (Apps Script belum dihubungkan)';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-xl">
        {/* Modal Header */}
        <div className="no-print flex items-center justify-between border-b border-[#E4E7EC] px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#101828]">Struk Transaksi</h2>
            <p className="text-xs text-[#667085]">{syncLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup struk"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#475467] hover:bg-[#F6F7F9] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Confetti Celebration Card for completed transactions */}
          {showCelebration && transaction.status === 'Selesai' && (
            <ConfettiCelebrationCard
              title="Transaksi Berhasil!"
              totalAmount={transaction.total}
              transactionId={transaction.id}
              subtitle="Kembalian telah dihitung dan stok produk dipotong otomatis."
              autoBurst
            />
          )}

          {/* Printable Thermal Receipt Body */}
          <div
            id="struk-print-area"
            className="rounded-xl border border-[#EEF0F3] bg-white px-5 py-4 font-mono text-xs text-[#101828]"
          >
            <div className="border-b border-dashed border-[#D0D5DD] pb-3 text-center">
              <p className="font-display text-lg font-bold tracking-tight text-[#101828]">
                {settings.storeName}
              </p>
              <p className="mt-0.5 text-[11px] text-[#475467]">{settings.address}</p>
              <p className="text-[11px] text-[#475467]">Telp. {settings.phone}</p>
            </div>

            <div className="space-y-1 border-b border-dashed border-[#D0D5DD] py-3 text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#667085]">No. Struk</span>
                <span className="font-semibold">{transaction.id}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#667085]">Waktu</span>
                <span>{formatDateTimeID(transaction.createdAt)}</span>
              </div>
              {transaction.customerName && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#667085]">Pelanggan</span>
                  <span>{transaction.customerName}</span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-[#667085]">Status</span>
                <span
                  className={
                    transaction.status === 'Batal' ? 'font-semibold text-[#DC2626]' : 'font-semibold'
                  }
                >
                  {transaction.status}
                </span>
              </div>
            </div>

            <div className="space-y-2 border-b border-dashed border-[#D0D5DD] py-3">
              {transaction.items.map((item) => (
                <div key={`${transaction.id}-${item.productId}`} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-sans text-xs font-semibold text-[#101828]">{item.name}</p>
                    <p className="text-[11px] text-[#667085] tabular-nums">
                      {item.qty} x {formatRupiah(item.price)}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums whitespace-nowrap">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 py-3 text-xs">
              <div className="flex justify-between text-[#475467]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatRupiah(transaction.subtotal)}</span>
              </div>
              {transaction.discount > 0 && (
                <div className="flex justify-between text-[#0F766E]">
                  <span>Diskon</span>
                  <span className="tabular-nums">- {formatRupiah(transaction.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E4E7EC] pt-1.5 text-sm font-bold text-[#101828]">
                <span>Total</span>
                <span className="tabular-nums">{formatRupiah(transaction.total)}</span>
              </div>
              <div className="flex justify-between pt-1 text-[#475467]">
                <span>Bayar ({transaction.paymentMethod})</span>
                <span className="tabular-nums">{formatRupiah(transaction.cashReceived)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[#101828]">
                <span>Kembalian</span>
                <span className="tabular-nums">{formatRupiah(transaction.changeAmount)}</span>
              </div>
            </div>

            {transaction.note && (
              <p className="border-t border-dashed border-[#D0D5DD] pt-2.5 text-[11px] text-[#475467]">
                Catatan: {transaction.note}
              </p>
            )}

            <p className="mt-3 border-t border-dashed border-[#D0D5DD] pt-3 text-center font-sans text-[11px] text-[#667085]">
              {settings.receiptFooter}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="no-print grid grid-cols-2 gap-2.5 border-t border-[#E4E7EC] bg-[#FAFBFB] px-5 py-3.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] transition-colors hover:bg-[#F6F7F9] cursor-pointer"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Cetak Struk</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
