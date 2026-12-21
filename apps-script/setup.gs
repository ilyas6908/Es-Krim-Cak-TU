/**
 * ============================================================
 * SETUP.GS — Es Krim Cak TU (Inisialisasi Google Sheets)
 * ============================================================
 * Cara pakai:
 * 1. Buat Google Spreadsheet baru.
 * 2. Klik menu Ekstensi > Apps Script.
 * 3. Buat file bernama "setup.gs" dan tempel seluruh kode ini.
 * 4. Buat file bernama "code.gs" dan tempel isi file code.gs.
 * 5. Pilih fungsi "setupSpreadsheet" di toolbar atas, lalu klik Jalankan (Run).
 * 6. Berikan izin akses Google Sheets saat diminta.
 */

var SHEET_NAMES = {
  PRODUK: 'Produk',
  TRANSAKSI: 'Transaksi',
  DETAIL: 'Detail_Transaksi',
  LOG_STOK: 'Log_Stok',
  PENGATURAN: 'Pengaturan',
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Es Krim Cak TU')
    .addItem('Jalankan Setup Awal Sheet', 'setupSpreadsheet')
    .addItem('Isi Ulang Contoh Produk', 'seedSampleProductsIfEmpty')
    .addToUi();
}

function setupSpreadsheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  ensureSheet_(ss, SHEET_NAMES.PRODUK, [
    'ID',
    'SKU',
    'Nama',
    'Kategori',
    'Harga',
    'Stok',
    'Stok_Min',
    'Satuan',
    'Aktif',
    'Diperbarui',
  ]);

  ensureSheet_(ss, SHEET_NAMES.TRANSAKSI, [
    'ID_Transaksi',
    'Tanggal_ISO',
    'Tanggal_Lokal',
    'Nama_Pelanggan',
    'Catatan',
    'Metode_Bayar',
    'Subtotal',
    'Diskon',
    'Total',
    'Uang_Bayar',
    'Kembalian',
    'Status',
    'Ringkasan_Item',
  ]);

  ensureSheet_(ss, SHEET_NAMES.DETAIL, [
    'ID_Transaksi',
    'Tanggal_ISO',
    'ID_Produk',
    'Nama_Produk',
    'Kategori',
    'Harga_Satuan',
    'Qty',
    'Subtotal',
  ]);

  ensureSheet_(ss, SHEET_NAMES.LOG_STOK, [
    'ID_Log',
    'Tanggal_ISO',
    'ID_Produk',
    'Nama_Produk',
    'Tipe',
    'Perubahan',
    'Stok_Sebelum',
    'Stok_Sesudah',
    'Referensi',
    'Catatan',
  ]);

  var cfgSheet = ensureSheet_(ss, SHEET_NAMES.PENGATURAN, ['Kunci', 'Nilai']);
  if (cfgSheet.getLastRow() === 1) {
    cfgSheet.getRange(2, 1, 5, 2).setValues([
      ['NAMA_TOKO', 'Es Krim Cak TU'],
      ['ALAMAT_STRUK', 'Jl. Merdeka No. 18, Surabaya'],
      ['TELEPON_STRUK', '0812-3456-7890'],
      ['PESAN_STRUK', 'Terima kasih telah mampir di Es Krim Cak TU!'],
      ['ZONA_WAKTU', ss.getSpreadsheetTimeZone() || 'Asia/Jakarta'],
    ]);
  }

  formatColumns_(ss);
  seedSampleProductsIfEmpty();

  return {
    ok: true,
    message: 'Setup Spreadsheet Es Krim Cak TU selesai.',
    sheets: Object.keys(SHEET_NAMES).map(function (k) {
      return SHEET_NAMES[k];
    }),
  };
}

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    var existing = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    if (!existing[0]) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
  }

  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange
    .setBackground('#0F766E')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');

  sheet.setRowHeight(1, 32);
  sheet.setFrozenRows(1);
  return sheet;
}

function formatColumns_(ss) {
  var produk = ss.getSheetByName(SHEET_NAMES.PRODUK);
  if (produk) {
    produk.getRange('E2:E').setNumberFormat('#,##0');
    produk.getRange('F2:G').setNumberFormat('0');
    produk.setColumnWidth(1, 95);
    produk.setColumnWidth(2, 95);
    produk.setColumnWidth(3, 210);
    produk.setColumnWidth(4, 110);
  }

  var trx = ss.getSheetByName(SHEET_NAMES.TRANSAKSI);
  if (trx) {
    trx.getRange('G2:K').setNumberFormat('#,##0');
    trx.setColumnWidth(1, 175);
    trx.setColumnWidth(2, 175);
    trx.setColumnWidth(3, 155);
    trx.setColumnWidth(13, 260);
  }

  var detail = ss.getSheetByName(SHEET_NAMES.DETAIL);
  if (detail) {
    detail.getRange('F2:H').setNumberFormat('#,##0');
  }

  var log = ss.getSheetByName(SHEET_NAMES.LOG_STOK);
  if (log) {
    log.getRange('F2:H').setNumberFormat('0');
    log.setColumnWidth(4, 190);
    log.setColumnWidth(10, 220);
  }
}

function seedSampleProductsIfEmpty() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAMES.PRODUK);
  if (!sheet || sheet.getLastRow() > 1) {
    return;
  }

  var now = new Date().toISOString();
  var initialProducts = [
    ['PRD-01', 'CN-VNL', 'Cone Vanila Klasik', 'Cone', 8000, 45, 10, 'cone', true, now],
    ['PRD-02', 'CN-CKL', 'Cone Cokelat Swirl', 'Cone', 10000, 32, 10, 'cone', true, now],
    ['PRD-03', 'CP-CKL', 'Cup Dark Cokelat', 'Cup', 14000, 28, 8, 'cup', true, now],
    ['PRD-04', 'CP-STR', 'Cup Stroberi Segar', 'Cup', 14000, 24, 8, 'cup', true, now],
    ['PRD-05', 'CP-MTC', 'Cup Matcha Kyoto', 'Cup', 16000, 18, 6, 'cup', true, now],
    ['PRD-06', 'SD-KRM', 'Sundae Karamel Kacang', 'Sundae', 18000, 20, 6, 'cup', true, now],
    ['PRD-07', 'SD-CKL', 'Sundae Double Cokelat', 'Sundae', 18000, 6, 6, 'cup', true, now],
    ['PRD-08', 'PK-LTR', 'Paket Pint 500ml Mix', 'Paket', 48000, 12, 4, 'tub', true, now],
    ['PRD-09', 'PK-FAM', 'Paket Keluarga 1 Liter', 'Paket', 85000, 5, 3, 'tub', true, now],
    ['PRD-10', 'TP-KCG', 'Topping Kacang Panggang', 'Topping', 3000, 60, 15, 'porsi', true, now],
    ['PRD-11', 'TP-OREO', 'Topping Remahan Oreo', 'Topping', 4000, 40, 10, 'porsi', true, now],
    ['PRD-12', 'TP-WFR', 'Extra Waffle Stick', 'Topping', 3000, 0, 10, 'pcs', true, now],
  ];

  sheet.getRange(2, 1, initialProducts.length, initialProducts[0].length).setValues(initialProducts);
}
