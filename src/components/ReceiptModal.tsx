import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Printer, X } from 'lucide-react';
import { StoreSettings, Transaction } from '../types/pos';
import { formatDateTimeID, formatRupiah, getAppCreditFooter } from '../lib/format';
import { ConfettiCelebrationCard } from './ConfettiCelebrationCard';

type PaperWidth = '80mm' | '58mm';
const PAPER_STORAGE_KEY = 'caktu_receipt_paper_v1';

interface ReceiptModalProps {
  transaction: Transaction | null;
  settings: StoreSettings;
  showCelebration?: boolean;
  autoPrint?: boolean;
  onNotify?: (text: string, tone?: 'success' | 'info' | 'error') => void;
  onClose: () => void;
}

function buildPlainTextReceipt(transaction: Transaction, settings: StoreSettings): string {
  const line = '--------------------------------';
  const lines: string[] = [settings.storeName.toUpperCase()];
  if (settings.address.trim()) lines.push(settings.address.trim());
  if (settings.phone.trim()) lines.push(`Telp. ${settings.phone.trim()}`);
  lines.push(line);
  lines.push(`No. Struk : ${transaction.id}`);
  lines.push(`Waktu     : ${formatDateTimeID(transaction.createdAt)}`);
  if (transaction.customerName.trim()) {
    lines.push(`Pelanggan : ${transaction.customerName.trim()}`);
  }
  lines.push(`Status    : ${transaction.status}`);
  lines.push(line);

  transaction.items.forEach((item) => {
    lines.push(item.name);
    lines.push(`  ${item.qty} x ${formatRupiah(item.price)} = ${formatRupiah(item.subtotal)}`);
  });

  lines.push(line);
  lines.push(`Subtotal  : ${formatRupiah(transaction.subtotal)}`);
  if (transaction.discount > 0) {
    lines.push(`Diskon    : - ${formatRupiah(transaction.discount)}`);
  }
  lines.push(`TOTAL     : ${formatRupiah(transaction.total)}`);
  lines.push(`Bayar (${transaction.paymentMethod}) : ${formatRupiah(transaction.cashReceived)}`);
  if (transaction.paymentMethod === 'QRIS' && settings.qrisNmid?.trim()) {
    lines.push(`NMID QRIS : ${settings.qrisNmid.trim()}`);
  }
  if (transaction.paymentMethod === 'Transfer' && settings.bankAccountNumber?.trim()) {
    const bankLabel = settings.bankName?.trim() || 'Bank';
    const holder = settings.bankAccountHolder?.trim() ? ` a.n. ${settings.bankAccountHolder.trim()}` : '';
    lines.push(`Rekening  : ${bankLabel} ${settings.bankAccountNumber.trim()}${holder}`);
  }
  lines.push(`Kembalian : ${formatRupiah(transaction.changeAmount)}`);

  if (transaction.note.trim()) {
    lines.push(line);
    lines.push(`Catatan: ${transaction.note.trim()}`);
  }
  if (settings.receiptFooter.trim()) {
    lines.push(line);
    lines.push(settings.receiptFooter.trim());
  }
  lines.push(line);
  lines.push(getAppCreditFooter(settings.storeName));
  return lines.join('\n');
}

function ReceiptPaper({
  transaction,
  settings,
  paperWidth,
}: {
  transaction: Transaction;
  settings: StoreSettings;
  paperWidth: PaperWidth;
}) {
  const widthClass = paperWidth === '58mm' ? 'struk-paper-58' : 'struk-paper-80';
  const hasAddress = Boolean(settings.address.trim());
  const hasPhone = Boolean(settings.phone.trim());
  const hasFooter = Boolean(settings.receiptFooter.trim());

  return (
    <div
      className={`struk-paper ${widthClass} rounded-xl border border-[#EEF0F3] bg-white px-5 py-4 font-mono text-xs text-[#101828]`}
    >
      <div className="struk-divider border-b border-dashed border-[#D0D5DD] pb-3 text-center">
        <p className="font-display text-lg font-bold tracking-tight text-[#101828]">
          {settings.storeName}
        </p>
        {hasAddress && (
          <p className="struk-muted mt-0.5 text-[11px] leading-snug text-[#475467]">
            {settings.address.trim()}
          </p>
        )}
        {hasPhone && (
          <p className="struk-muted text-[11px] text-[#475467]">
            Telp. {settings.phone.trim()}
          </p>
        )}
      </div>

      <div className="struk-divider space-y-1 border-b border-dashed border-[#D0D5DD] py-3 text-[11px]">
        <div className="flex justify-between gap-2">
          <span className="struk-muted text-[#667085]">No. Struk</span>
          <span className="font-semibold text-right break-all">{transaction.id}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="struk-muted text-[#667085]">Waktu</span>
          <span className="text-right">{formatDateTimeID(transaction.createdAt)}</span>
        </div>
        {transaction.customerName.trim() && (
          <div className="flex justify-between gap-2">
            <span className="struk-muted text-[#667085]">Pelanggan</span>
            <span className="text-right break-words">{transaction.customerName.trim()}</span>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <span className="struk-muted text-[#667085]">Status</span>
          <span
            className={
              transaction.status === 'Batal' ? 'font-semibold text-[#DC2626]' : 'font-semibold'
            }
          >
            {transaction.status}
          </span>
        </div>
      </div>

      <div className="struk-divider space-y-2 border-b border-dashed border-[#D0D5DD] py-3">
        {transaction.items.map((item, idx) => (
          <div
            key={`${transaction.id}-${item.productId}-${idx}`}
            className="flex items-start justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="font-sans text-xs font-semibold leading-snug text-[#101828]">
                {item.name}
              </p>
              <p className="struk-muted text-[11px] text-[#667085] tabular-nums">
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
        <div className="struk-muted flex justify-between text-[#475467]">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatRupiah(transaction.subtotal)}</span>
        </div>
        {transaction.discount > 0 && (
          <div className="flex justify-between text-[#0F766E]">
            <span>Diskon</span>
            <span className="tabular-nums">- {formatRupiah(transaction.discount)}</span>
          </div>
        )}
        <div className="struk-divider flex justify-between border-t border-[#E4E7EC] pt-1.5 text-sm font-bold text-[#101828]">
          <span>Total</span>
          <span className="tabular-nums">{formatRupiah(transaction.total)}</span>
        </div>
        <div className="struk-muted flex justify-between pt-1 text-[#475467]">
          <span>Bayar ({transaction.paymentMethod})</span>
          <span className="tabular-nums">{formatRupiah(transaction.cashReceived)}</span>
        </div>
        {transaction.paymentMethod === 'QRIS' && settings.qrisNmid?.trim() && (
          <div className="struk-muted flex justify-between gap-2 text-[10px] text-[#667085]">
            <span>NMID QRIS</span>
            <span className="text-right break-all">{settings.qrisNmid.trim()}</span>
          </div>
        )}
        {transaction.paymentMethod === 'Transfer' && settings.bankAccountNumber?.trim() && (
          <div className="struk-muted text-[10px] text-[#667085]">
            Rek: {settings.bankName?.trim() || 'Bank'} {settings.bankAccountNumber.trim()}
            {settings.bankAccountHolder?.trim() ? ` a.n. ${settings.bankAccountHolder.trim()}` : ''}
          </div>
        )}
        <div className="flex justify-between font-semibold text-[#101828]">
          <span>Kembalian</span>
          <span className="tabular-nums">{formatRupiah(transaction.changeAmount)}</span>
        </div>
      </div>

      {transaction.note.trim() && (
        <p className="struk-divider struk-muted border-t border-dashed border-[#D0D5DD] pt-2.5 text-[11px] text-[#475467] break-words">
          Catatan: {transaction.note.trim()}
        </p>
      )}

      {hasFooter && (
        <p className="struk-divider struk-muted mt-3 border-t border-dashed border-[#D0D5DD] pt-3 text-center font-sans text-[11px] leading-snug text-[#667085]">
          {settings.receiptFooter.trim()}
        </p>
      )}

      <p
        className={`struk-divider struk-muted text-center font-sans text-[10px] leading-snug text-[#667085] ${
          hasFooter ? 'mt-2 pt-2 border-t border-dotted border-[#D0D5DD]' : 'mt-3 pt-3 border-t border-dashed border-[#D0D5DD]'
        }`}
      >
        {getAppCreditFooter(settings.storeName)}
      </p>
    </div>
  );
}

export function ReceiptModal({
  transaction,
  settings,
  showCelebration = false,
  autoPrint = false,
  onNotify,
  onClose,
}: ReceiptModalProps) {
  const [paperWidth, setPaperWidth] = useState<PaperWidth>(() => {
    try {
      const saved = localStorage.getItem(PAPER_STORAGE_KEY);
      return saved === '58mm' ? '58mm' : '80mm';
    } catch {
      return '80mm';
    }
  });
  const [copied, setCopied] = useState(false);
  const autoPrintedIdRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PAPER_STORAGE_KEY, paperWidth);
    } catch {
      // Ignore storage errors
    }
  }, [paperWidth]);

  function triggerPrint(isAuto = false) {
    try {
      window.print();
      if (!isAuto) {
        onNotify?.(`Dialog cetak struk (${paperWidth}) dibuka.`, 'info');
      }
    } catch {
      onNotify?.('Gagal membuka dialog cetak. Gunakan tombol Salin Teks Struk.', 'error');
    }
  }

  useEffect(() => {
    if (!transaction || !autoPrint) return;
    if (autoPrintedIdRef.current === transaction.id) return;
    autoPrintedIdRef.current = transaction.id;

    let rafId = 0;
    let timerId = 0;
    rafId = window.requestAnimationFrame(() => {
      timerId = window.setTimeout(() => {
        triggerPrint(true);
      }, 220);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [transaction, autoPrint]);

  if (!transaction) return null;

  const syncLabel =
    transaction.syncStatus === 'synced'
      ? 'Tersimpan di Google Sheets'
      : transaction.syncStatus === 'pending'
      ? 'Tersimpan lokal · Menunggu sinkron Sheets'
      : 'Tersimpan lokal (Apps Script belum dihubungkan)';

  async function handleCopyText() {
    if (!transaction) return;
    const text = buildPlainTextReceipt(transaction, settings);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onNotify?.('Teks struk berhasil disalin.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify?.('Gagal menyalin teks struk di browser ini.', 'error');
    }
  }

  const printPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <div id="struk-print-root" className="print-only-root">
            <ReceiptPaper
              transaction={transaction}
              settings={settings}
              paperWidth={paperWidth}
            />
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <div
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-modal-title"
      >
        <div className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-xl">
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-3.5">
            <div>
              <h2
                id="receipt-modal-title"
                className="font-display text-lg font-semibold text-[#101828]"
              >
                Struk Transaksi
              </h2>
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

            {/* Paper Size Switcher */}
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#667085]">Lebar kertas thermal</span>
              <div className="inline-flex rounded-lg bg-[#EEF0F3] p-0.5">
                {(['58mm', '80mm'] as const).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setPaperWidth(size)}
                    className={`min-h-[30px] rounded-md px-3 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                      paperWidth === size
                        ? 'bg-white text-[#101828] shadow-xs'
                        : 'text-[#475467] hover:text-[#101828]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Receipt Screen Preview */}
            <div className={paperWidth === '58mm' ? 'mx-auto max-w-[270px]' : ''}>
              <ReceiptPaper
                transaction={transaction}
                settings={settings}
                paperWidth={paperWidth}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2 border-t border-[#E4E7EC] bg-[#FAFBFB] px-5 py-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => triggerPrint(false)}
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
            <button
              type="button"
              onClick={() => void handleCopyText()}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E4E7EC] bg-white px-3 text-xs font-semibold text-[#475467] transition-colors hover:bg-[#F6F7F9] hover:text-[#101828] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                  <span>Teks Struk Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin Teks Struk (untuk WA / Printer Bluetooth)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {printPortal}
    </>
  );
}
