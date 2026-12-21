import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { CartItem, PaymentMethod, Product } from '../types/pos';
import { formatRupiah } from '../lib/format';

interface CartPanelProps {
  cart: CartItem[];
  products: Product[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onCheckout: (payload: {
    customerName: string;
    note: string;
    discount: number;
    paymentMethod: PaymentMethod;
    cashReceived: number;
    changeAmount: number;
    subtotal: number;
    total: number;
  }) => void;
  isSubmitting?: boolean;
  onCloseMobile?: () => void;
  variant?: 'sidebar' | 'sheet';
}

const PAYMENT_METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Transfer'];

export function CartPanel({
  cart,
  products,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onCheckout,
  isSubmitting = false,
  onCloseMobile,
  variant = 'sidebar',
}: CartPanelProps) {
  const [customerName, setCustomerName] = useState('');
  const [note, setNote] = useState('');
  const [discountInput, setDiscountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [cashInput, setCashInput] = useState('');

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart],
  );

  const discount = useMemo(() => {
    const parsed = Number(discountInput.replace(/[^\d]/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) return 0;
    return Math.min(subtotal, parsed);
  }, [discountInput, subtotal]);

  const total = Math.max(0, subtotal - discount);

  const cashReceived = useMemo(() => {
    if (paymentMethod !== 'Tunai') return total;
    const parsed = Number(cashInput.replace(/[^\d]/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
  }, [cashInput, paymentMethod, total]);

  const changeAmount = cashReceived - total;
  const totalItems = useMemo(() => cart.reduce((sum, i) => sum + i.qty, 0), [cart]);

  useEffect(() => {
    if (cart.length === 0) {
      setCustomerName('');
      setNote('');
      setDiscountInput('');
      setCashInput('');
    }
  }, [cart.length]);

  const productStockMap = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      map[p.id] = p.stock;
    });
    return map;
  }, [products]);

  const quickAmounts = useMemo(() => {
    const base = [10000, 20000, 50000, 100000];
    return base.filter((amt) => amt >= total || amt === 50000 || amt === 100000).slice(0, 4);
  }, [total]);

  const canCheckout =
    cart.length > 0 &&
    !isSubmitting &&
    (paymentMethod !== 'Tunai' || (cashReceived >= total && total >= 0));

  function handleSubmit() {
    if (!canCheckout) return;
    onCheckout({
      customerName: customerName.trim(),
      note: note.trim(),
      discount,
      paymentMethod,
      cashReceived: paymentMethod === 'Tunai' ? cashReceived : total,
      changeAmount: paymentMethod === 'Tunai' ? Math.max(0, changeAmount) : 0,
      subtotal,
      total,
    });
    setCustomerName('');
    setNote('');
    setDiscountInput('');
    setCashInput('');
  }

  return (
    <div
      className={`flex h-full flex-col bg-white ${
        variant === 'sidebar' ? 'rounded-xl border border-[#E4E7EC]' : 'rounded-t-3xl'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-4">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold leading-tight text-[#101828]">
            Keranjang
          </h2>
          <p className="mt-0.5 text-xs text-[#667085] tabular-nums">
            {totalItems > 0 ? `${totalItems} item dipilih` : 'Belum ada pesanan'}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="inline-flex min-h-[40px] items-center rounded-lg px-2.5 text-xs font-medium text-[#667085] transition-colors hover:bg-[#F6F7F9] hover:text-[#DC2626] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kosongkan
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup keranjang"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#475467] hover:bg-[#F6F7F9] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Item List */}
      <div className="flex-1 overflow-y-auto px-5 py-3">
        {cart.length === 0 ? (
          <div className="flex h-40 flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-[#475467]">Pilih menu di sebelah kiri</p>
            <p className="mt-1 text-xs text-[#667085]">
              Stok akan terpotong otomatis saat pembayaran selesai.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#EEF0F3]">
            {cart.map((item) => {
              const available = productStockMap[item.productId] ?? 0;
              const atMax = item.qty >= available;
              return (
                <li key={item.productId} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#101828]">{item.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-[#667085] tabular-nums">
                      {formatRupiah(item.price)}
                      {atMax ? (
                        <span className="ml-2 font-sans text-[#B45309]">· Stok maks</span>
                      ) : null}
                    </p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.productId, -1)}
                        aria-label={`Kurangi ${item.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-[#344054] transition-colors hover:bg-[#F6F7F9] active:scale-95 cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[28px] text-center font-mono text-sm font-semibold text-[#101828] tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.productId, 1)}
                        disabled={atMax}
                        aria-label={`Tambah ${item.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-[#344054] transition-colors hover:bg-[#F6F7F9] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId)}
                        aria-label={`Hapus ${item.name}`}
                        className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#98A2B3] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="font-mono text-sm font-semibold text-[#101828] tabular-nums whitespace-nowrap shrink-0">
                    {formatRupiah(item.price * item.qty)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}

        {/* Pelanggan & Catatan */}
        {cart.length > 0 && (
          <div className="mt-4 space-y-2.5 border-t border-[#E4E7EC] pt-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor={`pelanggan-${variant}`}
                  className="mb-1 block text-xs font-medium text-[#475467]"
                >
                  Pelanggan
                </label>
                <input
                  id={`pelanggan-${variant}`}
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Umum / nama"
                  className="h-10 w-full rounded-lg border border-[#E4E7EC] bg-[#F9FAFB] px-3 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
              <div>
                <label
                  htmlFor={`diskon-${variant}`}
                  className="mb-1 block text-xs font-medium text-[#475467]"
                >
                  Diskon (Rp)
                </label>
                <input
                  id={`diskon-${variant}`}
                  type="text"
                  inputMode="numeric"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="0"
                  className="h-10 w-full rounded-lg border border-[#E4E7EC] bg-[#F9FAFB] px-3 font-mono text-sm text-[#101828] tabular-nums placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor={`catatan-${variant}`}
                className="mb-1 block text-xs font-medium text-[#475467]"
              >
                Catatan pesanan
              </label>
              <input
                id={`catatan-${variant}`}
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Mis. pisah topping, bawa pulang"
                className="h-10 w-full rounded-lg border border-[#E4E7EC] bg-[#F9FAFB] px-3 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>
          </div>
        )}
      </div>

      {/* Checkout Footer */}
      <div className="border-t border-[#E4E7EC] bg-[#FAFBFB] px-5 py-4 pb-safe rounded-b-xl">
        {/* Payment Method Segmented Control */}
        <div className="mb-3">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#EEF0F3] p-1">
            {PAYMENT_METHODS.map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setPaymentMethod(method)}
                className={`min-h-[38px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  paymentMethod === method
                    ? 'bg-white text-[#101828] shadow-xs'
                    : 'text-[#475467] hover:text-[#101828]'
                }`}
              >
                {method}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Rows */}
        <div className="space-y-1.5 text-sm">
          <div className="flex items-center justify-between text-[#475467]">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums">{formatRupiah(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex items-center justify-between text-[#0F766E]">
              <span>Diskon</span>
              <span className="font-mono tabular-nums">- {formatRupiah(discount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-[#E4E7EC] pt-2 text-base font-bold text-[#101828]">
            <span>Total</span>
            <span className="font-mono tabular-nums">{formatRupiah(total)}</span>
          </div>
        </div>

        {/* Cash Payment Input & Change Calculator */}
        {paymentMethod === 'Tunai' && cart.length > 0 && (
          <div className="mt-3 space-y-2 border-t border-[#E4E7EC] pt-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`uang-bayar-${variant}`}
                className="text-xs font-medium text-[#475467] whitespace-nowrap"
              >
                Uang diterima
              </label>
              <button
                type="button"
                onClick={() => setCashInput(String(total))}
                className="text-xs font-semibold text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
              >
                Uang pas
              </button>
            </div>
            <input
              id={`uang-bayar-${variant}`}
              type="text"
              inputMode="numeric"
              value={cashInput ? Number(cashInput).toLocaleString('id-ID') : ''}
              onChange={(e) => setCashInput(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="Masukkan nominal bayar"
              className="h-11 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 font-mono text-base font-semibold text-[#101828] tabular-nums placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            <div className="grid grid-cols-4 gap-1.5">
              {quickAmounts.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashInput(String(amt))}
                  className="min-h-[38px] rounded-lg border border-[#E4E7EC] bg-white px-1 font-mono text-xs font-medium text-[#344054] transition-colors hover:border-[#0F766E] hover:text-[#0F766E] tabular-nums whitespace-nowrap cursor-pointer"
                >
                  {amt / 1000}rb
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1 text-sm">
              <span className="font-medium text-[#475467]">
                {cashInput && changeAmount < 0 ? 'Kurang bayar' : 'Kembalian'}
              </span>
              <span
                className={`font-mono text-base font-bold tabular-nums ${
                  !cashInput
                    ? 'text-[#667085]'
                    : changeAmount < 0
                    ? 'text-[#DC2626]'
                    : 'text-[#0F766E]'
                }`}
              >
                {!cashInput
                  ? formatRupiah(0)
                  : changeAmount < 0
                  ? formatRupiah(Math.abs(changeAmount))
                  : formatRupiah(changeAmount)}
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canCheckout}
          className="mt-4 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0F766E] px-4 py-3 text-sm font-semibold text-white transition-all hover:bg-[#0D655E] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#98A2B3] whitespace-nowrap cursor-pointer"
        >
          {isSubmitting
            ? 'Menyimpan transaksi...'
            : cart.length === 0
            ? 'Pilih menu terlebih dahulu'
            : `Bayar ${formatRupiah(total)}`}
        </button>
      </div>
    </div>
  );
}
