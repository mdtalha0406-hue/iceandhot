export type MenuCategory =
  | 'Snacks & Sandwiches'
  | 'Momos'
  | 'Traditional Snacks'
  | 'French Fries'
  | 'Nuggets'
  | 'Soups'
  | 'Fresh Juices'
  | 'Milkshakes';

export const MENU_CATEGORY_ORDER: MenuCategory[] = [
  'Snacks & Sandwiches',
  'Momos',
  'Traditional Snacks',
  'French Fries',
  'Nuggets',
  'Soups',
  'Fresh Juices',
  'Milkshakes',
];

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  description: string;
  image?: string;
  isHot?: boolean;
  isIced?: boolean;
  isSignature?: boolean;
  isVeg: boolean;
  available: boolean;
  calories?: string;
}

export type OrderType = 'Dine-In' | 'Takeaway' | 'Swiggy' | 'Zomato';
export type PaymentMode = 'Cash' | 'UPI' | 'Card';

export interface BillItem {
  itemId: string;
  name: string;
  category: MenuCategory;
  price: number;
  qty: number;
}

export interface Bill {
  id: string;
  billNumber: string;
  tokenNumber: number;
  createdAt: string; // ISO string
  dateKey: string;   // YYYY-MM-DD (local)
  items: BillItem[];
  subtotal: number;
  discountType: 'flat' | 'percent';
  discountValue: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  parcelCharge?: number;
  total: number;
  orderType: OrderType;
  paymentMode: PaymentMode;
  customerName?: string;
  customerPhone?: string;
  note?: string;
  status: 'paid' | 'void';
  isSample?: boolean;
}

export type ExpenseCategory =
  | 'Milk & Dairy'
  | 'Coffee & Syrups'
  | 'Fresh Fruits & Veg'
  | 'Snacks & Groceries'
  | 'Cups & Packaging'
  | 'Staff Wages'
  | 'Rent & Utilities'
  | 'Maintenance'
  | 'Other';

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  dateKey: string; // YYYY-MM-DD
  createdAt: string;
  paymentMode: PaymentMode;
  note?: string;
  isSample?: boolean;
}

export interface PreOrder {
  id: string;
  referenceCode: string;
  customerName: string;
  phone: string;
  occasion: string;
  eventDate: string;
  guestCount: number;
  itemsSummary: string;
  createdAt: string;
  status: 'new' | 'confirmed' | 'completed';
}

export interface WebsiteImages {
  hero: string;
  snacks: string;
  momos: string;
  juices: string;
  milkshakes: string;
  coffee?: string;
  catering: string;
  menuCard: string;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  city: string;
  hours: string;
  announcementBanner?: string;
  mapLat: number;
  mapLng: number;
  swiggyUrl: string;
  zomatoUrl: string;
  gstNumber: string;
  fssaiNumber: string;
  certifications: string[];
  websiteImages: WebsiteImages;
  defaultTaxPercent: number;
  printerWidth: '2in' | '58mm' | '80mm';
  receiptFooter: string;
  autoPrintOnSave: boolean;
  dailyBillGoal: number;
  currencySymbol: string;
  parcelChargeAmount?: number;
}

export interface AdminAuthConfig {
  username: string;
  passwordHash: string;
  recoveryPinHash: string;
  securityHint: string;
}

export type AppView = 'website' | 'billing';
export type BillingTab = 'pos' | 'analytics' | 'expenses' | 'history' | 'menu' | 'preorders' | 'settings';
