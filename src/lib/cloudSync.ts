import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import {
  Product,
  ProductCategory,
  ShiftRecord,
  StoreSettings,
  Transaction,
} from '../types/pos';
import { db, handleFirestoreError, OperationType } from './firebase';

function sanitizeId(raw: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `ID-${Date.now()}`;
}

function clampStr(val: string | undefined, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function clampNum(val: number | undefined, minVal = 0, maxVal = 1_000_000_000): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return minVal;
  return Math.min(maxVal, Math.max(minVal, Math.round(n)));
}

export interface CloudStoreSnapshot {
  settingsPatch?: Partial<StoreSettings>;
  products?: Product[];
  transactions?: Transaction[];
  shifts?: ShiftRecord[];
}

export async function pushStoreSettingsToCloud(
  userId: string,
  settings: StoreSettings,
): Promise<void> {
  const path = `users/${userId}/settings/store`;
  try {
    const payload = {
      ownerId: userId,
      storeName: clampStr(settings.storeName, 100) || 'Es Krim Cak TU',
      address: clampStr(settings.address, 240),
      phone: clampStr(settings.phone, 40),
      whatsappNumber: clampStr(settings.whatsappNumber, 30),
      receiptFooter: clampStr(settings.receiptFooter, 240),
      qrisMerchantName: clampStr(settings.qrisMerchantName, 100),
      qrisNmid: clampStr(settings.qrisNmid, 64),
      qrisStaticPayload: clampStr(settings.qrisStaticPayload, 1024),
      bankName: clampStr(settings.bankName, 60),
      bankAccountNumber: clampStr(settings.bankAccountNumber, 60),
      bankAccountHolder: clampStr(settings.bankAccountHolder, 100),
      dailyTarget: clampNum(settings.dailyTarget, 0, 1_000_000_000),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, 'users', userId, 'settings', 'store');
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { ownerId: _ignored, ...updateFields } = payload;
      await updateDoc(ref, updateFields);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushProductToCloud(userId: string, product: Product): Promise<void> {
  const safeId = sanitizeId(product.id);
  const path = `users/${userId}/products/${safeId}`;
  try {
    const validCategories: ProductCategory[] = ['Cone', 'Cup', 'Sundae', 'Paket', 'Topping'];
    const category = validCategories.includes(product.category) ? product.category : 'Cup';
    const baseData: Record<string, unknown> = {
      ownerId: userId,
      id: safeId,
      sku: clampStr(product.sku, 64) || safeId,
      name: clampStr(product.name, 120) || 'Produk',
      category,
      price: clampNum(product.price, 0, 100_000_000),
      stock: clampNum(product.stock, 0, 1_000_000),
      minStock: clampNum(product.minStock, 0, 1_000_000),
      unit: clampStr(product.unit, 32) || 'pcs',
      active: Boolean(product.active),
      updatedAt: serverTimestamp(),
    };
    if (product.costPrice !== undefined && Number.isFinite(product.costPrice)) {
      baseData.costPrice = clampNum(product.costPrice, 0, 100_000_000);
    }
    const ref = doc(db, 'users', userId, 'products', safeId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { ownerId: _o, id: _i, ...updateData } = baseData;
      await updateDoc(ref, updateData);
    } else {
      await setDoc(ref, baseData);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateProductStockInCloud(
  userId: string,
  productId: string,
  nextStock: number,
): Promise<void> {
  const safeId = sanitizeId(productId);
  const path = `users/${userId}/products/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'products', safeId), {
      stock: clampNum(nextStock, 0, 1_000_000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductFromCloud(userId: string, productId: string): Promise<void> {
  const safeId = sanitizeId(productId);
  const path = `users/${userId}/products/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'products', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function pushTransactionToCloud(userId: string, trx: Transaction): Promise<void> {
  const safeId = sanitizeId(trx.id);
  const path = `users/${userId}/transactions/${safeId}`;
  try {
    const ref = doc(db, 'users', userId, 'transactions', safeId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) return; // Immutable create; voids use voidTransactionInCloud

    const boundedItems = (trx.items || []).slice(0, 50).map((item) => ({
      productId: sanitizeId(item.productId),
      name: clampStr(item.name, 120),
      category: clampStr(item.category, 32),
      price: clampNum(item.price, 0, 100_000_000),
      costPrice:
        item.costPrice !== undefined ? clampNum(item.costPrice, 0, 100_000_000) : 0,
      qty: clampNum(item.qty, 1, 10_000),
      subtotal: clampNum(item.subtotal, 0, 1_000_000_000),
    }));
    if (boundedItems.length === 0) return;

    await setDoc(ref, {
      ownerId: userId,
      id: safeId,
      createdAtIso: clampStr(trx.createdAt, 40) || new Date().toISOString(),
      customerName: clampStr(trx.customerName, 100),
      note: clampStr(trx.note, 240),
      paymentMethod: trx.paymentMethod,
      subtotal: clampNum(trx.subtotal, 0, 1_000_000_000),
      discount: clampNum(trx.discount, 0, 1_000_000_000),
      total: clampNum(trx.total, 0, 1_000_000_000),
      cashReceived: clampNum(trx.cashReceived, 0, 1_000_000_000),
      changeAmount: clampNum(trx.changeAmount, 0, 1_000_000_000),
      status: 'Selesai',
      items: boundedItems,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function voidTransactionInCloud(userId: string, trxId: string): Promise<void> {
  const safeId = sanitizeId(trxId);
  const path = `users/${userId}/transactions/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'transactions', safeId), {
      status: 'Batal',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function pushShiftToCloud(userId: string, shift: ShiftRecord): Promise<void> {
  const safeId = sanitizeId(shift.id);
  const path = `users/${userId}/shifts/${safeId}`;
  try {
    const ref = doc(db, 'users', userId, 'shifts', safeId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) return;
    await setDoc(ref, {
      ownerId: userId,
      id: safeId,
      dateKey: clampStr(shift.dateKey, 10),
      closedAtIso: clampStr(shift.closedAt, 40) || new Date().toISOString(),
      cashierName: clampStr(shift.cashierName, 80) || 'Kasir',
      openingCash: clampNum(shift.openingCash, 0, 1_000_000_000),
      cashSales: clampNum(shift.cashSales, 0, 1_000_000_000),
      qrisSales: clampNum(shift.qrisSales, 0, 1_000_000_000),
      transferSales: clampNum(shift.transferSales, 0, 1_000_000_000),
      totalSales: clampNum(shift.totalSales, 0, 1_000_000_000),
      totalDiscount: clampNum(shift.totalDiscount, 0, 1_000_000_000),
      transactionCount: clampNum(shift.transactionCount, 0, 100_000),
      expectedDrawerCash: clampNum(shift.expectedDrawerCash, 0, 1_000_000_000),
      actualDrawerCash: clampNum(shift.actualDrawerCash, 0, 1_000_000_000),
      difference: Math.min(1_000_000_000, Math.max(-1_000_000_000, Math.round(shift.difference || 0))),
      note: clampStr(shift.note, 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function uploadAllLocalDataToCloud(
  userId: string,
  payload: {
    settings: StoreSettings;
    products: Product[];
    transactions: Transaction[];
    shifts: ShiftRecord[];
  },
): Promise<{ products: number; transactions: number; shifts: number }> {
  await pushStoreSettingsToCloud(userId, payload.settings);

  const limitedProducts = payload.products.slice(0, 60);
  for (const p of limitedProducts) {
    await pushProductToCloud(userId, p);
  }

  const limitedTrx = payload.transactions.slice(0, 40);
  for (const t of limitedTrx) {
    await pushTransactionToCloud(userId, t);
  }

  const limitedShifts = payload.shifts.slice(0, 30);
  for (const s of limitedShifts) {
    await pushShiftToCloud(userId, s);
  }

  return {
    products: limitedProducts.length,
    transactions: limitedTrx.length,
    shifts: limitedShifts.length,
  };
}

export async function pullCloudStoreOnce(userId: string): Promise<CloudStoreSnapshot> {
  const result: CloudStoreSnapshot = {};

  try {
    const settingsSnap = await getDoc(doc(db, 'users', userId, 'settings', 'store'));
    if (settingsSnap.exists()) {
      const d = settingsSnap.data();
      result.settingsPatch = {
        storeName: d.storeName,
        address: d.address ?? '',
        phone: d.phone ?? '',
        whatsappNumber: d.whatsappNumber ?? '',
        receiptFooter: d.receiptFooter ?? '',
        qrisMerchantName: d.qrisMerchantName ?? '',
        qrisNmid: d.qrisNmid ?? '',
        qrisStaticPayload: d.qrisStaticPayload ?? '',
        bankName: d.bankName ?? '',
        bankAccountNumber: d.bankAccountNumber ?? '',
        bankAccountHolder: d.bankAccountHolder ?? '',
        dailyTarget: typeof d.dailyTarget === 'number' ? d.dailyTarget : 500000,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${userId}/settings/store`);
  }

  try {
    const prodQ = query(
      collection(db, 'users', userId, 'products'),
      where('ownerId', '==', userId),
      limit(100),
    );
    const prodSnap = await getDocs(prodQ);
    result.products = prodSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: d.id,
        sku: d.sku,
        name: d.name,
        category: d.category,
        price: d.price,
        costPrice: typeof d.costPrice === 'number' ? d.costPrice : undefined,
        stock: d.stock,
        minStock: d.minStock,
        unit: d.unit,
        active: Boolean(d.active),
      } as Product;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${userId}/products`);
  }

  try {
    const trxQ = query(
      collection(db, 'users', userId, 'transactions'),
      where('ownerId', '==', userId),
      limit(100),
    );
    const trxSnap = await getDocs(trxQ);
    result.transactions = trxSnap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: d.id,
          createdAt: d.createdAtIso,
          customerName: d.customerName ?? '',
          note: d.note ?? '',
          paymentMethod: d.paymentMethod,
          subtotal: d.subtotal,
          discount: d.discount,
          total: d.total,
          cashReceived: d.cashReceived,
          changeAmount: d.changeAmount,
          status: d.status,
          items: Array.isArray(d.items) ? d.items : [],
          syncStatus: 'synced' as const,
        } as Transaction;
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${userId}/transactions`);
  }

  try {
    const shiftQ = query(
      collection(db, 'users', userId, 'shifts'),
      where('ownerId', '==', userId),
      limit(60),
    );
    const shiftSnap = await getDocs(shiftQ);
    result.shifts = shiftSnap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: d.id,
          dateKey: d.dateKey,
          closedAt: d.closedAtIso,
          cashierName: d.cashierName,
          openingCash: d.openingCash,
          cashSales: d.cashSales,
          qrisSales: d.qrisSales,
          transferSales: d.transferSales,
          totalSales: d.totalSales,
          totalDiscount: d.totalDiscount,
          transactionCount: d.transactionCount,
          expectedDrawerCash: d.expectedDrawerCash,
          actualDrawerCash: d.actualDrawerCash,
          difference: d.difference,
          note: d.note ?? '',
        } as ShiftRecord;
      })
      .sort((a, b) => (b.closedAt || '').localeCompare(a.closedAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${userId}/shifts`);
  }

  return result;
}

export function subscribeToCloudStore(
  userId: string,
  callbacks: {
    onProducts: (products: Product[]) => void;
    onTransactions: (transactions: Transaction[]) => void;
    onSettings: (patch: Partial<StoreSettings>) => void;
    onShifts: (shifts: ShiftRecord[]) => void;
  },
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  const settingsPath = `users/${userId}/settings/store`;
  unsubs.push(
    onSnapshot(
      doc(db, 'users', userId, 'settings', 'store'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        callbacks.onSettings({
          storeName: d.storeName,
          address: d.address ?? '',
          phone: d.phone ?? '',
          whatsappNumber: d.whatsappNumber ?? '',
          receiptFooter: d.receiptFooter ?? '',
          qrisMerchantName: d.qrisMerchantName ?? '',
          qrisNmid: d.qrisNmid ?? '',
          qrisStaticPayload: d.qrisStaticPayload ?? '',
          bankName: d.bankName ?? '',
          bankAccountNumber: d.bankAccountNumber ?? '',
          bankAccountHolder: d.bankAccountHolder ?? '',
          dailyTarget: typeof d.dailyTarget === 'number' ? d.dailyTarget : 500000,
        });
      },
      (error) => handleFirestoreError(error, OperationType.GET, settingsPath),
    ),
  );

  const productsPath = `users/${userId}/products`;
  unsubs.push(
    onSnapshot(
      query(collection(db, productsPath), where('ownerId', '==', userId), limit(100)),
      (snap) => {
        if (snap.empty) return;
        const items = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: d.id,
            sku: d.sku,
            name: d.name,
            category: d.category,
            price: d.price,
            costPrice: typeof d.costPrice === 'number' ? d.costPrice : undefined,
            stock: d.stock,
            minStock: d.minStock,
            unit: d.unit,
            active: Boolean(d.active),
          } as Product;
        });
        callbacks.onProducts(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, productsPath),
    ),
  );

  const trxPath = `users/${userId}/transactions`;
  unsubs.push(
    onSnapshot(
      query(collection(db, trxPath), where('ownerId', '==', userId), limit(100)),
      (snap) => {
        const items = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: d.id,
              createdAt: d.createdAtIso,
              customerName: d.customerName ?? '',
              note: d.note ?? '',
              paymentMethod: d.paymentMethod,
              subtotal: d.subtotal,
              discount: d.discount,
              total: d.total,
              cashReceived: d.cashReceived,
              changeAmount: d.changeAmount,
              status: d.status,
              items: Array.isArray(d.items) ? d.items : [],
              syncStatus: 'synced' as const,
            } as Transaction;
          })
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        callbacks.onTransactions(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, trxPath),
    ),
  );

  const shiftsPath = `users/${userId}/shifts`;
  unsubs.push(
    onSnapshot(
      query(collection(db, shiftsPath), where('ownerId', '==', userId), limit(60)),
      (snap) => {
        const items = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: d.id,
              dateKey: d.dateKey,
              closedAt: d.closedAtIso,
              cashierName: d.cashierName,
              openingCash: d.openingCash,
              cashSales: d.cashSales,
              qrisSales: d.qrisSales,
              transferSales: d.transferSales,
              totalSales: d.totalSales,
              totalDiscount: d.totalDiscount,
              transactionCount: d.transactionCount,
              expectedDrawerCash: d.expectedDrawerCash,
              actualDrawerCash: d.actualDrawerCash,
              difference: d.difference,
              note: d.note ?? '',
            } as ShiftRecord;
          })
          .sort((a, b) => (b.closedAt || '').localeCompare(a.closedAt || ''));
        callbacks.onShifts(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, shiftsPath),
    ),
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}
