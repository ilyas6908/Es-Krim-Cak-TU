import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Boxes,
  CalendarDays,
  CheckCircle2,
  Info,
  Lock,
  MapPin,
  ReceiptText,
  Settings,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import {
  AgendaItem,
  AppView,
  CartItem,
  PaymentMethod,
  Product,
  ShiftRecord,
  StockLog,
  StoreSettings,
  Transaction,
} from './types/pos';
import { DEFAULT_IMAGE_BY_ID, DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from './data/defaultProducts';
import {
  downloadTextFile,
  generateTransactionId,
  getAppCreditFooter,
  getDateKey,
  getTodayKey,
} from './lib/format';
import {
  adjustStockInSheets,
  deleteProductInSheets,
  isValidAppsScriptUrl,
  pullAllFromSheets,
  pushTransactionToSheets,
  saveProductInSheets,
  syncAllProductsToSheets,
  voidTransactionInSheets,
} from './lib/sheetsApi';
import { usePWAInstall } from './hooks/usePWAInstall';
import { KasirView } from './components/KasirView';
import { StokView } from './components/StokView';
import { LaporanView } from './components/LaporanView';
import { AgendaView } from './components/AgendaView';
import { RiwayatView } from './components/RiwayatView';
import { PengaturanView, SettingsTab } from './components/PengaturanView';
import { ReceiptModal } from './components/ReceiptModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { OfflineBanner } from './components/OfflineBanner';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { StoreMapModal } from './components/StoreMapModal';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { OwnerLoginView } from './components/OwnerLoginView';
import { OnboardingTourModal } from './components/OnboardingTourWidget';
import { TutupShiftModal } from './components/TutupShiftModal';
import { AppTheme, ThemeToggleButton } from './components/ThemeToggle';
import { loadOwnerSession, saveOwnerSession } from './lib/ownerAuth';
import { auth, googleProvider } from './lib/firebase';
import {
  deleteProductFromCloud,
  pullCloudStoreOnce,
  pushProductToCloud,
  pushShiftToCloud,
  pushStoreSettingsToCloud,
  pushTransactionToCloud,
  subscribeToCloudStore,
  updateProductStockInCloud,
  uploadAllLocalDataToCloud,
  voidTransactionInCloud,
} from './lib/cloudSync';

const STORAGE_KEYS = {
  products: 'caktu_pos_products_v1',
  transactions: 'caktu_pos_transactions_v1',
  stockLogs: 'caktu_pos_stock_logs_v1',
  settings: 'caktu_pos_settings_v1',
  agendas: 'caktu_pos_agendas_v1',
  shifts: 'caktu_pos_shifts_v1',
  theme: 'caktu_pos_theme_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function playTapBeep(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 660;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.045);
    osc.onended = () => {
      void ctx.close();
    };
  } catch {
    // Ignore audio errors on restricted devices
  }
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof Store }[] = [
  { id: 'kasir', label: 'Kasir', icon: Store },
  { id: 'stok', label: 'Stok', icon: Boxes },
  { id: 'laporan', label: 'Laporan', icon: BarChart3 },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'riwayat', label: 'Riwayat', icon: ReceiptText },
];

export default function App() {
  const [view, setView] = useState<AppView>('kasir');
  const [products, setProducts] = useState<Product[]>(() => {
    const raw = loadJson<unknown>(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
    const list = Array.isArray(raw) ? (raw as Product[]) : DEFAULT_PRODUCTS;
    return list.map((p) => ({
      ...p,
      image: p.image !== undefined ? p.image : DEFAULT_IMAGE_BY_ID[p.id],
    }));
  });
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const raw = loadJson<unknown>(STORAGE_KEYS.transactions, []);
    return Array.isArray(raw) ? (raw as Transaction[]) : [];
  });
  const [stockLogs, setStockLogs] = useState<StockLog[]>(() => {
    const raw = loadJson<unknown>(STORAGE_KEYS.stockLogs, []);
    return Array.isArray(raw) ? (raw as StockLog[]) : [];
  });
  const [agendas, setAgendas] = useState<AgendaItem[]>(() => {
    const raw = loadJson<unknown>(STORAGE_KEYS.agendas, []);
    return Array.isArray(raw) ? (raw as AgendaItem[]) : [];
  });
  const [shifts, setShifts] = useState<ShiftRecord[]>(() => {
    const raw = loadJson<unknown>(STORAGE_KEYS.shifts, []);
    return Array.isArray(raw) ? (raw as ShiftRecord[]) : [];
  });
  const [settings, setSettings] = useState<StoreSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<StoreSettings>>(STORAGE_KEYS.settings, {}),
  }));

  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeReceipt, setActiveReceipt] = useState<Transaction | null>(null);
  const [celebrateReceipt, setCelebrateReceipt] = useState(false);
  const [shouldAutoPrintReceipt, setShouldAutoPrintReceipt] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSyncBusy, setIsSyncBusy] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [storeMapOpen, setStoreMapOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [settingsTabRequest, setSettingsTabRequest] = useState<{ tab: SettingsTab; key: number } | null>(null);
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [ownerUnlocked, setOwnerUnlocked] = useState<boolean>(() => loadOwnerSession());
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudAuthReady, setCloudAuthReady] = useState(false);
  const [cloudLiveSyncEnabled, setCloudLiveSyncEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('caktu_cloud_live_v1') !== 'false';
    } catch {
      return true;
    }
  });
  const [waOpen, setWaOpen] = useState(false);
  const [waActiveAgenda, setWaActiveAgenda] = useState<AgendaItem | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    text: string;
    tone: 'success' | 'info' | 'error';
  } | null>(null);

  const pwa = usePWAInstall();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setCloudUser(u);
      setCloudAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('caktu_cloud_live_v1', String(cloudLiveSyncEnabled));
    } catch {
      // Ignore storage errors
    }
  }, [cloudLiveSyncEnabled]);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  const showToast = useCallback(
    (text: string, tone: 'success' | 'info' | 'error' = 'success') => {
      setToast({ id: Date.now(), text, tone });
    },
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.tone === 'error' ? 4600 : 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.stockLogs, JSON.stringify(stockLogs));
  }, [stockLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.agendas, JSON.stringify(agendas));
  }, [agendas]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.shifts, JSON.stringify(shifts));
  }, [shifts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    const isDark = theme === 'dark';
    root.classList.toggle('dark', isDark);
    root.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0B1220' : '#0F766E');
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const themeTransitionTimerRef = useRef<number | null>(null);

  const handleToggleTheme = useCallback(() => {
    const root = document.documentElement;
    root.classList.add('theme-transition');
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
    if (themeTransitionTimerRef.current !== null) {
      window.clearTimeout(themeTransitionTimerRef.current);
    }
    themeTransitionTimerRef.current = window.setTimeout(() => {
      root.classList.remove('theme-transition');
      themeTransitionTimerRef.current = null;
    }, 420);
  }, []);

  useEffect(() => {
    return () => {
      if (themeTransitionTimerRef.current !== null) {
        window.clearTimeout(themeTransitionTimerRef.current);
      }
    };
  }, []);

  // Live Firestore real-time subscription (gated on authReady, verified user, and toggle)
  const cloudUid = cloudUser?.uid;
  const cloudVerified = Boolean(cloudUser?.emailVerified);
  useEffect(() => {
    if (!cloudAuthReady || !cloudUid || !cloudVerified || !cloudLiveSyncEnabled) return;
    let unsub: (() => void) | undefined;
    try {
      unsub = subscribeToCloudStore(cloudUid, {
        onSettings: (patch) => {
          setSettings((prev) => ({ ...prev, ...patch }));
        },
        onProducts: (remoteProducts) => {
          setProducts((prev) => {
            const localById = new Map<string, Product>(prev.map((lp) => [lp.id, lp]));
            return remoteProducts.map((p) => {
              const local = localById.get(p.id);
              return {
                ...p,
                image: local?.image !== undefined ? local.image : DEFAULT_IMAGE_BY_ID[p.id],
                accentBg:
                  local?.accentBg ||
                  DEFAULT_PRODUCTS.find((dp) => dp.id === p.id)?.accentBg ||
                  '#EEF0F3',
              };
            });
          });
        },
        onTransactions: (remoteTrx) => {
          setTransactions(remoteTrx);
        },
        onShifts: (remoteShifts) => {
          setShifts(remoteShifts);
        },
      });
    } catch (err) {
      console.error('Cloud listener error:', err);
    }
    return () => {
      unsub?.();
    };
  }, [cloudAuthReady, cloudUid, cloudVerified, cloudLiveSyncEnabled]);

  const hasValidUrl = useMemo(
    () => isValidAppsScriptUrl(settings.appsScriptUrl),
    [settings.appsScriptUrl],
  );

  const pendingCount = useMemo(
    () => transactions.filter((t) => t.syncStatus === 'pending').length,
    [transactions],
  );

  const todayKey = getTodayKey();

  const todayQuickStats = useMemo(() => {
    const validToday = transactions.filter(
      (t) => t.status === 'Selesai' && getDateKey(t.createdAt) === todayKey,
    );
    return {
      revenue: validToday.reduce((sum, t) => sum + t.total, 0),
      count: validToday.length,
    };
  }, [transactions, todayKey]);

  const upcomingAgendas = useMemo(() => {
    return agendas
      .filter((a) => !a.done && a.dateKey >= todayKey)
      .sort((a, b) => `${a.dateKey} ${a.time}`.localeCompare(`${b.dateKey} ${b.time}`));
  }, [agendas, todayKey]);

  const handleAddAgenda = useCallback(
    (payload: Omit<AgendaItem, 'id' | 'createdAt' | 'done'>) => {
      const created: AgendaItem = {
        ...payload,
        id: `AGD-${Date.now()}-${Math.floor(10 + Math.random() * 89)}`,
        done: false,
        createdAt: new Date().toISOString(),
      };
      setAgendas((prev) => [created, ...prev]);
      setWaActiveAgenda(created);
      setWaOpen(true);
      showToast('Agenda tersimpan & siap dikirim lewat WhatsApp.');
    },
    [showToast],
  );

  const handleToggleAgendaDone = useCallback(
    (agendaId: string) => {
      const target = agendas.find((a) => a.id === agendaId);
      setAgendas((prev) =>
        prev.map((a) => (a.id === agendaId ? { ...a, done: !a.done } : a)),
      );
      if (target) {
        showToast(
          target.done
            ? `Agenda "${target.title}" dibuka kembali.`
            : `Agenda "${target.title}" ditandai selesai.`,
          target.done ? 'info' : 'success',
        );
      }
    },
    [agendas, showToast],
  );

  const handleDeleteAgenda = useCallback(
    (agendaId: string) => {
      setAgendas((prev) => prev.filter((a) => a.id !== agendaId));
      setWaActiveAgenda((curr) => (curr?.id === agendaId ? null : curr));
      showToast('Agenda dihapus.');
    },
    [showToast],
  );

  const handleSendAgendaToWhatsApp = useCallback((agenda: AgendaItem) => {
    setWaActiveAgenda(agenda);
    setWaOpen(true);
  }, []);

  const handleAddToCart = useCallback(
    (product: Product) => {
      if (product.stock <= 0) {
        showToast(`${product.name} sedang habis.`, 'error');
        return;
      }
      if (settings.soundFeedback) {
        playTapBeep();
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        if (existing) {
          if (existing.qty >= product.stock) {
            showToast(`Stok ${product.name} maksimal ${product.stock}.`, 'error');
            return prev;
          }
          return prev.map((i) =>
            i.productId === product.id ? { ...i, qty: i.qty + 1 } : i,
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            category: product.category,
            price: product.price,
            qty: 1,
            unit: product.unit,
          },
        ];
      });
    },
    [showToast, settings.soundFeedback],
  );

  const handleUpdateQty = useCallback(
    (productId: string, delta: number) => {
      const product = products.find((p) => p.id === productId);
      setCart((prev) => {
        const target = prev.find((i) => i.productId === productId);
        if (!target) return prev;
        const nextQty = target.qty + delta;
        if (nextQty <= 0) {
          return prev.filter((i) => i.productId !== productId);
        }
        if (product && nextQty > product.stock) {
          showToast(`Stok ${product.name} hanya tersisa ${product.stock}.`, 'error');
          return prev;
        }
        return prev.map((i) =>
          i.productId === productId ? { ...i, qty: nextQty } : i,
        );
      });
    },
    [products, showToast],
  );

  const handleRemoveItem = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const handleCheckout = useCallback(
    async (payload: {
      customerName: string;
      note: string;
      discount: number;
      paymentMethod: PaymentMethod;
      cashReceived: number;
      changeAmount: number;
      subtotal: number;
      total: number;
    }) => {
      if (cart.length === 0) return;

      for (const item of cart) {
        const prod = products.find((p) => p.id === item.productId);
        if (!prod || item.qty > prod.stock) {
          showToast(`Stok ${item.name} tidak mencukupi.`, 'error');
          return;
        }
      }

      setIsSubmitting(true);
      const nowIso = new Date().toISOString();
      const trxId = generateTransactionId();

      const trxItems = cart.map((i) => {
        const prod = products.find((p) => p.id === i.productId);
        return {
          productId: i.productId,
          name: i.name,
          category: i.category,
          price: i.price,
          costPrice: prod?.costPrice,
          qty: i.qty,
          subtotal: i.price * i.qty,
        };
      });

      const newTrx: Transaction = {
        id: trxId,
        createdAt: nowIso,
        customerName: payload.customerName,
        note: payload.note,
        paymentMethod: payload.paymentMethod,
        subtotal: payload.subtotal,
        discount: payload.discount,
        total: payload.total,
        cashReceived: payload.cashReceived,
        changeAmount: payload.changeAmount,
        status: 'Selesai',
        items: trxItems,
        syncStatus: hasValidUrl ? 'pending' : 'local',
      };

      const newLogs: StockLog[] = [];
      const nextProducts = products.map((p) => {
        const sold = cart.find((c) => c.productId === p.id);
        if (!sold) return p;
        const after = Math.max(0, p.stock - sold.qty);
        newLogs.push({
          id: `LOG-${Date.now()}-${p.id}`,
          createdAt: nowIso,
          productId: p.id,
          productName: p.name,
          type: 'Penjualan',
          delta: -sold.qty,
          stockBefore: p.stock,
          stockAfter: after,
          reference: trxId,
          note: 'Potong stok otomatis transaksi',
        });
        return { ...p, stock: after, updatedAt: nowIso };
      });

      setProducts(nextProducts);
      setStockLogs((prev) => [...newLogs, ...prev].slice(0, 300));
      setTransactions((prev) => [newTrx, ...prev]);
      setCart([]);

      let finalTrx = newTrx;

      if (cloudUser && cloudUser.emailVerified) {
        void pushTransactionToCloud(cloudUser.uid, newTrx).catch(() => {
          showToast('Transaksi tersimpan lokal, gagal sinkron ke Cloud.', 'error');
        });
        for (const sold of cart) {
          const updated = nextProducts.find((p) => p.id === sold.productId);
          if (updated) {
            void updateProductStockInCloud(cloudUser.uid, updated.id, updated.stock).catch(() => {});
          }
        }
      }

      if (hasValidUrl) {
        const res = await pushTransactionToSheets(settings.appsScriptUrl, newTrx);
        if (res.ok) {
          finalTrx = { ...newTrx, syncStatus: 'synced' };
          setTransactions((prev) =>
            prev.map((t) => (t.id === trxId ? finalTrx : t)),
          );
          setSettings((prev) => ({ ...prev, lastSyncedAt: new Date().toISOString() }));
          showToast(`Transaksi ${trxId} tersimpan ke Google Sheets.`);
        } else {
          finalTrx = { ...newTrx, syncStatus: 'pending', syncError: res.error };
          setTransactions((prev) =>
            prev.map((t) => (t.id === trxId ? finalTrx : t)),
          );
          showToast('Tersimpan lokal & masuk antrean sinkron Sheets.', 'error');
        }
      } else {
        showToast(`Transaksi ${trxId} selesai · Stok terpotong otomatis.`);
      }

      setCelebrateReceipt(true);
      setShouldAutoPrintReceipt(settings.autoPrintReceipt);
      setActiveReceipt(finalTrx);
      setIsSubmitting(false);
    },
    [cart, products, hasValidUrl, settings.appsScriptUrl, settings.autoPrintReceipt, cloudUser, showToast],
  );

  const handleAdjustStock = useCallback(
    async (productId: string, delta: number, note: string) => {
      const target = products.find((p) => p.id === productId);
      if (!target) return;
      const after = Math.max(0, target.stock + delta);
      const actualDelta = after - target.stock;
      if (actualDelta === 0) return;

      const nowIso = new Date().toISOString();
      const logType: StockLog['type'] = actualDelta > 0 ? 'Restok' : 'Koreksi';

      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, stock: after, updatedAt: nowIso } : p)),
      );
      setStockLogs((prev) => [
        {
          id: `LOG-${Date.now()}-${productId}`,
          createdAt: nowIso,
          productId,
          productName: target.name,
          type: logType,
          delta: actualDelta,
          stockBefore: target.stock,
          stockAfter: after,
          reference: 'MANUAL',
          note,
        },
        ...prev,
      ]);

      if (cloudUser && cloudUser.emailVerified) {
        void updateProductStockInCloud(cloudUser.uid, productId, after).catch(() => {});
      }

      if (hasValidUrl) {
        const res = await adjustStockInSheets(settings.appsScriptUrl, {
          productId,
          delta: actualDelta,
          type: logType,
          note,
        });
        if (!res.ok) {
          showToast(`Stok diubah lokal, gagal kirim ke Sheets: ${res.error}`, 'error');
        } else {
          showToast(
            `Stok ${target.name} ${actualDelta > 0 ? `+${actualDelta}` : actualDelta} (sisa ${after}) tersimpan ke Sheets.`,
            'success',
          );
        }
      } else {
        showToast(
          `Stok ${target.name} ${actualDelta > 0 ? `+${actualDelta}` : actualDelta} (sisa ${after}).`,
          'success',
        );
      }
    },
    [products, hasValidUrl, settings.appsScriptUrl, cloudUser, showToast],
  );

  const handleSaveProduct = useCallback(
    async (product: Product, isNew: boolean) => {
      setProducts((prev) => {
        if (isNew) return [...prev, product];
        return prev.map((p) => (p.id === product.id ? product : p));
      });
      showToast(isNew ? `${product.name} ditambahkan.` : `${product.name} diperbarui.`);

      if (cloudUser && cloudUser.emailVerified) {
        void pushProductToCloud(cloudUser.uid, product).catch(() => {});
      }

      if (hasValidUrl) {
        const res = await saveProductInSheets(settings.appsScriptUrl, product);
        if (!res.ok) {
          showToast(`Disimpan lokal, gagal kirim ke Sheets: ${res.error}`, 'error');
        }
      }
    },
    [hasValidUrl, settings.appsScriptUrl, cloudUser, showToast],
  );

  const handleUpdateProductImage = useCallback(
    (productId: string, nextImage: string | undefined) => {
      const nowIso = new Date().toISOString();
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, image: nextImage, updatedAt: nowIso } : p,
        ),
      );
      if (nextImage === '') {
        showToast('Foto produk dihapus.');
      } else if (nextImage === undefined) {
        showToast('Foto produk dikembalikan ke bawaan.');
      } else {
        showToast('Foto produk berhasil diperbarui.');
      }
    },
    [showToast],
  );

  const handleDeleteProduct = useCallback(
    async (productId: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setCart((prev) => prev.filter((c) => c.productId !== productId));
      showToast('Produk dihapus.');

      if (cloudUser && cloudUser.emailVerified) {
        void deleteProductFromCloud(cloudUser.uid, productId).catch(() => {});
      }

      if (hasValidUrl) {
        const res = await deleteProductInSheets(settings.appsScriptUrl, productId);
        if (!res.ok) {
          showToast(`Dihapus lokal, gagal hapus di Sheets: ${res.error}`, 'error');
        }
      }
    },
    [hasValidUrl, settings.appsScriptUrl, cloudUser, showToast],
  );

  const handleVoidTransaction = useCallback(
    async (transactionId: string) => {
      const target = transactions.find((t) => t.id === transactionId);
      if (!target || target.status === 'Batal') return;

      const nowIso = new Date().toISOString();
      const restoredLogs: StockLog[] = [];

      setTransactions((prev) =>
        prev.map((t) => (t.id === transactionId ? { ...t, status: 'Batal' } : t)),
      );

      setProducts((prev) =>
        prev.map((p) => {
          const item = target.items.find((i) => i.productId === p.id);
          if (!item) return p;
          const after = p.stock + item.qty;
          restoredLogs.push({
            id: `LOG-${Date.now()}-${p.id}`,
            createdAt: nowIso,
            productId: p.id,
            productName: p.name,
            type: 'Batal Transaksi',
            delta: item.qty,
            stockBefore: p.stock,
            stockAfter: after,
            reference: transactionId,
            note: 'Pengembalian stok transaksi dibatalkan',
          });
          return { ...p, stock: after, updatedAt: nowIso };
        }),
      );

      setStockLogs((prev) => [...restoredLogs, ...prev]);
      showToast(`Transaksi ${transactionId} dibatalkan · Stok dikembalikan.`);

      if (cloudUser && cloudUser.emailVerified) {
        void voidTransactionInCloud(cloudUser.uid, transactionId).catch(() => {});
        for (const item of target.items) {
          const currentProd = products.find((p) => p.id === item.productId);
          if (currentProd) {
            void updateProductStockInCloud(
              cloudUser.uid,
              currentProd.id,
              currentProd.stock + item.qty,
            ).catch(() => {});
          }
        }
      }

      if (hasValidUrl && target.syncStatus === 'synced') {
        const res = await voidTransactionInSheets(
          settings.appsScriptUrl,
          transactionId,
          'Dibatalkan dari kasir',
        );
        if (!res.ok) {
          showToast(`Gagal sinkron batal ke Sheets: ${res.error}`, 'error');
        }
      }
    },
    [transactions, products, hasValidUrl, settings.appsScriptUrl, cloudUser, showToast],
  );

  const handleSyncPendingQueue = useCallback(async () => {
    if (!hasValidUrl) {
      setView('pengaturan');
      showToast('Isi URL Web App Apps Script di tab Pengaturan.', 'error');
      return;
    }
    const queue = transactions.filter((t) => t.syncStatus === 'pending');
    if (queue.length === 0) {
      showToast('Tidak ada transaksi dalam antrean.');
      return;
    }

    setIsSyncBusy(true);
    let successCount = 0;
    const syncedIds = new Set<string>();

    for (const trx of queue) {
      const res = await pushTransactionToSheets(settings.appsScriptUrl, trx);
      if (res.ok) {
        successCount += 1;
        syncedIds.add(trx.id);
      }
    }

    if (syncedIds.size > 0) {
      setTransactions((prev) =>
        prev.map((t) =>
          syncedIds.has(t.id) ? { ...t, syncStatus: 'synced', syncError: undefined } : t,
        ),
      );
      setSettings((prev) => ({ ...prev, lastSyncedAt: new Date().toISOString() }));
    }

    setIsSyncBusy(false);
    if (successCount === queue.length) {
      showToast(`${successCount} transaksi berhasil disinkronkan ke Sheets.`);
    } else {
      showToast(`${successCount} dari ${queue.length} transaksi terkirim.`, 'error');
    }
  }, [hasValidUrl, transactions, settings.appsScriptUrl, showToast]);

  const handlePullFromSheets = useCallback(async () => {
    if (!hasValidUrl) return;
    setIsSyncBusy(true);
    const res = await pullAllFromSheets(settings.appsScriptUrl);
    setIsSyncBusy(false);
    if (!res.ok) {
      showToast(res.error || 'Gagal menarik data dari Sheets.', 'error');
      return;
    }
    if (res.products && res.products.length > 0) {
      setProducts((prev) => {
        const localById = new Map<string, Product>(prev.map((lp) => [lp.id, lp]));
        return res.products!.map((p) => {
          const local = localById.get(p.id);
          return {
            ...p,
            image: local?.image !== undefined ? local.image : DEFAULT_IMAGE_BY_ID[p.id],
            accentBg:
              local?.accentBg ||
              DEFAULT_PRODUCTS.find((dp) => dp.id === p.id)?.accentBg ||
              '#EEF0F3',
          };
        });
      });
    }
    if (res.transactions) {
      setTransactions((prev) => {
        const unsynced = prev.filter((t) => t.syncStatus !== 'synced');
        const remoteIds = new Set(res.transactions!.map((r) => r.id));
        const keptLocal = unsynced.filter((u) => !remoteIds.has(u.id));
        return [...keptLocal, ...res.transactions!];
      });
    }
    if (res.stockLogs) {
      setStockLogs(res.stockLogs);
    }
    setSettings((prev) => ({ ...prev, lastSyncedAt: new Date().toISOString() }));
    showToast('Data berhasil dimuat dari Google Sheets.');
  }, [hasValidUrl, settings.appsScriptUrl, showToast]);

  const handlePushProductsToSheets = useCallback(async () => {
    if (!hasValidUrl) return;
    setIsSyncBusy(true);
    const res = await syncAllProductsToSheets(settings.appsScriptUrl, products);
    setIsSyncBusy(false);
    if (!res.ok) {
      showToast(res.error || 'Gagal mengirim produk ke Sheets.', 'error');
      return;
    }
    setSettings((prev) => ({ ...prev, lastSyncedAt: new Date().toISOString() }));
    showToast(`${res.count ?? products.length} produk dikirim ke sheet Produk.`);
  }, [hasValidUrl, settings.appsScriptUrl, products, showToast]);

  const handleExportCsv = useCallback(() => {
    if (transactions.length === 0) return;
    const headers = [
      'ID_Transaksi',
      'Waktu',
      'Pelanggan',
      'Metode_Bayar',
      'Subtotal',
      'Diskon',
      'Total',
      'Uang_Bayar',
      'Kembalian',
      'Status',
      'Sinkron',
      'Item',
    ];
    const rows = transactions.map((t) => [
      t.id,
      t.createdAt,
      `"${(t.customerName || '').replace(/"/g, '""')}"`,
      t.paymentMethod,
      t.subtotal,
      t.discount,
      t.total,
      t.cashReceived,
      t.changeAmount,
      t.status,
      t.syncStatus,
      `"${t.items.map((i) => `${i.name} x${i.qty}`).join(', ').replace(/"/g, '""')}"`,
    ]);
    const csv = [
      headers.join(','),
      ...rows.map((r) => r.join(',')),
      '',
      `"${getAppCreditFooter(settings.storeName).replace(/"/g, '""')}"`,
    ].join('\n');
    downloadTextFile(
      `transaksi-eskrim-caktu-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8',
    );
    showToast(`${transactions.length} transaksi berhasil diekspor ke CSV.`, 'success');
  }, [transactions, showToast]);

  async function handleBannerInstallClick() {
    if (!pwa.isInstalled && pwa.isInstallable) {
      const accepted = await pwa.install();
      if (accepted) {
        showToast('Es Krim Cak TU berhasil dipasang di perangkat ini.');
      }
      return;
    }
    setInstallModalOpen(true);
  }

  const ownerLockEnabled = settings.ownerLockEnabled !== false;
  const isOwnerAuthenticated = !ownerLockEnabled || ownerUnlocked;
  const protectedLabels: Partial<Record<AppView, string>> = {
    stok: 'Stok',
    laporan: 'Laporan',
    riwayat: 'Riwayat',
    pengaturan: 'Pengaturan',
  };
  const activeProtectedLabel = protectedLabels[view] || null;
  const shouldShowOwnerLogin = Boolean(activeProtectedLabel && !isOwnerAuthenticated);

  const handleOwnerLoginSuccess = useCallback(() => {
    saveOwnerSession(true);
    setOwnerUnlocked(true);
    showToast('Berhasil masuk sebagai Pemilik Toko.', 'success');
  }, [showToast]);

  const handleCloudSignIn = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      showToast(`Masuk sebagai ${cred.user.displayName || cred.user.email}.`, 'success');
    } catch {
      showToast('Login Google dibatalkan atau gagal di browser ini.', 'error');
    }
  }, [showToast]);

  const handleCloudSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      showToast('Keluar dari akun Cloud Firebase.', 'info');
    } catch {
      showToast('Gagal keluar dari akun Cloud.', 'error');
    }
  }, [showToast]);

  const handleCloudUploadAll = useCallback(async () => {
    if (!cloudUser || !cloudUser.emailVerified) return;
    setIsSyncBusy(true);
    try {
      const res = await uploadAllLocalDataToCloud(cloudUser.uid, {
        settings,
        products,
        transactions,
        shifts,
      });
      showToast(
        `Berhasil unggah ke Cloud: ${res.products} produk, ${res.transactions} transaksi, ${res.shifts} shift.`,
        'success',
      );
    } catch {
      showToast('Gagal mengunggah data ke Cloud. Periksa koneksi atau kuota Firebase.', 'error');
    } finally {
      setIsSyncBusy(false);
    }
  }, [cloudUser, settings, products, transactions, shifts, showToast]);

  const handleCloudPullOnce = useCallback(async () => {
    if (!cloudUser || !cloudUser.emailVerified) return;
    setIsSyncBusy(true);
    try {
      const snap = await pullCloudStoreOnce(cloudUser.uid);
      if (snap.settingsPatch) {
        setSettings((prev) => ({ ...prev, ...snap.settingsPatch }));
      }
      if (snap.products && snap.products.length > 0) {
        setProducts((prev) => {
          const localById = new Map<string, Product>(prev.map((lp) => [lp.id, lp]));
          return snap.products!.map((p) => {
            const local = localById.get(p.id);
            return {
              ...p,
              image: local?.image !== undefined ? local.image : DEFAULT_IMAGE_BY_ID[p.id],
              accentBg:
                local?.accentBg ||
                DEFAULT_PRODUCTS.find((dp) => dp.id === p.id)?.accentBg ||
                '#EEF0F3',
            };
          });
        });
      }
      if (snap.transactions) setTransactions(snap.transactions);
      if (snap.shifts) setShifts(snap.shifts);
      showToast('Data terbaru berhasil ditarik dari Cloud.', 'success');
    } catch {
      showToast('Gagal menarik data dari Cloud.', 'error');
    } finally {
      setIsSyncBusy(false);
    }
  }, [cloudUser, showToast]);

  const handleLockOwner = useCallback(() => {
    saveOwnerSession(false);
    setOwnerUnlocked(false);
    setView('kasir');
    showToast('Mode pemilik dikunci. Masukkan PIN untuk membuka kembali.', 'info');
  }, [showToast]);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828]">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Bar: 2 neat rows on mobile, single 3-zone row on desktop */}
      <header className="no-print sticky top-0 z-40 border-b border-[#E4E7EC] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-3 py-2 sm:px-4 md:h-16 md:flex-row md:items-center md:justify-between md:gap-2 md:py-0 lg:gap-4 lg:px-6">
          {/* Bar 1 (Mobile) / Zone 1 (Desktop): Linear Magic Border wrapping store name + Lokasi */}
          <div className="magic-border w-full md:w-auto md:shrink-0">
            <div className="magic-border-inner flex min-w-0 items-center justify-between gap-2 px-3 py-1.5 md:justify-start md:px-2.5 md:py-1 lg:px-3">
              <button
                type="button"
                onClick={() => setView('kasir')}
                className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap truncate md:text-[15px] lg:text-lg cursor-pointer"
              >
                {settings.storeName}
              </button>
              <button
                type="button"
                onClick={() => setStoreMapOpen(true)}
                title={`Lokasi: ${settings.address || 'Atur alamat toko'}`}
                aria-label={`Lihat peta lokasi ${settings.storeName}`}
                className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-medium text-[#CCFBF1] transition-colors hover:border-[#34D399]/60 hover:bg-[#10B981]/20 hover:text-white whitespace-nowrap shrink-0 md:px-2 lg:px-2.5 cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                <span>Lokasi</span>
              </button>
            </div>
          </div>

          {/* Zone 2 (Desktop): Linear Magic Border wrapping Kasir s.d. Riwayat */}
          <div className="magic-border magic-border-nav hidden md:block">
            <nav
              className="magic-border-inner flex items-center gap-0.5 px-1.5 py-1 lg:gap-2 lg:px-2.5"
              aria-label="Navigasi utama"
            >
              {NAV_ITEMS.map((item) => {
                const active = view === item.id;
                const isLockedItem = Boolean(protectedLabels[item.id] && !isOwnerAuthenticated);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setView(item.id)}
                    className={`relative inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 lg:px-3 lg:text-sm cursor-pointer ${
                      active
                        ? 'bg-[#10B981]/20 text-[#6EE7B7]'
                        : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isLockedItem && (
                      <Lock className="h-3 w-3 text-[#94A3B8]" aria-label="Terkunci PIN pemilik" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bar 2 (Mobile) / Zone 3 (Desktop): Theme toggle, Panduan, and Pengaturan */}
          <div className="grid grid-cols-3 gap-2 md:flex md:items-center md:gap-1.5 md:shrink-0 lg:gap-2">
            <ThemeToggleButton theme={theme} onToggle={handleToggleTheme} />
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              title="Buka Tur Panduan Fitur Pemula"
              aria-label="Buka Tur Panduan Fitur Pemula"
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#10B981]/40 bg-[#0B1220] px-2.5 text-xs font-semibold text-[#6EE7B7] transition-colors hover:border-[#34D399] hover:bg-[#0F2924] hover:text-white whitespace-nowrap shrink-0 lg:px-3 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
              <span>Panduan</span>
            </button>
            <button
              type="button"
              onClick={() => setView('pengaturan')}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 lg:px-3.5 cursor-pointer ${
                view === 'pengaturan'
                  ? 'bg-[#101828] text-white dark:border dark:border-[#334155] dark:bg-[#1E293B]'
                  : 'bg-[#0F766E] text-white hover:bg-[#0D655E]'
              }`}
            >
              {!isOwnerAuthenticated ? (
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {!isOwnerAuthenticated ? 'Pemilik' : `Pengaturan${pendingCount > 0 ? ` (${pendingCount})` : ''}`}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pb-6 md:pb-8">
        {view === 'kasir' && (
          <KasirView
            products={products}
            transactions={transactions}
            settings={settings}
            cart={cart}
            onAddToCart={handleAddToCart}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
            onCheckout={handleCheckout}
            isSubmitting={isSubmitting}
            density={settings.density}
            cardSize={settings.cardSize}
            storeName={settings.storeName}
            storeAddress={settings.address}
            showInstallButton={!pwa.isInstalled}
            onInstallClick={() => void handleBannerInstallClick()}
            onOpenAgenda={() => setView('agenda')}
            onOpenLaporan={() => setView('laporan')}
            onOpenStok={() => setView('stok')}
            onOpenMap={() => setStoreMapOpen(true)}
            onOpenPaymentSettings={() => {
              setSettingsTabRequest({ tab: 'pembayaran', key: Date.now() });
              setView('pengaturan');
            }}
            onNotify={showToast}
            theme={theme}
            onToggleTheme={handleToggleTheme}
          />
        )}

        {shouldShowOwnerLogin && activeProtectedLabel ? (
          <OwnerLoginView
            storeName={settings.storeName}
            targetLabel={activeProtectedLabel}
            storedPinHash={settings.ownerPinHash}
            isDefaultPin={settings.ownerPinIsDefault !== false || !settings.ownerPinHash}
            onSuccess={handleOwnerLoginSuccess}
            onBackToKasir={() => setView('kasir')}
          />
        ) : (
          <>
            {view === 'stok' && (
              <StokView
                products={products}
                stockLogs={stockLogs}
                onAdjustStock={(id, delta, note) => void handleAdjustStock(id, delta, note)}
                onSaveProduct={(prod, isNew) => void handleSaveProduct(prod, isNew)}
                onDeleteProduct={(id) => void handleDeleteProduct(id)}
              />
            )}

            {view === 'laporan' && (
              <LaporanView
                transactions={transactions}
                products={products}
                dailyTarget={settings.dailyTarget}
                storeName={settings.storeName}
                onGoToKasir={() => setView('kasir')}
                onNotify={showToast}
              />
            )}

            {view === 'riwayat' && (
              <RiwayatView
                transactions={transactions}
                hasAppsScriptUrl={hasValidUrl}
                isSyncingQueue={isSyncBusy}
                onShowReceipt={(trx) => {
                  setShouldAutoPrintReceipt(false);
                  setCelebrateReceipt(trx.status === 'Selesai');
                  setActiveReceipt(trx);
                }}
                onVoidTransaction={(id) => void handleVoidTransaction(id)}
                onSyncPendingQueue={() => void handleSyncPendingQueue()}
                onExportCsv={handleExportCsv}
                onOpenShiftModal={() => setShiftModalOpen(true)}
              />
            )}

            {view === 'pengaturan' && (
              <PengaturanView
                settings={settings}
                products={products}
                transactions={transactions}
                pendingCount={pendingCount}
                isSyncBusy={isSyncBusy}
                platform={pwa.platform}
                platformLabel={pwa.platformLabel}
                isInstallable={pwa.isInstallable}
                isInstalled={pwa.isInstalled}
                onInstallApp={() => {
                  void pwa.install().then((ok) => {
                    if (ok) showToast('Es Krim Cak TU berhasil dipasang di perangkat ini.');
                  });
                }}
                onOpenInstallGuide={() => setInstallModalOpen(true)}
                onSaveSettings={(next) => {
                  setSettings(next);
                  if (cloudUser && cloudUser.emailVerified) {
                    void pushStoreSettingsToCloud(cloudUser.uid, next).catch(() => {});
                  }
                }}
                onPullFromSheets={handlePullFromSheets}
                onPushProductsToSheets={handlePushProductsToSheets}
                onSyncPendingQueue={handleSyncPendingQueue}
                onGoToStok={() => setView('stok')}
                onUpdateProductImage={handleUpdateProductImage}
                requestedTab={settingsTabRequest?.tab}
                requestedTabKey={settingsTabRequest?.key}
                onSavedToast={(msg) => showToast(msg, 'success')}
                onNotify={showToast}
                onLockOwner={handleLockOwner}
                cloudUser={cloudUser}
                cloudAuthReady={cloudAuthReady}
                cloudLiveSyncEnabled={cloudLiveSyncEnabled}
                cloudShiftCount={shifts.length}
                onCloudSignIn={handleCloudSignIn}
                onCloudSignOut={handleCloudSignOut}
                onToggleCloudLiveSync={setCloudLiveSyncEnabled}
                onCloudUploadAll={handleCloudUploadAll}
                onCloudPullOnce={handleCloudPullOnce}
              />
            )}
          </>
        )}

        {view === 'agenda' && (
          <AgendaView
            agendas={agendas}
            onAddAgenda={handleAddAgenda}
            onToggleDone={handleToggleAgendaDone}
            onDeleteAgenda={handleDeleteAgenda}
            onSendAgendaToWhatsApp={handleSendAgendaToWhatsApp}
          />
        )}
      </main>

      {/* App Footer (also printed on non-receipt documents) */}
      <footer className="app-print-footer border-t border-[#E4E7EC] bg-white/80 px-4 pt-4 pb-24 text-center text-xs font-medium text-[#667085] md:pb-5">
        <p className="tracking-tight">{getAppCreditFooter(settings.storeName)}</p>
      </footer>

      {/* Mobile Bottom Navigation Bar (5 roomy items, 56px + safe area) */}
      <nav
        className="no-print fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[#E4E7EC] bg-white/95 backdrop-blur-md pb-safe md:hidden"
        aria-label="Navigasi bawah"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#0F766E]' : 'text-[#667085]'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
              <span className="truncate max-w-full px-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Floating WhatsApp CTA connected directly to Calendar Agendas */}
      <FloatingWhatsApp
        isOpen={waOpen}
        onToggle={() => setWaOpen((o) => !o)}
        onClose={() => setWaOpen(false)}
        settings={settings}
        activeAgenda={waActiveAgenda}
        upcomingAgendas={upcomingAgendas}
        todayRevenue={todayQuickStats.revenue}
        todayTrxCount={todayQuickStats.count}
        onClearActiveAgenda={() => setWaActiveAgenda(null)}
        onGoToAgenda={() => setView('agenda')}
      />

      {/* Multi-device PWA Install Guide Modal */}
      <PWAInstallModal
        open={installModalOpen}
        platform={pwa.platform}
        platformLabel={pwa.platformLabel}
        isInstallable={pwa.isInstallable}
        isInstalled={pwa.isInstalled}
        onInstall={pwa.install}
        onClose={() => setInstallModalOpen(false)}
      />

      {/* Store Location Google Map Modal */}
      <StoreMapModal
        open={storeMapOpen}
        storeName={settings.storeName}
        address={settings.address}
        onClose={() => setStoreMapOpen(false)}
        onEditLocation={() => {
          setSettingsTabRequest({ tab: 'lokasi', key: Date.now() });
          setView('pengaturan');
        }}
      />

      {/* Interactive Onboarding Tour Modal */}
      <OnboardingTourModal
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onComplete={() => showToast('Tur panduan fitur pemula selesai!', 'success')}
      />

      {/* Tutup Shift Kasir Modal */}
      <TutupShiftModal
        open={shiftModalOpen}
        onClose={() => setShiftModalOpen(false)}
        transactions={transactions}
        shifts={shifts}
        settings={settings}
        onSaveShift={(record) => {
          setShifts((prev) => [record, ...prev].slice(0, 120));
          if (cloudUser && cloudUser.emailVerified) {
            void pushShiftToCloud(cloudUser.uid, record).catch(() => {});
          }
        }}
        onNotify={showToast}
      />

      {/* Offline Mode Indicator */}
      <OfflineBanner />

      {/* Printable Receipt Modal with Confetti Celebration Card */}
      <ReceiptModal
        transaction={activeReceipt}
        settings={settings}
        showCelebration={celebrateReceipt}
        autoPrint={shouldAutoPrintReceipt}
        onNotify={showToast}
        onClose={() => {
          setActiveReceipt(null);
          setCelebrateReceipt(false);
          setShouldAutoPrintReceipt(false);
        }}
      />

      {/* Action Feedback Toast */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`no-print toast-in fixed left-1/2 top-[110px] md:top-[70px] z-[60] flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-lg ${
            toast.tone === 'error'
              ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
              : toast.tone === 'success'
              ? 'border-[#99F6E4] bg-[#0F766E] text-white'
              : 'border-[#101828]/15 bg-[#101828] text-white'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#CCFBF1]" aria-hidden="true" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
          )}
          <span className="leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-80 transition-opacity hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
