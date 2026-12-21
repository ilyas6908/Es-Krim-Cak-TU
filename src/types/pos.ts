export type ProductCategory = 'Cone' | 'Cup' | 'Sundae' | 'Paket' | 'Topping';

export type PaymentMethod = 'Tunai' | 'QRIS' | 'Transfer';

export type SyncStatus = 'synced' | 'pending' | 'local';

export type AppView = 'kasir' | 'stok' | 'laporan' | 'agenda' | 'riwayat' | 'pengaturan';

export type AgendaCategory = 'Pesanan Acara' | 'Restok' | 'Pengiriman' | 'Promo' | 'Lainnya';

export interface AgendaItem {
  id: string;
  dateKey: string; // YYYY-MM-DD
  time: string; // HH:mm
  title: string;
  category: AgendaCategory;
  contactName: string;
  phone: string;
  note: string;
  done: boolean;
  createdAt: string;
}

export type LayoutDensity = 'auto' | 'compact' | 'comfortable' | 'spacious';

export type CardSize = 'small' | 'medium' | 'large';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  minStock: number;
  unit: string;
  active: boolean;
  image?: string;
  accentBg?: string;
  updatedAt?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  category: ProductCategory;
  price: number;
  qty: number;
  unit: string;
}

export interface TransactionItem {
  productId: string;
  name: string;
  category: string;
  price: number;
  qty: number;
  subtotal: number;
}

export interface Transaction {
  id: string;
  createdAt: string;
  localDate?: string;
  customerName: string;
  note: string;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discount: number;
  total: number;
  cashReceived: number;
  changeAmount: number;
  status: 'Selesai' | 'Batal';
  items: TransactionItem[];
  syncStatus: SyncStatus;
  syncError?: string;
}

export interface StockLog {
  id: string;
  createdAt: string;
  productId: string;
  productName: string;
  type: 'Penjualan' | 'Restok' | 'Koreksi' | 'Batal Transaksi';
  delta: number;
  stockBefore: number;
  stockAfter: number;
  reference: string;
  note: string;
}

export interface StoreSettings {
  storeName: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  receiptFooter: string;
  appsScriptUrl: string;
  lastSyncedAt?: string;
  density: LayoutDensity;
  cardSize: CardSize;
  soundFeedback: boolean;
  autoPrintReceipt: boolean;
  dailyTarget: number;
  ownerLockEnabled?: boolean;
  ownerPinHash?: string;
  ownerPinIsDefault?: boolean;
  qrisMerchantName?: string;
  qrisNmid?: string;
  qrisImageDataUrl?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
}
