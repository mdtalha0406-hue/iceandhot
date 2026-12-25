import type { AdminAuthConfig, Bill, Expense, MenuItem, PreOrder, ShopSettings } from '../types';
import {
  DEFAULT_AUTH,
  DEFAULT_SETTINGS,
  MENU_SEED_VERSION,
  SAMPLE_PREORDERS,
  SEED_MENU,
  buildSampleBills,
  buildSampleExpenses,
} from '../data/seedData';

const DB_NAME = 'ice_and_hot_pos_db';
const DB_VERSION = 2;
const SETTINGS_KEY = 'icehot_settings_v1';
const AUTH_KEY = 'icehot_auth_v1';
const SEEDED_KEY = 'icehot_seeded_v1';
const MENU_VERSION_KEY = 'icehot_menu_version';
const ADMIN_SESSION_KEY = 'icehot_admin_session_v1';

const STORES = {
  menu: 'menu',
  bills: 'bills',
  expenses: 'expenses',
  preorders: 'preorders',
  settings: 'settings',
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.menu)) {
        db.createObjectStore(STORES.menu, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.bills)) {
        const billStore = db.createObjectStore(STORES.bills, { keyPath: 'id' });
        billStore.createIndex('dateKey', 'dateKey', { unique: false });
        billStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.expenses)) {
        const expStore = db.createObjectStore(STORES.expenses, { keyPath: 'id' });
        expStore.createIndex('dateKey', 'dateKey', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.preorders)) {
        db.createObjectStore(STORES.preorders, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.settings)) {
        db.createObjectStore(STORES.settings, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result as T[]);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function putInStore<T>(storeName: StoreName, value: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function bulkPutInStore<T>(storeName: StoreName, values: T[]): Promise<void> {
  if (values.length === 0) return;
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const v of values) store.put(v);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteFromStore(storeName: StoreName, id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function clearStore(storeName: StoreName): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function loadSettings(): ShopSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    const migratedHours =
      !parsed.hours || parsed.hours === '8:00 AM – 10:30 PM Daily'
        ? DEFAULT_SETTINGS.hours
        : parsed.hours;
    const isOldAddress =
      !parsed.address || /cathedral road/i.test(String(parsed.address));
    const isOldPhone =
      !parsed.phone || /\+91\s*98401\s*44580/.test(String(parsed.phone));
    const isOldEmail =
      parsed.email === 'hello@iceandhotcafe.in';
    const isOldCoords =
      parsed.mapLat === 13.0493 && parsed.mapLng === 80.2518;
    const normalizedAddress = String(parsed.address || '').replace(/nedungundrum/gi, 'Nedungundram');
    const normalizedLandmark = String(parsed.landmark || '').replace(/nedungundrum/gi, 'Nedungundram');
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      phone: isOldPhone ? DEFAULT_SETTINGS.phone : parsed.phone,
      email: isOldEmail ? '' : (parsed.email ?? ''),
      address: isOldAddress ? DEFAULT_SETTINGS.address : normalizedAddress,
      landmark: isOldAddress ? DEFAULT_SETTINGS.landmark : normalizedLandmark,
      city: isOldAddress ? DEFAULT_SETTINGS.city : parsed.city,
      mapLat: isOldCoords ? DEFAULT_SETTINGS.mapLat : (parsed.mapLat ?? DEFAULT_SETTINGS.mapLat),
      mapLng: isOldCoords ? DEFAULT_SETTINGS.mapLng : (parsed.mapLng ?? DEFAULT_SETTINGS.mapLng),
      hours: migratedHours,
      announcementBanner:
        typeof parsed.announcementBanner === 'string'
          ? parsed.announcementBanner
          : DEFAULT_SETTINGS.announcementBanner,
      parcelChargeAmount:
        typeof parsed.parcelChargeAmount === 'number'
          ? parsed.parcelChargeAmount
          : DEFAULT_SETTINGS.parcelChargeAmount,
      websiteImages: {
        ...DEFAULT_SETTINGS.websiteImages,
        ...(parsed.websiteImages || {}),
        momos:
          typeof parsed.websiteImages?.momos === 'string'
            ? parsed.websiteImages.momos
            : DEFAULT_SETTINGS.websiteImages.momos,
        menuCard:
          typeof parsed.websiteImages?.menuCard === 'string'
            ? parsed.websiteImages.menuCard
            : DEFAULT_SETTINGS.websiteImages.menuCard,
      },
      certifications: Array.isArray(parsed.certifications)
        ? parsed.certifications
        : DEFAULT_SETTINGS.certifications,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function normalizeSettings(raw: Partial<ShopSettings>): ShopSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    announcementBanner:
      typeof raw.announcementBanner === 'string'
        ? raw.announcementBanner
        : DEFAULT_SETTINGS.announcementBanner,
    parcelChargeAmount:
      typeof raw.parcelChargeAmount === 'number'
        ? raw.parcelChargeAmount
        : DEFAULT_SETTINGS.parcelChargeAmount,
    websiteImages: {
      ...DEFAULT_SETTINGS.websiteImages,
      ...(raw.websiteImages || {}),
      momos:
        typeof raw.websiteImages?.momos === 'string'
          ? raw.websiteImages.momos
          : DEFAULT_SETTINGS.websiteImages.momos,
      menuCard:
        typeof raw.websiteImages?.menuCard === 'string'
          ? raw.websiteImages.menuCard
          : DEFAULT_SETTINGS.websiteImages.menuCard,
    },
    certifications: Array.isArray(raw.certifications)
      ? raw.certifications
      : DEFAULT_SETTINGS.certifications,
  };
}

export function saveSettings(settings: ShopSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // localStorage 5MB quota exceeded when many uploaded photos are stored; IndexedDB holds the full copy
  }
  void putInStore(STORES.settings, { id: 'shop_settings', data: settings }).catch(() => {
    // ignore IndexedDB errors
  });
}

export function loadAuthConfig(): AdminAuthConfig {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return DEFAULT_AUTH;
    return { ...DEFAULT_AUTH, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_AUTH;
  }
}

export function saveAuthConfig(config: AdminAuthConfig): void {
  localStorage.setItem(AUTH_KEY, JSON.stringify(config));
}

export function getAdminSession(): boolean {
  try {
    return localStorage.getItem(ADMIN_SESSION_KEY) === 'active';
  } catch {
    return false;
  }
}

export function setAdminSession(active: boolean): void {
  try {
    if (active) {
      localStorage.setItem(ADMIN_SESSION_KEY, 'active');
    } else {
      localStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export interface HydratedData {
  menu: MenuItem[];
  bills: Bill[];
  expenses: Expense[];
  preorders: PreOrder[];
  settings: ShopSettings;
  auth: AdminAuthConfig;
}

export async function initializeDatabase(): Promise<HydratedData> {
  const localSettings = loadSettings();
  let settings = localSettings;
  try {
    const idbSettingsRows = await getAllFromStore<{ id: string; data: Partial<ShopSettings> }>(
      STORES.settings
    );
    const idbRow = idbSettingsRows.find((r) => r.id === 'shop_settings');
    if (idbRow?.data) {
      settings = normalizeSettings(idbRow.data);
    }
  } catch {
    // Fallback to localStorage settings
  }
  const auth = loadAuthConfig();

  const alreadySeeded = (() => {
    try {
      return localStorage.getItem(SEEDED_KEY) === '1';
    } catch {
      return false;
    }
  })();

  const currentMenuVer = (() => {
    try {
      return localStorage.getItem(MENU_VERSION_KEY);
    } catch {
      return null;
    }
  })();

  if (!alreadySeeded || currentMenuVer !== MENU_SEED_VERSION) {
    try {
      await clearStore(STORES.menu);
      await bulkPutInStore(STORES.menu, SEED_MENU);
      if (!alreadySeeded) {
        await bulkPutInStore(STORES.bills, buildSampleBills());
        await bulkPutInStore(STORES.expenses, buildSampleExpenses());
        await bulkPutInStore(STORES.preorders, SAMPLE_PREORDERS);
      } else {
        // Refresh only sample bills/expenses when upgrading from v1 demo menu
        const existingBills = await getAllFromStore<Bill>(STORES.bills);
        for (const b of existingBills) {
          if (b.isSample) await deleteFromStore(STORES.bills, b.id);
        }
        await bulkPutInStore(STORES.bills, buildSampleBills());
        const existingExp = await getAllFromStore<Expense>(STORES.expenses);
        for (const e of existingExp) {
          if (e.isSample) await deleteFromStore(STORES.expenses, e.id);
        }
        await bulkPutInStore(STORES.expenses, buildSampleExpenses());
      }
      localStorage.setItem(SEEDED_KEY, '1');
      localStorage.setItem(MENU_VERSION_KEY, MENU_SEED_VERSION);
    } catch {
      // Fallback to in-memory seed if IndexedDB is blocked
    }
  }

  let menu = await getAllFromStore<MenuItem>(STORES.menu);
  if (menu.length === 0) {
    menu = SEED_MENU;
  }
  const bills = (await getAllFromStore<Bill>(STORES.bills)).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const expenses = (await getAllFromStore<Expense>(STORES.expenses)).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const preorders = (await getAllFromStore<PreOrder>(STORES.preorders)).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return { menu, bills, expenses, preorders, settings, auth };
}

export const dbActions = {
  saveMenuItem: (item: MenuItem) => putInStore(STORES.menu, item),
  deleteMenuItem: (id: string) => deleteFromStore(STORES.menu, id),
  saveBill: (bill: Bill) => putInStore(STORES.bills, bill),
  deleteBill: (id: string) => deleteFromStore(STORES.bills, id),
  saveExpense: (exp: Expense) => putInStore(STORES.expenses, exp),
  deleteExpense: (id: string) => deleteFromStore(STORES.expenses, id),
  savePreOrder: (po: PreOrder) => putInStore(STORES.preorders, po),
  deletePreOrder: (id: string) => deleteFromStore(STORES.preorders, id),
  async clearSampleData(): Promise<void> {
    const bills = await getAllFromStore<Bill>(STORES.bills);
    const expenses = await getAllFromStore<Expense>(STORES.expenses);
    for (const b of bills) {
      if (b.isSample) await deleteFromStore(STORES.bills, b.id);
    }
    for (const e of expenses) {
      if (e.isSample) await deleteFromStore(STORES.expenses, e.id);
    }
  },
  async resetAllData(payload: {
    menu: MenuItem[];
    bills: Bill[];
    expenses: Expense[];
    preorders: PreOrder[];
    settings: ShopSettings;
  }): Promise<void> {
    await clearStore(STORES.menu);
    await clearStore(STORES.bills);
    await clearStore(STORES.expenses);
    await clearStore(STORES.preorders);
    await bulkPutInStore(STORES.menu, payload.menu);
    await bulkPutInStore(STORES.bills, payload.bills);
    await bulkPutInStore(STORES.expenses, payload.expenses);
    await bulkPutInStore(STORES.preorders, payload.preorders);
    saveSettings(payload.settings);
    localStorage.setItem(SEEDED_KEY, '1');
  },
};
