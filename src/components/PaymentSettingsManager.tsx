import { ChangeEvent, useRef, useState } from 'react';
import {
  Check,
  CreditCard,
  ImagePlus,
  QrCode,
  Save,
  Trash2,
} from 'lucide-react';
import { StoreSettings } from '../types/pos';
import { isValidQrisPayload } from '../lib/qris';

interface PaymentSettingsManagerProps {
  settings: StoreSettings;
  onSaveSettings: (next: StoreSettings) => void;
  onNotify?: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

const BANK_PRESETS = ['BCA', 'BRI', 'Mandiri', 'BNI', 'BSI', 'GoPay', 'OVO', 'DANA', 'ShopeePay'];

function compressImageToDataUrl(file: File, maxDimension = 840): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Gagal memproses gambar.'));
          return;
        }
        // White background preserves QR contrast even for transparent PNGs
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PaymentSettingsManager({
  settings,
  onSaveSettings,
  onNotify,
}: PaymentSettingsManagerProps) {
  const [qrisMerchantName, setQrisMerchantName] = useState(
    settings.qrisMerchantName || settings.storeName || '',
  );
  const [qrisNmid, setQrisNmid] = useState(settings.qrisNmid || '');
  const [qrisStaticPayload, setQrisStaticPayload] = useState(settings.qrisStaticPayload || '');
  const [qrisImageDataUrl, setQrisImageDataUrl] = useState(settings.qrisImageDataUrl || '');
  const [qrisSaved, setQrisSaved] = useState(false);

  const trimmedPayload = qrisStaticPayload.trim();
  const payloadValid = trimmedPayload.length > 0 && isValidQrisPayload(trimmedPayload);

  const [bankName, setBankName] = useState(settings.bankName || '');
  const [bankAccountNumber, setBankAccountNumber] = useState(settings.bankAccountNumber || '');
  const [bankAccountHolder, setBankAccountHolder] = useState(
    settings.bankAccountHolder || settings.storeName || '',
  );
  const [bankSaved, setBankSaved] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify?.('Pilih file gambar (JPG, PNG, atau WebP).', 'error');
      return;
    }
    setIsProcessingImage(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setQrisImageDataUrl(dataUrl);
      onNotify?.('Foto QRIS siap. Klik "Simpan QRIS" untuk menyimpan.', 'info');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Gagal memproses foto QRIS.',
        'error',
      );
    } finally {
      setIsProcessingImage(false);
    }
  }

  function handleSaveQris() {
    if (trimmedPayload && !payloadValid) {
      onNotify?.(
        'Format payload QRIS statis belum valid (harus diawali 000201 dan memiliki CRC).',
        'error',
      );
      return;
    }
    onSaveSettings({
      ...settings,
      qrisMerchantName: qrisMerchantName.trim(),
      qrisNmid: qrisNmid.trim().toUpperCase(),
      qrisStaticPayload: trimmedPayload,
      qrisImageDataUrl,
    });
    setQrisNmid((prev) => prev.trim().toUpperCase());
    setQrisSaved(true);
    onNotify?.(
      trimmedPayload
        ? 'QRIS Dinamis otomatis berhasil diaktifkan & disimpan.'
        : 'Pengaturan QRIS berhasil disimpan.',
      'success',
    );
    window.setTimeout(() => setQrisSaved(false), 2000);
  }

  function handleClearQrisImage() {
    setQrisImageDataUrl('');
    onNotify?.('Foto QRIS dihapus dari pratinjau. Klik "Simpan QRIS" untuk menerapkan.', 'info');
  }

  function handleSaveBank() {
    onSaveSettings({
      ...settings,
      bankName: bankName.trim(),
      bankAccountNumber: bankAccountNumber.trim(),
      bankAccountHolder: bankAccountHolder.trim(),
    });
    setBankSaved(true);
    onNotify?.('Rekening Transfer / E-Wallet berhasil disimpan.', 'success');
    window.setTimeout(() => setBankSaved(false), 2000);
  }

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* QRIS Settings Card */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 lg:col-span-6">
        <div className="flex items-start gap-3">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF7F5] text-[#0F766E]">
            <QrCode className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#101828]">
              Pengaturan QRIS Toko
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#667085]">
              Isi nama merchant, nomor NMID, dan unggah foto kode QRIS resmi toko agar otomatis
              tampil saat kasir memilih metode <strong>QRIS</strong>.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="qris-merchant"
              className="mb-1.5 block text-xs font-semibold text-[#344054]"
            >
              Nama Merchant QRIS
            </label>
            <input
              id="qris-merchant"
              type="text"
              value={qrisMerchantName}
              onChange={(e) => setQrisMerchantName(e.target.value)}
              placeholder="Contoh: ES KRIM CAK TU"
              className="h-11 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>

          <div>
            <label
              htmlFor="qris-nmid"
              className="mb-1.5 block text-xs font-semibold text-[#344054]"
            >
              Nomor / NMID QRIS
            </label>
            <input
              id="qris-nmid"
              type="text"
              value={qrisNmid}
              onChange={(e) => setQrisNmid(e.target.value)}
              placeholder="Contoh: ID1020304050607"
              className="h-11 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 font-mono text-sm text-[#101828] placeholder:font-sans placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            <p className="mt-1 text-[11px] text-[#667085]">
              Tertera di bawah kode QRIS dari penyedia Anda (bank, GoPay Merchant, ShopeePay, OVO,
              DANA, atau LinkAja).
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="qris-payload"
                className="block text-xs font-semibold text-[#344054]"
              >
                Payload QRIS Statis (Opsional · QRIS Dinamis)
              </label>
              {trimmedPayload && (
                <span
                  className={`text-[11px] font-semibold ${
                    payloadValid ? 'text-[#0F766E]' : 'text-[#DC2626]'
                  }`}
                >
                  {payloadValid ? 'Valid · Dinamis aktif' : 'Format belum valid'}
                </span>
              )}
            </div>
            <textarea
              id="qris-payload"
              rows={3}
              value={qrisStaticPayload}
              onChange={(e) => setQrisStaticPayload(e.target.value)}
              placeholder="Tempel teks hasil scan QRIS Anda (diawali 000201...)"
              className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 font-mono text-[11px] leading-relaxed text-[#101828] placeholder:font-sans placeholder:text-xs placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            <p className="mt-1 text-[11px] text-[#667085]">
              Jika diisi, aplikasi otomatis mengubah QRIS statis menjadi{' '}
              <strong>QRIS Dinamis dengan nominal tagihan pas</strong> setiap kali transaksi.
            </p>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#344054]">
              Foto / Gambar Kode QRIS
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />

            {qrisImageDataUrl ? (
              <div className="rounded-xl border border-[#E4E7EC] bg-[#FAFBFB] p-3">
                <div className="mx-auto max-w-[220px] overflow-hidden rounded-lg border border-[#E4E7EC] bg-white p-2">
                  <img
                    src={qrisImageDataUrl}
                    alt="Pratinjau kode QRIS toko"
                    className="h-auto w-full object-contain"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessingImage}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
                  >
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ganti Foto QRIS</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearQrisImage}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessingImage}
                className="flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#D0D5DD] bg-[#FAFBFB] px-4 py-5 text-center transition-colors hover:border-[#0F766E] hover:bg-[#EBF7F5]/40 cursor-pointer"
              >
                <ImagePlus className="h-6 w-6 text-[#0F766E]" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#101828]">
                  {isProcessingImage ? 'Memproses gambar...' : 'Unggah Foto Kode QRIS'}
                </span>
                <span className="text-[11px] text-[#667085]">
                  JPG, PNG, atau WebP · otomatis dikompres agar ringan
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleSaveQris}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] cursor-pointer"
          >
            {qrisSaved ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>QRIS Tersimpan</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Simpan Pengaturan QRIS</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Bank Transfer / E-Wallet Settings Card */}
      <section className="flex flex-col gap-6 lg:col-span-6">
        <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
          <div className="flex items-start gap-3">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF0F3] text-[#344054]">
              <CreditCard className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-[#101828]">
                Rekening Transfer Bank / E-Wallet
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#667085]">
                Tampil otomatis saat kasir memilih metode <strong>Transfer</strong> dan dicantumkan
                di struk transaksi.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="bank-name"
                className="mb-1.5 block text-xs font-semibold text-[#344054]"
              >
                Nama Bank / E-Wallet
              </label>
              <input
                id="bank-name"
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="Contoh: BCA / BRI / GoPay"
                className="h-11 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {BANK_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBankName(preset)}
                    className={`min-h-[30px] rounded-lg border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      bankName.toLowerCase() === preset.toLowerCase()
                        ? 'border-[#0F766E] bg-[#EBF7F5] text-[#0F766E]'
                        : 'border-[#E4E7EC] bg-white text-[#475467] hover:bg-[#F6F7F9]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="bank-number"
                className="mb-1.5 block text-xs font-semibold text-[#344054]"
              >
                Nomor Rekening / Nomor E-Wallet
              </label>
              <input
                id="bank-number"
                type="text"
                inputMode="numeric"
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                placeholder="Contoh: 1234567890"
                className="h-11 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 font-mono text-sm font-semibold text-[#101828] tabular-nums placeholder:font-sans placeholder:font-normal placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>

            <div>
              <label
                htmlFor="bank-holder"
                className="mb-1.5 block text-xs font-semibold text-[#344054]"
              >
                Atas Nama Pemilik Rekening
              </label>
              <input
                id="bank-holder"
                type="text"
                value={bankAccountHolder}
                onChange={(e) => setBankAccountHolder(e.target.value)}
                placeholder="Contoh: Ilyas Auliya Alqarany"
                className="h-11 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveBank}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#101828] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1D2939] cursor-pointer"
            >
              {bankSaved ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Rekening Tersimpan</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Simpan Rekening Transfer</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Helpful Info Card */}
        <div className="rounded-xl border border-[#E4E7EC] bg-[#FAFBFB] p-5">
          <h3 className="font-display text-sm font-semibold text-[#101828]">
            Catatan Keamanan &amp; Penyimpanan
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475467]">
            Data QRIS dan nomor rekening disimpan lokal di perangkat ini sehingga langsung bisa
            dibuka meski internet sedang lemah. Jika ingin verifikasi pembayaran{' '}
            <strong>Lunas otomatis</strong> tanpa cek mutasi manual, Anda dapat menambahkan payment
            gateway resmi seperti Midtrans atau Xendit pada tahap pengembangan berikutnya.
          </p>
        </div>
      </section>
    </div>
  );
}
