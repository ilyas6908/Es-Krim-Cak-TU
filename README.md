# Es Krim Cak TU — Web App Kasir, Stok & Laporan

Aplikasi Point of Sale (POS) responsif dan **installable PWA** untuk **Es Krim Cak TU** dengan sinkronisasi Google Sheets via Google Apps Script.

## Fitur Utama

- **Kasir (POS)**: Keranjang belanja, pemilihan metode bayar (Tunai, QRIS, Transfer), tombol nominal cepat, kalkulator kembalian otomatis, potong stok otomatis, cetak struk 80mm, dan kartu perayaan konfeti saat transaksi berhasil.
- **Hero Banner Typing Effect**: Banner gelap modern dengan teks fitur mengetik otomatis dan kursor berkedip.
- **Stok & Produk**: Kelola katalog menu, restok cepat, batas stok minimum, dan riwayat mutasi stok otomatis.
- **Laporan Harian & Bulanan**: Ringkasan total pendapatan hari ini, progres target harian, produk terlaris hari ini, grafik per jam/per hari, rincian pembayaran & kategori, serta ekspor CSV.
- **Kalender 1 Bulan & Agenda**: Klik tanggal untuk menambah jadwal pesanan acara/restok/promo yang langsung terhubung ke tombol WhatsApp melayang.
- **Floating WhatsApp CTA (Draggable)**: Ikon lingkaran hijau WhatsApp yang bisa digeser bebas dengan gelembung sapaan interaktif dan auto-simpan posisi.
- **PWA Multi-Device**: Dapat diinstal di HP Android, iPhone (iOS), iPad, tablet, PC, dan laptop.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Untuk build produksi:

```bash
npm run build
```

## Menghubungkan ke Google Sheets

1. Buat Google Spreadsheet baru.
2. Buka **Ekstensi → Apps Script**.
3. Buat file `setup.gs` dan `code.gs` lalu salin isi dari folder `apps-script/`.
4. Jalankan fungsi `setupSpreadsheet()` sekali di toolbar Apps Script.
5. Klik **Terapkan → Deployment baru → Aplikasi web** (Jalankan sebagai: *Saya*, Akses: *Siapa saja*).
6. Tempel URL `/exec` ke tab **Pengaturan → Sheets & Struk** di dalam aplikasi.

## Deploy ke Vercel

1. Push repository ini ke GitHub (atau unggah hasil ekstrak `.zip`).
2. Masuk ke [vercel.com](https://vercel.com), klik **Add New → Project**.
3. Pilih repository GitHub **Es Krim Cak TU**, biarkan pengaturan Vite default (`npm run build`, output `dist`), lalu klik **Deploy**.
4. File `vercel.json` sudah disertakan agar routing SPA dan service worker PWA berjalan lancar.

## Deploy ke GitHub Pages

Repository ini sudah dilengkapi workflow otomatis `.github/workflows/deploy.yml` dan konfigurasi path relatif (`base: './'`) agar tidak tampil blank putih di GitHub Pages.

1. Push kode terbaru ke branch **`main`** di GitHub.
2. Di halaman repository GitHub, buka **Settings → Pages**.
3. Pada **Build and deployment → Source**, pilih **GitHub Actions** (jangan pilih *Deploy from a branch*, karena browser tidak bisa membaca file `src/main.tsx` secara langsung tanpa proses build).
4. Tunggu workflow **Deploy to GitHub Pages** di tab **Actions** selesai hijau, lalu buka URL GitHub Pages Anda.

