import { useMemo, useState } from 'react';
import { Search, ShoppingBag, X } from 'lucide-react';
import {
  CardSize,
  CartItem,
  LayoutDensity,
  PaymentMethod,
  Product,
  ProductCategory,
} from '../types/pos';
import { PRODUCT_CATEGORIES } from '../data/defaultProducts';
import { formatRupiah } from '../lib/format';
import { ProductVisual } from './ProductVisual';
import { CartPanel } from './CartPanel';
import { HeroTypingBanner } from './HeroTypingBanner';
import { QuickStatsStrip } from './QuickStatsStrip';
import { AppTheme, ThemeToggleCard } from './ThemeToggle';
import { StoreSettings, Transaction } from '../types/pos';

interface KasirViewProps {
  products: Product[];
  transactions: Transaction[];
  settings: StoreSettings;
  cart: CartItem[];
  onAddToCart: (product: Product) => void;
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
  isSubmitting: boolean;
  density: LayoutDensity;
  cardSize: CardSize;
  storeName: string;
  storeAddress: string;
  showInstallButton: boolean;
  onInstallClick: () => void;
  onOpenAgenda: () => void;
  onOpenLaporan: () => void;
  onOpenStok: () => void;
  onOpenMap: () => void;
  onOpenPaymentSettings: () => void;
  onNotify?: (text: string, tone?: 'success' | 'info' | 'error') => void;
  theme: AppTheme;
  onToggleTheme: () => void;
}

export function KasirView({
  products,
  transactions,
  settings,
  cart,
  onAddToCart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onCheckout,
  isSubmitting,
  density,
  cardSize,
  storeName,
  storeAddress,
  showInstallButton,
  onInstallClick,
  onOpenAgenda,
  onOpenLaporan,
  onOpenStok,
  onOpenMap,
  onOpenPaymentSettings,
  onNotify,
  theme,
  onToggleTheme,
}: KasirViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | ProductCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const activeProducts = useMemo(() => products.filter((p) => p.active !== false), [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const matchCat = selectedCategory === 'Semua' || p.category === selectedCategory;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [activeProducts, selectedCategory, searchQuery]);

  const cartQtyMap = useMemo(() => {
    const map: Record<string, number> = {};
    cart.forEach((item) => {
      map[item.productId] = item.qty;
    });
    return map;
  }, [cart]);

  const cartTotalItems = useMemo(() => cart.reduce((sum, i) => sum + i.qty, 0), [cart]);
  const cartTotalAmount = useMemo(() => cart.reduce((sum, i) => sum + i.price * i.qty, 0), [cart]);

  const containerPadding =
    density === 'compact'
      ? 'px-3 py-3 sm:px-4'
      : density === 'spacious'
      ? 'px-5 py-6 sm:px-8'
      : 'px-4 py-4 sm:px-6 lg:py-6';

  const gridGap =
    density === 'compact' ? 'gap-2.5' : density === 'spacious' ? 'gap-5' : 'gap-3 sm:gap-4';

  const gridCols =
    cardSize === 'small'
      ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5'
      : cardSize === 'large'
      ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
      : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4';

  const cardPad =
    density === 'compact' ? 'p-2.5' : density === 'spacious' ? 'p-4' : 'p-3 sm:p-3.5';

  return (
    <div className={`mx-auto max-w-[1440px] ${containerPadding}`}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_370px] xl:grid-cols-[minmax(0,1fr)_390px]">
        {/* Left: Catalog */}
        <section className="min-w-0">
          <HeroTypingBanner
            storeName={storeName}
            storeAddress={storeAddress}
            showInstallButton={showInstallButton}
            onInstallClick={onInstallClick}
            onOpenAgenda={onOpenAgenda}
            onOpenLaporan={onOpenLaporan}
            onOpenMap={onOpenMap}
          />
          <ThemeToggleCard theme={theme} onToggle={onToggleTheme} />
          <QuickStatsStrip
            products={products}
            transactions={transactions}
            onOpenStok={onOpenStok}
            onOpenLaporan={onOpenLaporan}
          />
          {/* Search & Category Toolbar */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari es krim atau SKU..."
                aria-label="Cari produk es krim"
                className="h-11 w-full rounded-xl border border-[#E4E7EC] bg-white pl-9 pr-9 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#667085] hover:bg-[#F6F7F9] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#EEF0F3] p-1">
              {(['Semua', ...PRODUCT_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-white text-[#101828] shadow-xs'
                      : 'text-[#475467] hover:text-[#101828]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-xl border border-[#E4E7EC] bg-white px-6 py-16 text-center">
              <p className="text-sm font-semibold text-[#101828]">Produk tidak ditemukan</p>
              <p className="mt-1 text-xs text-[#667085]">
                Coba ubah kata kunci pencarian atau pilih kategori lain.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Semua');
                }}
                className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-[#E4E7EC] bg-white px-4 text-xs font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
              >
                Reset filter
              </button>
            </div>
          ) : (
            <div className={`grid ${gridCols} ${gridGap}`}>
              {filteredProducts.map((product) => {
                const inCart = cartQtyMap[product.id] || 0;
                const remaining = Math.max(0, product.stock - inCart);
                const outOfStock = product.stock <= 0;
                const isLow = product.stock > 0 && product.stock <= product.minStock;
                const disabled = outOfStock || remaining <= 0;

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => onAddToCart(product)}
                    disabled={disabled}
                    className={`group flex flex-col overflow-hidden rounded-xl border bg-white text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                      inCart > 0
                        ? 'border-[#0F766E]'
                        : 'border-[#E4E7EC] hover:border-[#D0D5DD]'
                    } ${
                      disabled
                        ? 'cursor-not-allowed opacity-60'
                        : 'cursor-pointer active:scale-[0.985]'
                    }`}
                  >
                    <ProductVisual product={product} className="aspect-[4/3] w-full" />

                    <div className={`flex flex-1 flex-col justify-between ${cardPad}`}>
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#667085]">
                          <span className="truncate">{product.category}</span>
                          {inCart > 0 && (
                            <span className="font-mono font-semibold text-[#0F766E] tabular-nums whitespace-nowrap shrink-0">
                              {inCart} di keranjang
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-[#101828]">
                          {product.name}
                        </h3>
                      </div>

                      <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-[#F2F4F7] pt-2.5">
                        <span className="font-mono text-sm font-bold text-[#101828] tabular-nums whitespace-nowrap">
                          {formatRupiah(product.price)}
                        </span>
                        <span
                          className={`text-xs font-medium tabular-nums whitespace-nowrap shrink-0 ${
                            outOfStock
                              ? 'text-[#DC2626]'
                              : isLow
                              ? 'text-[#B45309]'
                              : 'text-[#667085]'
                          }`}
                        >
                          {outOfStock ? 'Habis' : `Stok ${product.stock}`}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Desktop Persistent Cart */}
        <aside className="hidden lg:block">
          <div className="sticky top-[80px] h-[calc(100vh-104px)]">
            <CartPanel
              cart={cart}
              products={products}
              settings={settings}
              onUpdateQty={onUpdateQty}
              onRemoveItem={onRemoveItem}
              onClearCart={onClearCart}
              onCheckout={onCheckout}
              isSubmitting={isSubmitting}
              onOpenPaymentSettings={onOpenPaymentSettings}
              onNotify={onNotify}
              variant="sidebar"
            />
          </div>
        </aside>
      </div>

      {/* Mobile Floating Cart Trigger (compact, stays above bottom nav) */}
      {cartTotalItems > 0 && !mobileCartOpen && (
        <div className="fixed bottom-[70px] left-4 right-4 z-30 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="flex min-h-[48px] w-full items-center justify-between rounded-xl bg-[#0F766E] px-4 text-white shadow-lg shadow-[#0F766E]/20 active:scale-[0.99] transition-transform cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="tabular-nums">{cartTotalItems} item</span>
            </span>
            <span className="font-mono text-sm font-bold tabular-nums">
              Lihat · {formatRupiah(cartTotalAmount)}
            </span>
          </button>
        </div>
      )}

      {/* Mobile Bottom Sheet Cart */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden">
          <div
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setMobileCartOpen(false)}
          />
          <div className="relative z-10 max-h-[88vh] overflow-hidden rounded-t-3xl bg-white shadow-2xl">
            <div className="flex justify-center pt-2.5 pb-1">
              <span className="h-1 w-10 rounded-full bg-[#D0D5DD]" aria-hidden="true" />
            </div>
            <div className="h-[calc(88vh-20px)]">
              <CartPanel
                cart={cart}
                products={products}
                settings={settings}
                onUpdateQty={onUpdateQty}
                onRemoveItem={onRemoveItem}
                onClearCart={onClearCart}
                onCheckout={(payload) => {
                  onCheckout(payload);
                  setMobileCartOpen(false);
                }}
                isSubmitting={isSubmitting}
                onCloseMobile={() => setMobileCartOpen(false)}
                onOpenPaymentSettings={() => {
                  setMobileCartOpen(false);
                  onOpenPaymentSettings();
                }}
                onNotify={onNotify}
                variant="sheet"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
