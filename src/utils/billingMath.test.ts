import test from 'node:test';
import assert from 'node:assert/strict';
import {
  billsToCsv,
  calculateBillTotals,
  computeAnalytics,
  formatCurrency,
  formatDateKey,
  formatThermalReceiptText,
  generateBillIdentifiers,
  hashSimple,
} from './billingMath';
import type { Bill, Expense, ShopSettings } from '../types';

const sampleSettings: ShopSettings = {
  shopName: 'Ice & Hot',
  tagline: 'Fresh Juices and Healthy Snacks',
  phone: '+91 90430 12921',
  email: '',
  address: 'No. 1, 2, Devaraja Nagar, Nedungundram',
  landmark: 'Chennai',
  city: 'Tamil Nadu 600127',
  hours: '10:30 AM – 9:00 PM Daily',
  mapLat: 12.8847,
  mapLng: 80.1136,
  swiggyUrl: 'https://www.swiggy.com',
  zomatoUrl: 'https://www.zomato.com',
  gstNumber: '',
  fssaiNumber: 'FSSAI Reg. Pending',
  certifications: ['Freshly Prepared to Order'],
  websiteImages: {
    hero: '',
    snacks: '',
    momos: '',
    juices: '',
    milkshakes: '',
    coffee: '',
    catering: '',
    menuCard: '',
  },
  defaultTaxPercent: 5,
  printerWidth: '2in',
  receiptFooter: 'Thank you for visiting Ice & Hot!',
  autoPrintOnSave: true,
  dailyBillGoal: 300,
  currencySymbol: '₹',
  parcelChargeAmount: 5,
};

test('calculateBillTotals computes subtotal, flat discount, GST, parcel charge, and rounded total', () => {
  const result = calculateBillTotals({
    items: [
      { itemId: '1', name: 'Paneer Sandwich', category: 'Snacks & Sandwiches', price: 50, qty: 2 },
      { itemId: '2', name: 'ABC Juice', category: 'Fresh Juices', price: 60, qty: 1 },
    ],
    discountType: 'flat',
    discountValue: 10,
    taxPercent: 5,
    parcelCharge: 5,
  });
  assert.equal(result.subtotal, 160);
  assert.equal(result.discountAmount, 10);
  assert.equal(result.taxableAmount, 150);
  assert.equal(result.taxAmount, 7.5);
  assert.equal(result.parcelCharge, 5);
  assert.equal(result.total, 163);
  assert.equal(result.itemCount, 3);
});

test('calculateBillTotals clamps percent discounts and ignores parcel charge on empty cart', () => {
  const capped = calculateBillTotals({
    items: [{ itemId: '1', name: 'Veg. Soup', category: 'Soups', price: 40, qty: 1 }],
    discountType: 'percent',
    discountValue: 150,
    taxPercent: 5,
  });
  assert.equal(capped.discountAmount, 40);
  assert.equal(capped.total, 0);

  const empty = calculateBillTotals({
    items: [],
    discountType: 'flat',
    discountValue: 50,
    taxPercent: 5,
    parcelCharge: 5,
  });
  assert.equal(empty.subtotal, 0);
  assert.equal(empty.discountAmount, 0);
  assert.equal(empty.parcelCharge, 0);
  assert.equal(empty.total, 0);
});

test('generateBillIdentifiers increments daily token sequentially for 300+ bills', () => {
  const fixedDate = new Date(2026, 11, 23, 14, 30, 0);
  const existing = Array.from({ length: 299 }, (_, i) => ({
    id: `b-${i}`,
    tokenNumber: i + 1,
    billNumber: `IH-20261223-${String(i + 1).padStart(3, '0')}`,
  })) as Bill[];

  const next = generateBillIdentifiers(existing, fixedDate);
  assert.equal(next.dateKey, '2026-12-23');
  assert.equal(next.tokenNumber, 300);
  assert.equal(next.billNumber, 'IH-20261223-300');
});

test('computeAnalytics excludes void bills and calculates net profit accurately', () => {
  const today = new Date(2026, 11, 23, 15, 0, 0);
  const dk = formatDateKey(today);
  const bills: Bill[] = [
    {
      id: 'b1',
      billNumber: 'IH-20261223-001',
      tokenNumber: 1,
      createdAt: today.toISOString(),
      dateKey: dk,
      items: [{ itemId: 'm1', name: 'Veg. Momos Steamed (5 pcs)', category: 'Momos', price: 90, qty: 2 }],
      subtotal: 180,
      discountType: 'flat',
      discountValue: 0,
      discountAmount: 0,
      taxPercent: 0,
      taxAmount: 0,
      total: 180,
      orderType: 'Dine-In',
      paymentMode: 'UPI',
      status: 'paid',
    },
    {
      id: 'b2',
      billNumber: 'IH-20261223-002',
      tokenNumber: 2,
      createdAt: today.toISOString(),
      dateKey: dk,
      items: [{ itemId: 's1', name: 'Belgian Dark Choco Shake', category: 'Milkshakes', price: 120, qty: 1 }],
      subtotal: 120,
      discountType: 'flat',
      discountValue: 0,
      discountAmount: 0,
      taxPercent: 0,
      taxAmount: 0,
      total: 120,
      orderType: 'Swiggy',
      paymentMode: 'Cash',
      status: 'void',
    },
  ];
  const expenses: Expense[] = [
    {
      id: 'e1',
      title: 'Fresh Milk',
      category: 'Milk & Dairy',
      amount: 80,
      dateKey: dk,
      createdAt: today.toISOString(),
      paymentMode: 'Cash',
    },
  ];

  const summary = computeAnalytics(bills, expenses, 7, today);
  assert.equal(summary.totalRevenue, 180);
  assert.equal(summary.totalExpenses, 80);
  assert.equal(summary.netProfit, 100);
  assert.equal(summary.billCount, 1);
  assert.equal(summary.voidCount, 1);
  assert.equal(summary.itemsSold, 2);
  assert.equal(summary.topItems[0].name, 'Veg. Momos Steamed (5 pcs)');
});

test('formatThermalReceiptText includes header, itemized lines, parcel charge, and grand total', () => {
  const bill: Bill = {
    id: 'b1',
    billNumber: 'IH-20261223-007',
    tokenNumber: 7,
    createdAt: new Date(2026, 11, 23, 11, 15, 0).toISOString(),
    dateKey: '2026-12-23',
    items: [{ itemId: 'j1', name: 'Avocado Juice', category: 'Fresh Juices', price: 80, qty: 2 }],
    subtotal: 160,
    discountType: 'flat',
    discountValue: 10,
    discountAmount: 10,
    taxPercent: 0,
    taxAmount: 0,
    parcelCharge: 5,
    total: 155,
    orderType: 'Takeaway',
    paymentMode: 'UPI',
    status: 'paid',
  };
  const text = formatThermalReceiptText(bill, sampleSettings);
  assert.ok(text.includes('ICE & HOT'));
  assert.ok(text.includes('IH-20261223-007'));
  assert.ok(text.includes('Avocado Juice'));
  assert.ok(text.includes('Parcel Charge'));
  assert.ok(text.includes('155.00'));
  assert.ok(text.includes('Thank you for visiting'));
});

test('billsToCsv escapes commas and quotes properly', () => {
  const bill: Bill = {
    id: 'b1',
    billNumber: 'IH-20261223-001',
    tokenNumber: 1,
    createdAt: new Date(2026, 11, 23, 11, 0, 0).toISOString(),
    dateKey: '2026-12-23',
    items: [{ itemId: 'j1', name: 'Lime Juice, Sweet', category: 'Fresh Juices', price: 50, qty: 1 }],
    subtotal: 50,
    discountType: 'flat',
    discountValue: 0,
    discountAmount: 0,
    taxPercent: 0,
    taxAmount: 0,
    total: 50,
    orderType: 'Dine-In',
    paymentMode: 'Cash',
    customerName: 'Arun "Chef"',
    status: 'paid',
  };
  const csv = billsToCsv([bill]);
  assert.ok(csv.includes('"Lime Juice, Sweet x1"'));
  assert.ok(csv.includes('"Arun ""Chef"""'));
});

test('hashSimple is deterministic and distinguishes inputs', () => {
  assert.equal(hashSimple('icehot2026'), hashSimple('icehot2026'));
  assert.notEqual(hashSimple('icehot2026'), hashSimple('wrongpass'));
});

test('formatCurrency puts minus sign before symbol for negative amounts', () => {
  assert.equal(formatCurrency(-460, '₹'), '-₹460');
  assert.equal(formatCurrency(1250, '₹'), '₹1,250');
});

test('2in thermal receipt wraps all lines within 28 columns', () => {
  const bill: Bill = {
    id: 'b-2in',
    billNumber: 'IH-20261223-012',
    tokenNumber: 12,
    createdAt: new Date(2026, 11, 23, 12, 0, 0).toISOString(),
    dateKey: '2026-12-23',
    items: [{ itemId: 'm4', name: 'Corn-Cheese Momos Fried (5 pcs)', category: 'Momos', price: 100, qty: 2 }],
    subtotal: 200,
    discountType: 'flat',
    discountValue: 0,
    discountAmount: 0,
    taxPercent: 0,
    taxAmount: 0,
    parcelCharge: 5,
    total: 205,
    orderType: 'Takeaway',
    paymentMode: 'UPI',
    status: 'paid',
  };
  const text = formatThermalReceiptText(bill, { ...sampleSettings, printerWidth: '2in' });
  const lines = text.split('\n');
  for (const line of lines) {
    assert.ok(line.length <= 28, `Line exceeded 28 chars: "${line}" (${line.length})`);
  }
});
