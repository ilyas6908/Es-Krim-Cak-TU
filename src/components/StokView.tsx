import { useMemo, useState } from 'react';
import { Minus, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Product, ProductCategory, StockLog } from '../types/pos';
import { PRODUCT_CATEGORIES } from '../data/defaultProducts';
import { formatDateTimeID, formatRupiah } from '../lib/format';

interface StokViewProps {
  products: Product[];
  stockLogs: StockLog[];
  onAdjustStock: (productId: string, delta: number, note: string) => void;
  onSaveProduct: (product: Product, isNew: boolean) => void;
  onDeleteProduct: (productId: string) => void;
}

type StockFilter = 'semua' | 'menipis' | 'habis';

interface ProductFormState {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  price: string;
  costPrice: string;
  stock: string;
  minStock: string;
  unit: string;
  active: boolean;
}

const EMPTY_FORM: ProductFormState = {
  id: '',
  sku: '',
  name: '',
  category: 'Cup',
  price: '12000',
  costPrice: '',
  stock: '20',
  minStock: '5',
  unit: 'cup',
  active: true,
};

export function StokView({
  products,
  stockLogs,
  onAdjustStock,
  onSaveProduct,
  onDeleteProduct,
}: StokViewProps) {
  const [subTab, setSubTab] = useState<'produk' | 'log'>('produk');
  const [filter, setFilter] = useState<StockFilter>('semua');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const stats = useMemo(() => {
    const total = products.length;
    const out = products.filter((p) => p.stock <= 0).length;
    const low = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
    const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
    return { total, out, low, totalUnits };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      const matchFilter =
        filter === 'semua' ||
        (filter === 'habis' && p.stock <= 0) ||
        (filter === 'menipis' && p.stock > 0 && p.stock <= p.minStock);
      return matchSearch && matchFilter;
    });
  }, [products, search, filter]);

  function openCreateModal() {
    const nextNum = products.length + 1;
    setForm({
      ...EMPTY_FORM,
      id: `PRD-${String(nextNum).padStart(2, '0')}-${Math.floor(10 + Math.random() * 89)}`,
      sku: `MN-${String(nextNum).padStart(2, '0')}`,
    });
    setIsEditing(false);
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(product: Product) {
    setForm({
      id: product.id,
      sku: product.sku,
      name: product.name,
      category: product.category,
      price: String(product.price),
      costPrice: product.costPrice !== undefined ? String(product.costPrice) : '',
      stock: String(product.stock),
      minStock: String(product.minStock),
      unit: product.unit,
      active: product.active,
    });
    setIsEditing(true);
    setFormError('');
    setModalOpen(true);
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Nama produk wajib diisi.');
      return;
    }
    const price = Number(form.price);
    const costRaw = form.costPrice.trim();
    const costPrice = costRaw === '' ? undefined : Math.max(0, Math.round(Number(costRaw) || 0));
    const stock = Number(form.stock);
    const minStock = Number(form.minStock);
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Harga tidak valid.');
      return;
    }
    if (!Number.isFinite(stock) || stock < 0) {
      setFormError('Stok tidak boleh negatif.');
      return;
    }

    const existing = products.find((p) => p.id === form.id);
    onSaveProduct(
      {
        id: form.id,
        sku: form.sku.trim() || form.id,
        name: form.name.trim(),
        category: form.category,
        price: Math.round(price),
        costPrice,
        stock: Math.round(stock),
        minStock: Math.max(0, Math.round(Number.isFinite(minStock) ? minStock : 5)),
        unit: form.unit.trim() || 'pcs',
        active: form.active,
        image: existing?.image,
        accentBg: existing?.accentBg || '#EEF0F3',
        updatedAt: new Date().toISOString(),
      },
      !isEditing,
    );
    setModalOpen(false);
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:py-6">
      {/* Page Heading & Primary Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#101828]">
            Stok &amp; Produk
          </h1>
          <p className="mt-1 text-sm text-[#667085]">
            Kelola katalog es krim, restok cepat, dan pantau pemotongan otomatis.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Produk</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="mt-6 grid grid-cols-2 divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-[#667085]">Total Menu</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#101828] tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-[#667085]">Total Unit Stok</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#101828] tabular-nums">
            {stats.totalUnits}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-[#667085]">Stok Menipis</p>
          <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${stats.low > 0 ? 'text-[#B45309]' : 'text-[#101828]'}`}>
            {stats.low}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-[#667085]">Stok Habis</p>
          <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${stats.out > 0 ? 'text-[#DC2626]' : 'text-[#101828]'}`}>
            {stats.out}
          </p>
        </div>
      </div>

      {/* Sub-tab & Filter Toolbar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-lg bg-[#EEF0F3] p-1 self-start">
          <button
            type="button"
            onClick={() => setSubTab('produk')}
            className={`min-h-[36px] rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'produk' ? 'bg-white text-[#101828] shadow-xs' : 'text-[#475467] hover:text-[#101828]'
            }`}
          >
            Daftar Produk ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('log')}
            className={`min-h-[36px] rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'log' ? 'bg-white text-[#101828] shadow-xs' : 'text-[#475467] hover:text-[#101828]'
            }`}
          >
            Mutasi Stok ({stockLogs.length})
          </button>
        </div>

        {subTab === 'produk' && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-60">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari produk atau SKU..."
                className="h-10 w-full rounded-lg border border-[#E4E7EC] bg-white pl-9 pr-3 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>

            <div className="inline-flex rounded-lg bg-[#EEF0F3] p-1 self-start">
              {(
                [
                  { id: 'semua', label: 'Semua' },
                  { id: 'menipis', label: 'Menipis' },
                  { id: 'habis', label: 'Habis' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`min-h-[32px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    filter === item.id
                      ? 'bg-white text-[#101828] shadow-xs'
                      : 'text-[#475467] hover:text-[#101828]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      {subTab === 'produk' ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-[#E4E7EC] bg-white">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E7EC] bg-[#FAFBFB] text-xs font-semibold text-[#475467]">
                  <th className="px-5 py-3">Produk</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3 text-right">Harga</th>
                  <th className="px-4 py-3 text-right">Stok</th>
                  <th className="px-4 py-3 text-center">Atur Stok</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F3]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-sm text-[#667085]">
                      Tidak ada produk yang cocok dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const out = p.stock <= 0;
                    const low = p.stock > 0 && p.stock <= p.minStock;
                    return (
                      <tr key={p.id} className="transition-colors hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3">
                          <div className="font-semibold text-[#101828]">{p.name}</div>
                          <div className="mt-0.5 font-mono text-xs text-[#667085]">
                            {p.sku} · {p.unit}
                            {!p.active && <span className="ml-2 font-sans text-[#DC2626]">Nonaktif</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#475467]">{p.category}</td>
                        <td className="px-4 py-3 text-right font-mono font-medium text-[#101828] tabular-nums whitespace-nowrap">
                          <div>{formatRupiah(p.price)}</div>
                          {p.costPrice !== undefined && p.costPrice > 0 && (
                            <div className="mt-0.5 text-[10px] font-normal text-[#667085]">
                              HPP {formatRupiah(p.costPrice)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <span
                            className={`font-mono font-bold tabular-nums ${
                              out ? 'text-[#DC2626]' : low ? 'text-[#B45309]' : 'text-[#101828]'
                            }`}
                          >
                            {p.stock}
                          </span>
                          <span className="ml-1.5 text-xs text-[#667085]">
                            {out ? 'Habis' : low ? 'Menipis' : `/ min ${p.minStock}`}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onAdjustStock(p.id, -1, 'Koreksi -1 manual')}
                              disabled={p.stock <= 0}
                              aria-label={`Kurangi stok ${p.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-[#344054] hover:bg-[#F6F7F9] disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustStock(p.id, 1, 'Restok +1 manual')}
                              aria-label={`Tambah stok ${p.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustStock(p.id, 10, 'Restok cepat +10')}
                              className="inline-flex h-8 items-center rounded-lg border border-[#E4E7EC] bg-white px-2.5 font-mono text-xs font-semibold text-[#0F766E] hover:border-[#0F766E] hover:bg-[#EBF7F5] tabular-nums cursor-pointer"
                            >
                              +10
                            </button>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              aria-label={`Edit ${p.name}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#475467] hover:bg-[#EEF0F3] hover:text-[#101828] cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              aria-label={`Hapus ${p.name}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#667085] hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-[#EEF0F3] md:hidden">
            {filtered.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-[#667085]">
                Tidak ada produk yang cocok.
              </div>
            ) : (
              filtered.map((p) => {
                const out = p.stock <= 0;
                const low = p.stock > 0 && p.stock <= p.minStock;
                return (
                  <div key={p.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#101828]">{p.name}</p>
                        <p className="mt-0.5 text-xs text-[#667085]">
                          {p.category} · <span className="font-mono">{p.sku}</span> ·{' '}
                          <span className="font-mono text-[#101828]">{formatRupiah(p.price)}</span>
                          {p.costPrice !== undefined && p.costPrice > 0 && (
                            <span className="ml-1 font-mono text-[11px] text-[#667085]">
                              (HPP {formatRupiah(p.costPrice)})
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`font-mono text-lg font-bold tabular-nums leading-none ${
                            out ? 'text-[#DC2626]' : low ? 'text-[#B45309]' : 'text-[#101828]'
                          }`}
                        >
                          {p.stock}
                        </p>
                        <p className="mt-1 text-[11px] text-[#667085]">
                          {out ? 'Habis' : low ? 'Menipis' : p.unit}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAdjustStock(p.id, -1, 'Koreksi -1 manual')}
                          disabled={p.stock <= 0}
                          aria-label={`Kurangi stok ${p.name}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-[#344054] disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustStock(p.id, 1, 'Restok +1 manual')}
                          aria-label={`Tambah stok ${p.name}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-[#344054] cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustStock(p.id, 10, 'Restok cepat +10')}
                          className="inline-flex h-10 items-center rounded-lg border border-[#E4E7EC] bg-white px-3 font-mono text-xs font-semibold text-[#0F766E] cursor-pointer"
                        >
                          +10
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="inline-flex h-10 items-center rounded-lg px-3 text-xs font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          aria-label={`Hapus ${p.name}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#667085] hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-[#E4E7EC] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E7EC] bg-[#FAFBFB] text-xs font-semibold text-[#475467]">
                  <th className="px-5 py-3">Waktu</th>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3 text-right">Perubahan</th>
                  <th className="px-4 py-3 text-right">Stok Akhir</th>
                  <th className="px-5 py-3">Referensi / Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F3]">
                {stockLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-sm text-[#667085]">
                      Belum ada mutasi stok. Setiap penjualan dan restok akan tercatat di sini.
                    </td>
                  </tr>
                ) : (
                  stockLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-5 py-3 font-mono text-xs text-[#667085] whitespace-nowrap">
                        {formatDateTimeID(log.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#101828] whitespace-nowrap">
                        {log.productName}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475467] whitespace-nowrap">
                        {log.type}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          log.delta < 0 ? 'text-[#DC2626]' : 'text-[#0F766E]'
                        }`}
                      >
                        {log.delta > 0 ? `+${log.delta}` : log.delta}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[#101828] tabular-nums whitespace-nowrap">
                        {log.stockAfter}
                      </td>
                      <td className="px-5 py-3 text-xs text-[#667085]">
                        <span className="font-mono text-[#475467]">{log.reference}</span>
                        {log.note ? ` · ${log.note}` : ''}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleFormSubmit}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-[#101828]">
                {isEditing ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup form"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#475467] hover:bg-[#F6F7F9] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 px-5 py-4">
              {formError && (
                <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
                  {formError}
                </p>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-[#475467]">Nama Produk</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Mis. Cup Durian Medan"
                  className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475467]">SKU</label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475467]">Kategori</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as ProductCategory })}
                    className="h-11 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475467]">Harga Jual (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-sm text-[#101828] tabular-nums focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475467]">Modal / HPP (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.costPrice}
                    onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                    placeholder="Opsional"
                    className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-sm text-[#101828] tabular-nums placeholder:font-sans placeholder:text-xs placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475467]">Stok Awal</label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-sm text-[#101828] tabular-nums focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475467]">Batas Min.</label>
                  <input
                    type="number"
                    min={0}
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                    className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-sm text-[#101828] tabular-nums focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475467]">Satuan</label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="cup / cone / porsi"
                    className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
                <label className="flex h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-[#E4E7EC] px-3 text-sm text-[#344054]">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#0F766E]"
                  />
                  <span>Tampilkan di kasir</span>
                </label>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-[#E4E7EC] bg-[#FAFBFB] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[42px] rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white hover:bg-[#0D655E] cursor-pointer"
              >
                Simpan Produk
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl border border-[#E4E7EC] bg-white p-5 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-[#101828]">Hapus produk?</h3>
            <p className="mt-1.5 text-sm text-[#475467]">
              Produk <span className="font-semibold text-[#101828]">{deleteTarget.name}</span> akan
              dihapus dari katalog kasir.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[42px] rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProduct(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="min-h-[42px] rounded-xl bg-[#DC2626] px-4 text-sm font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
