import { useMemo, useRef, useState } from 'react';
import { ImagePlus, Link2, RotateCcw, Search, Trash2, Upload, X } from 'lucide-react';
import { Product } from '../types/pos';
import { DEFAULT_IMAGE_BY_ID } from '../data/defaultProducts';
import { formatRupiah } from '../lib/format';
import { ProductVisual } from './ProductVisual';

interface ProductPhotoManagerProps {
  products: Product[];
  onUpdateProductImage: (productId: string, nextImage: string | undefined) => void;
}

function compressImageToDataUrl(file: File, maxWidth = 640, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        try {
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          reject(new Error('Gagal mengompres gambar.'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('./src/assets/') ||
    trimmed.startsWith('./assets/')
  ) {
    return true;
  }
  if (trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function ProductPhotoManager({
  products,
  onUpdateProductImage,
}: ProductPhotoManagerProps) {
  const [search, setSearch] = useState('');
  const [activeUrlProduct, setActiveUrlProduct] = useState<Product | null>(null);
  const [urlDraft, setUrlDraft] = useState('');
  const [urlError, setUrlError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [pendingUploadId, setPendingUploadId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }, [products, search]);

  const photoStats = useMemo(() => {
    const withPhoto = products.filter((p) => {
      const src = p.image !== undefined ? p.image : DEFAULT_IMAGE_BY_ID[p.id];
      return Boolean(src);
    }).length;
    return { withPhoto, total: products.length };
  }, [products]);

  function openFilePicker(productId: string) {
    setUploadError('');
    setPendingUploadId(productId);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const targetId = pendingUploadId;
    setPendingUploadId(null);
    if (!file || !targetId) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Ukuran file maksimal 10 MB.');
      return;
    }

    try {
      setBusyProductId(targetId);
      setUploadError('');
      const compressed = await compressImageToDataUrl(file);
      onUpdateProductImage(targetId, compressed);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      setBusyProductId(null);
    }
  }

  function openUrlModal(product: Product) {
    const currentSrc =
      product.image !== undefined ? product.image : DEFAULT_IMAGE_BY_ID[product.id] || '';
    setActiveUrlProduct(product);
    setUrlDraft(currentSrc.startsWith('data:image/') ? '' : currentSrc);
    setUrlError('');
  }

  function handleSaveUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!activeUrlProduct) return;
    if (!isValidImageUrl(urlDraft)) {
      setUrlError('Masukkan URL gambar yang valid (diawali https:// atau http://).');
      return;
    }
    onUpdateProductImage(activeUrlProduct.id, urlDraft.trim());
    setActiveUrlProduct(null);
  }

  return (
    <div className="mt-6 space-y-5">
      {/* Hidden shared file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
        aria-hidden="true"
      />

      {/* Top toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E4E7EC] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-[#101828]">
            Kelola Foto Produk
          </h2>
          <p className="mt-0.5 text-xs text-[#667085] tabular-nums">
            {photoStats.withPhoto} dari {photoStats.total} produk memiliki foto · Foto unggahan
            dikompres otomatis agar ringan dan tersimpan di perangkat ini.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari produk..."
            aria-label="Cari produk untuk atur foto"
            className="h-10 w-full rounded-lg border border-[#E4E7EC] bg-[#F9FAFB] pl-9 pr-3 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
          />
        </div>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C]"
        >
          {uploadError}
        </div>
      )}

      {/* Product photo grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E4E7EC] bg-white px-6 py-12 text-center text-sm text-[#667085]">
          Tidak ada produk yang cocok dengan pencarian.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => {
            const defaultSrc = DEFAULT_IMAGE_BY_ID[product.id];
            const effectiveSrc = product.image !== undefined ? product.image : defaultSrc;
            const hasPhoto = Boolean(effectiveSrc);
            const isCustom = Boolean(product.image && product.image !== defaultSrc);
            const isBusy = busyProductId === product.id;

            return (
              <div
                key={product.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#E4E7EC] bg-white"
              >
                <ProductVisual product={product} className="aspect-[4/3] w-full" />

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#667085]">
                      <span>{product.category}</span>
                      <span className="font-mono tabular-nums">{formatRupiah(product.price)}</span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-semibold text-[#101828]">
                      {product.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#667085]">
                      {hasPhoto
                        ? isCustom
                          ? 'Foto kustom'
                          : 'Foto bawaan'
                        : 'Belum ada foto'}
                    </p>
                  </div>

                  <div className="mt-3.5 space-y-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openFilePicker(product.id)}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#0F766E] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0D655E] disabled:opacity-55 whitespace-nowrap cursor-pointer"
                      >
                        {hasPhoto ? (
                          <>
                            <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{isBusy ? 'Proses...' : 'Ubah Foto'}</span>
                          </>
                        ) : (
                          <>
                            <ImagePlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{isBusy ? 'Proses...' : 'Tambah Foto'}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openUrlModal(product)}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 text-xs font-semibold text-[#344054] transition-colors hover:bg-[#F6F7F9] whitespace-nowrap cursor-pointer"
                      >
                        <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Pakai URL</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {hasPhoto ? (
                        <button
                          type="button"
                          onClick={() => onUpdateProductImage(product.id, '')}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] whitespace-nowrap cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hapus Foto</span>
                        </button>
                      ) : (
                        <span />
                      )}

                      {defaultSrc && product.image !== undefined && product.image !== defaultSrc && (
                        <button
                          type="button"
                          onClick={() => onUpdateProductImage(product.id, undefined)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#475467] hover:bg-[#F6F7F9] whitespace-nowrap cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Bawaan</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* URL Input Modal */}
      {activeUrlProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleSaveUrl}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-4">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold text-[#101828]">
                  URL Foto Produk
                </h3>
                <p className="truncate text-xs text-[#667085]">{activeUrlProduct.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveUrlProduct(null)}
                aria-label="Tutup form URL foto"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#475467] hover:bg-[#F6F7F9] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 px-5 py-4">
              {urlError && (
                <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
                  {urlError}
                </p>
              )}
              <div>
                <label htmlFor="product-photo-url" className="mb-1 block text-xs font-medium text-[#475467]">
                  Tempel link gambar (JPG / PNG / WebP)
                </label>
                <input
                  id="product-photo-url"
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="https://contoh.com/foto-eskrim.jpg"
                  className="h-11 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-xs text-[#101828] placeholder:font-sans placeholder:text-sm placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
              {urlDraft && isValidImageUrl(urlDraft) && (
                <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-[#F9FAFB]">
                  <img
                    src={urlDraft}
                    alt={`Pratinjau ${activeUrlProduct.name}`}
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E4E7EC] bg-[#FAFBFB] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setActiveUrlProduct(null)}
                className="min-h-[42px] rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-semibold text-[#344054] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white hover:bg-[#0D655E] cursor-pointer"
              >
                Simpan Foto
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
