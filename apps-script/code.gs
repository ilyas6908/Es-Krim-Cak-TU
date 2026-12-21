/**
 * ============================================================
 * CODE.GS — Es Krim Cak TU (Backend Web App Apps Script)
 * ============================================================
 * Cara Deploy Web App:
 * 1. Pastikan setup.gs sudah dijalankan sekali (setupSpreadsheet).
 * 2. Klik "Terapkan" (Deploy) > "Deployment baru" (New deployment).
 * 3. Pilih jenis: "Aplikasi web" (Web app).
 * 4. Jalankan sebagai: "Saya" (Me).
 * 5. Yang memiliki akses: "Siapa saja" (Anyone).
 * 6. Klik "Terapkan", lalu salin URL Web App ke menu "Sheets" di web app kasir.
 *
 * Catatan CORS: Web app mengirim POST dengan Content-Type "text/plain;charset=utf-8"
 * agar browser tidak memicu preflight OPTIONS yang ditolak Apps Script.
 */

var SHEETS = {
  PRODUK: 'Produk',
  TRANSAKSI: 'Transaksi',
  DETAIL: 'Detail_Transaksi',
  LOG_STOK: 'Log_Stok',
  PENGATURAN: 'Pengaturan',
};

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'all';
    if (action === 'ping') {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      return jsonResponse_({
        ok: true,
        action: 'ping',
        store: ss.getName(),
        time: new Date().toISOString(),
        sheets: ss.getSheets().map(function (s) { return s.getName(); }),
      });
    }

    var products = readProducts_();
    var transactions = readTransactions_(200);
    var stockLogs = readStockLogs_(150);

    return jsonResponse_({
      ok: true,
      action: action,
      time: new Date().toISOString(),
      products: products,
      transactions: transactions,
      stockLogs: stockLogs,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload = JSON.parse(raw);
    var action = payload.action || '';

    if (action === 'ping') {
      return jsonResponse_({ ok: true, time: new Date().toISOString() });
    }
    if (action === 'create_transaction') {
      return jsonResponse_(handleCreateTransaction_(payload.transaction));
    }
    if (action === 'void_transaction') {
      return jsonResponse_(handleVoidTransaction_(payload.transactionId, payload.reason));
    }
    if (action === 'adjust_stock') {
      return jsonResponse_(handleAdjustStock_(payload));
    }
    if (action === 'save_product') {
      return jsonResponse_(handleSaveProduct_(payload.product));
    }
    if (action === 'delete_product') {
      return jsonResponse_(handleDeleteProduct_(payload.productId));
    }
    if (action === 'sync_products') {
      return jsonResponse_(handleSyncProducts_(payload.products || []));
    }

    return jsonResponse_({ ok: false, error: 'Aksi tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheetOrThrow_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    throw new Error('Sheet "' + name + '" belum dibuat. Jalankan setupSpreadsheet() di setup.gs terlebih dahulu.');
  }
  return sheet;
}

function readProducts_() {
  var sheet = getSheetOrThrow_(SHEETS.PRODUK);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, 10).getValues();
  return values
    .filter(function (row) { return String(row[0]).trim() !== ''; })
    .map(function (row) {
      return {
        id: String(row[0]),
        sku: String(row[1]),
        name: String(row[2]),
        category: String(row[3]),
        price: Number(row[4]) || 0,
        stock: Number(row[5]) || 0,
        minStock: Number(row[6]) || 5,
        unit: String(row[7] || 'pcs'),
        active: row[8] === true || String(row[8]).toUpperCase() === 'TRUE',
        updatedAt: row[9] ? String(row[9]) : '',
      };
    });
}

function readTransactions_(limit) {
  var sheet = getSheetOrThrow_(SHEETS.TRANSAKSI);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  var detailMap = readDetailsByTransaction_();
  var rows = sheet.getRange(2, 1, lastRow - 1, 13).getValues();
  var list = rows
    .filter(function (r) { return String(r[0]).trim() !== ''; })
    .map(function (r) {
      var id = String(r[0]);
      return {
        id: id,
        createdAt: String(r[1]),
        localDate: String(r[2]),
        customerName: String(r[3] || ''),
        note: String(r[4] || ''),
        paymentMethod: String(r[5] || 'Tunai'),
        subtotal: Number(r[6]) || 0,
        discount: Number(r[7]) || 0,
        total: Number(r[8]) || 0,
        cashReceived: Number(r[9]) || 0,
        changeAmount: Number(r[10]) || 0,
        status: String(r[11] || 'Selesai'),
        itemsSummary: String(r[12] || ''),
        items: detailMap[id] || [],
        syncStatus: 'synced',
      };
    });

  list.reverse();
  return list.slice(0, limit || 200);
}

function readDetailsByTransaction_() {
  var sheet = getSheetOrThrow_(SHEETS.DETAIL);
  var lastRow = sheet.getLastRow();
  var map = {};
  if (lastRow < 2) return map;

  var rows = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
  rows.forEach(function (r) {
    var trxId = String(r[0]);
    if (!trxId) return;
    if (!map[trxId]) map[trxId] = [];
    map[trxId].push({
      productId: String(r[2]),
      name: String(r[3]),
      category: String(r[4]),
      price: Number(r[5]) || 0,
      qty: Number(r[6]) || 0,
      subtotal: Number(r[7]) || 0,
    });
  });
  return map;
}

function readStockLogs_(limit) {
  var sheet = getSheetOrThrow_(SHEETS.LOG_STOK);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var rows = sheet.getRange(2, 1, lastRow - 1, 10).getValues();
  var logs = rows
    .filter(function (r) { return String(r[0]).trim() !== ''; })
    .map(function (r) {
      return {
        id: String(r[0]),
        createdAt: String(r[1]),
        productId: String(r[2]),
        productName: String(r[3]),
        type: String(r[4]),
        delta: Number(r[5]) || 0,
        stockBefore: Number(r[6]) || 0,
        stockAfter: Number(r[7]) || 0,
        reference: String(r[8] || ''),
        note: String(r[9] || ''),
      };
    });
  logs.reverse();
  return logs.slice(0, limit || 150);
}

function handleCreateTransaction_(trx) {
  if (!trx || !trx.id || !Array.isArray(trx.items) || trx.items.length === 0) {
    throw new Error('Data transaksi tidak lengkap.');
  }

  var trxSheet = getSheetOrThrow_(SHEETS.TRANSAKSI);
  // Cegah duplikasi ID jika request diulang (idempotent)
  if (findRowById_(trxSheet, trx.id, 1) > 0) {
    return { ok: true, duplicate: true, transactionId: trx.id, products: readProducts_() };
  }

  var produkSheet = getSheetOrThrow_(SHEETS.PRODUK);
  var detailSheet = getSheetOrThrow_(SHEETS.DETAIL);
  var logSheet = getSheetOrThrow_(SHEETS.LOG_STOK);

  var now = trx.createdAt || new Date().toISOString();
  var localDate = formatLocalDate_(now);
  var lastProdRow = produkSheet.getLastRow();
  var prodValues = lastProdRow >= 2 ? produkSheet.getRange(2, 1, lastProdRow - 1, 10).getValues() : [];

  var prodIndexById = {};
  for (var i = 0; i < prodValues.length; i++) {
    prodIndexById[String(prodValues[i][0])] = i;
  }

  var detailRows = [];
  var logRows = [];
  var summaryParts = [];

  for (var j = 0; j < trx.items.length; j++) {
    var item = trx.items[j];
    var qty = Math.max(0, Number(item.qty) || 0);
    if (qty <= 0) continue;

    summaryParts.push(item.name + ' x' + qty);
    detailRows.push([
      trx.id,
      now,
      item.productId,
      item.name,
      item.category || '',
      Number(item.price) || 0,
      qty,
      (Number(item.price) || 0) * qty,
    ]);

    var idx = prodIndexById[String(item.productId)];
    if (idx !== undefined) {
      var before = Number(prodValues[idx][5]) || 0;
      var after = Math.max(0, before - qty);
      prodValues[idx][5] = after;
      prodValues[idx][9] = now;

      logRows.push([
        'LOG-' + Date.now() + '-' + j,
        now,
        item.productId,
        item.name,
        'Penjualan',
        -qty,
        before,
        after,
        trx.id,
        'Potong stok otomatis transaksi',
      ]);
    }
  }

  if (prodValues.length > 0) {
    produkSheet.getRange(2, 1, prodValues.length, 10).setValues(prodValues);
  }

  trxSheet.appendRow([
    trx.id,
    now,
    localDate,
    trx.customerName || '',
    trx.note || '',
    trx.paymentMethod || 'Tunai',
    Number(trx.subtotal) || 0,
    Number(trx.discount) || 0,
    Number(trx.total) || 0,
    Number(trx.cashReceived) || 0,
    Number(trx.changeAmount) || 0,
    trx.status || 'Selesai',
    summaryParts.join(', '),
  ]);

  if (detailRows.length > 0) {
    detailSheet.getRange(detailSheet.getLastRow() + 1, 1, detailRows.length, detailRows[0].length).setValues(detailRows);
  }
  if (logRows.length > 0) {
    logSheet.getRange(logSheet.getLastRow() + 1, 1, logRows.length, logRows[0].length).setValues(logRows);
  }

  return {
    ok: true,
    transactionId: trx.id,
    products: readProducts_(),
  };
}

function handleVoidTransaction_(transactionId, reason) {
  var trxSheet = getSheetOrThrow_(SHEETS.TRANSAKSI);
  var rowNum = findRowById_(trxSheet, transactionId, 1);
  if (rowNum < 0) {
    throw new Error('Transaksi tidak ditemukan: ' + transactionId);
  }

  var currentStatus = String(trxSheet.getRange(rowNum, 12).getValue());
  if (currentStatus === 'Batal') {
    return { ok: true, alreadyVoided: true, products: readProducts_() };
  }

  trxSheet.getRange(rowNum, 12).setValue('Batal');

  var detailMap = readDetailsByTransaction_();
  var items = detailMap[transactionId] || [];
  var produkSheet = getSheetOrThrow_(SHEETS.PRODUK);
  var logSheet = getSheetOrThrow_(SHEETS.LOG_STOK);
  var now = new Date().toISOString();

  items.forEach(function (item, idx) {
    var prodRow = findRowById_(produkSheet, item.productId, 1);
    if (prodRow > 0) {
      var before = Number(produkSheet.getRange(prodRow, 6).getValue()) || 0;
      var after = before + (Number(item.qty) || 0);
      produkSheet.getRange(prodRow, 6).setValue(after);
      produkSheet.getRange(prodRow, 10).setValue(now);

      logSheet.appendRow([
        'LOG-' + Date.now() + '-' + idx,
        now,
        item.productId,
        item.name,
        'Batal Transaksi',
        Number(item.qty) || 0,
        before,
        after,
        transactionId,
        reason || 'Pengembalian stok transaksi dibatalkan',
      ]);
    }
  });

  return { ok: true, transactionId: transactionId, products: readProducts_() };
}

function handleAdjustStock_(payload) {
  var productId = payload.productId;
  var delta = Number(payload.delta) || 0;
  var note = payload.note || 'Penyesuaian stok manual';
  var type = payload.type || (delta >= 0 ? 'Restok' : 'Koreksi');

  var produkSheet = getSheetOrThrow_(SHEETS.PRODUK);
  var logSheet = getSheetOrThrow_(SHEETS.LOG_STOK);
  var rowNum = findRowById_(produkSheet, productId, 1);
  if (rowNum < 0) {
    throw new Error('Produk tidak ditemukan: ' + productId);
  }

  var row = produkSheet.getRange(rowNum, 1, 1, 10).getValues()[0];
  var before = Number(row[5]) || 0;
  var after = Math.max(0, before + delta);
  var now = new Date().toISOString();

  produkSheet.getRange(rowNum, 6).setValue(after);
  produkSheet.getRange(rowNum, 10).setValue(now);

  logSheet.appendRow([
    'LOG-' + Date.now(),
    now,
    productId,
    String(row[2]),
    type,
    after - before,
    before,
    after,
    'MANUAL',
    note,
  ]);

  return { ok: true, productId: productId, stockAfter: after, products: readProducts_() };
}

function handleSaveProduct_(product) {
  if (!product || !product.id || !product.name) {
    throw new Error('Data produk tidak lengkap.');
  }
  var sheet = getSheetOrThrow_(SHEETS.PRODUK);
  var now = new Date().toISOString();
  var values = [
    product.id,
    product.sku || product.id,
    product.name,
    product.category || 'Cup',
    Number(product.price) || 0,
    Math.max(0, Number(product.stock) || 0),
    Math.max(0, Number(product.minStock) || 5),
    product.unit || 'pcs',
    product.active !== false,
    now,
  ];

  var rowNum = findRowById_(sheet, product.id, 1);
  if (rowNum > 0) {
    sheet.getRange(rowNum, 1, 1, values.length).setValues([values]);
  } else {
    sheet.appendRow(values);
  }

  return { ok: true, products: readProducts_() };
}

function handleDeleteProduct_(productId) {
  var sheet = getSheetOrThrow_(SHEETS.PRODUK);
  var rowNum = findRowById_(sheet, productId, 1);
  if (rowNum > 0) {
    sheet.deleteRow(rowNum);
  }
  return { ok: true, products: readProducts_() };
}

function handleSyncProducts_(products) {
  var sheet = getSheetOrThrow_(SHEETS.PRODUK);
  var now = new Date().toISOString();
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    sheet.getRange(2, 1, lastRow - 1, 10).clearContent();
  }
  if (products.length > 0) {
    var rows = products.map(function (p) {
      return [
        p.id,
        p.sku || p.id,
        p.name,
        p.category || 'Cup',
        Number(p.price) || 0,
        Math.max(0, Number(p.stock) || 0),
        Math.max(0, Number(p.minStock) || 5),
        p.unit || 'pcs',
        p.active !== false,
        now,
      ];
    });
    sheet.getRange(2, 1, rows.length, 10).setValues(rows);
  }
  return { ok: true, count: products.length };
}

function findRowById_(sheet, id, colIndex) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  var ids = sheet.getRange(2, colIndex, lastRow - 1, 1).getValues();
  var target = String(id).trim();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === target) {
      return i + 2;
    }
  }
  return -1;
}

function formatLocalDate_(isoString) {
  var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || 'Asia/Jakarta';
  return Utilities.formatDate(new Date(isoString), tz, 'dd/MM/yyyy HH:mm');
}
