import type { Bill, BillItem, Expense, MenuCategory, OrderType, PaymentMode, ShopSettings } from '../types';

export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCurrency(amount: number, symbol = '₹'): string {
  const isNeg = amount < 0;
  const rounded = Math.round(Math.abs(amount) * 100) / 100;
  const hasDecimals = Math.abs(rounded - Math.round(rounded)) > 0.001;
  return `${isNeg ? '-' : ''}${symbol}${rounded.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export interface BillTotalsInput {
  items: BillItem[];
  discountType: 'flat' | 'percent';
  discountValue: number;
  taxPercent: number;
  parcelCharge?: number;
}

export interface BillTotalsResult {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  parcelCharge: number;
  total: number;
  itemCount: number;
}

export function calculateBillTotals(input: BillTotalsInput): BillTotalsResult {
  const subtotal = roundMoney(
    input.items.reduce((sum, item) => sum + Math.max(0, item.price) * Math.max(0, item.qty), 0)
  );
  const itemCount = input.items.reduce((sum, item) => sum + Math.max(0, item.qty), 0);

  const rawDiscountVal = Math.max(0, Number.isFinite(input.discountValue) ? input.discountValue : 0);
  let discountAmount = 0;
  if (input.discountType === 'percent') {
    const pct = Math.min(100, rawDiscountVal);
    discountAmount = roundMoney((subtotal * pct) / 100);
  } else {
    discountAmount = roundMoney(Math.min(subtotal, rawDiscountVal));
  }

  const taxableAmount = roundMoney(Math.max(0, subtotal - discountAmount));
  const safeTax = Math.max(0, Math.min(50, Number.isFinite(input.taxPercent) ? input.taxPercent : 0));
  const taxAmount = roundMoney((taxableAmount * safeTax) / 100);
  const parcelCharge =
    itemCount > 0 ? roundMoney(Math.max(0, Number.isFinite(input.parcelCharge) ? (input.parcelCharge as number) : 0)) : 0;
  const total = Math.round(taxableAmount + taxAmount + parcelCharge);

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    parcelCharge,
    total,
    itemCount,
  };
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function generateBillIdentifiers(
  existingBillsForDay: Bill[],
  date: Date = new Date()
): { billNumber: string; tokenNumber: number; dateKey: string } {
  const dateKey = formatDateKey(date);
  const compactDate = dateKey.replace(/-/g, '');
  const maxToken = existingBillsForDay.reduce((max, b) => Math.max(max, b.tokenNumber || 0), 0);
  const tokenNumber = maxToken + 1;
  const padded = String(tokenNumber).padStart(3, '0');
  return {
    billNumber: `IH-${compactDate}-${padded}`,
    tokenNumber,
    dateKey,
  };
}

export interface AnalyticsSummary {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  billCount: number;
  avgBillValue: number;
  itemsSold: number;
  voidCount: number;
  hourlyRevenue: { hour: number; label: string; revenue: number; count: number }[];
  categoryBreakdown: { category: MenuCategory; revenue: number; qty: number; percent: number }[];
  paymentBreakdown: { mode: PaymentMode; revenue: number; count: number; percent: number }[];
  channelBreakdown: { channel: OrderType; revenue: number; count: number; percent: number }[];
  dailyTrend: { dateKey: string; label: string; revenue: number; expenses: number; bills: number }[];
  topItems: { name: string; category: MenuCategory; qty: number; revenue: number }[];
}

export function computeAnalytics(
  bills: Bill[],
  expenses: Expense[],
  daysForTrend = 7,
  referenceDate: Date = new Date()
): AnalyticsSummary {
  const paidBills = bills.filter((b) => b.status === 'paid');
  const voidCount = bills.length - paidBills.length;

  const totalRevenue = roundMoney(paidBills.reduce((s, b) => s + b.total, 0));
  const totalExpenses = roundMoney(expenses.reduce((s, e) => s + e.amount, 0));
  const netProfit = roundMoney(totalRevenue - totalExpenses);
  const billCount = paidBills.length;
  const avgBillValue = billCount > 0 ? Math.round(totalRevenue / billCount) : 0;

  let itemsSold = 0;
  const catMap = new Map<MenuCategory, { revenue: number; qty: number }>([
    ['Snacks & Sandwiches', { revenue: 0, qty: 0 }],
    ['Momos', { revenue: 0, qty: 0 }],
    ['Traditional Snacks', { revenue: 0, qty: 0 }],
    ['French Fries', { revenue: 0, qty: 0 }],
    ['Nuggets', { revenue: 0, qty: 0 }],
    ['Soups', { revenue: 0, qty: 0 }],
    ['Fresh Juices', { revenue: 0, qty: 0 }],
    ['Milkshakes', { revenue: 0, qty: 0 }],
  ]);
  const itemMap = new Map<string, { name: string; category: MenuCategory; qty: number; revenue: number }>();
  const payMap = new Map<PaymentMode, { revenue: number; count: number }>([
    ['UPI', { revenue: 0, count: 0 }],
    ['Cash', { revenue: 0, count: 0 }],
    ['Card', { revenue: 0, count: 0 }],
  ]);
  const chanMap = new Map<OrderType, { revenue: number; count: number }>([
    ['Dine-In', { revenue: 0, count: 0 }],
    ['Takeaway', { revenue: 0, count: 0 }],
    ['Swiggy', { revenue: 0, count: 0 }],
    ['Zomato', { revenue: 0, count: 0 }],
  ]);
  const hourBuckets = Array.from({ length: 12 }, (_, idx) => {
    const hour = idx + 10; // 10 AM to 9 PM shop hours
    const label =
      hour === 12 ? '12p' : hour > 12 ? `${hour - 12}p` : `${hour}a`;
    return { hour, label, revenue: 0, count: 0 };
  });

  for (const bill of paidBills) {
    const p = payMap.get(bill.paymentMode);
    if (p) {
      p.revenue = roundMoney(p.revenue + bill.total);
      p.count += 1;
    }
    const ch = chanMap.get(bill.orderType);
    if (ch) {
      ch.revenue = roundMoney(ch.revenue + bill.total);
      ch.count += 1;
    }

    const dt = new Date(bill.createdAt);
    const hr = dt.getHours();
    const bucket = hourBuckets.find((h) => h.hour === hr);
    if (bucket) {
      bucket.revenue = roundMoney(bucket.revenue + bill.total);
      bucket.count += 1;
    }

    for (const item of bill.items) {
      itemsSold += item.qty;
      const itemRev = item.price * item.qty;
      const cat = catMap.get(item.category);
      if (cat) {
        cat.revenue = roundMoney(cat.revenue + itemRev);
        cat.qty += item.qty;
      } else {
        catMap.set(item.category, { revenue: roundMoney(itemRev), qty: item.qty });
      }
      const existing = itemMap.get(item.name);
      if (existing) {
        existing.qty += item.qty;
        existing.revenue = roundMoney(existing.revenue + itemRev);
      } else {
        itemMap.set(item.name, {
          name: item.name,
          category: item.category,
          qty: item.qty,
          revenue: roundMoney(itemRev),
        });
      }
    }
  }

  const grossItemRev = Array.from(catMap.values()).reduce((s, c) => s + c.revenue, 0);
  const categoryBreakdown = Array.from(catMap.entries()).map(([category, v]) => ({
    category,
    revenue: v.revenue,
    qty: v.qty,
    percent: grossItemRev > 0 ? Math.round((v.revenue / grossItemRev) * 100) : 0,
  }));

  const paymentBreakdown = Array.from(payMap.entries()).map(([mode, v]) => ({
    mode,
    revenue: v.revenue,
    count: v.count,
    percent: totalRevenue > 0 ? Math.round((v.revenue / totalRevenue) * 100) : 0,
  }));

  const channelBreakdown = Array.from(chanMap.entries()).map(([channel, v]) => ({
    channel,
    revenue: v.revenue,
    count: v.count,
    percent: totalRevenue > 0 ? Math.round((v.revenue / totalRevenue) * 100) : 0,
  }));

  const dailyTrend: { dateKey: string; label: string; revenue: number; expenses: number; bills: number }[] = [];
  for (let i = daysForTrend - 1; i >= 0; i--) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - i);
    const dk = formatDateKey(d);
    const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const dayBills = paidBills.filter((b) => b.dateKey === dk);
    const dayExpenses = expenses.filter((e) => e.dateKey === dk);
    dailyTrend.push({
      dateKey: dk,
      label,
      revenue: roundMoney(dayBills.reduce((s, b) => s + b.total, 0)),
      expenses: roundMoney(dayExpenses.reduce((s, e) => s + e.amount, 0)),
      bills: dayBills.length,
    });
  }

  const topItems = Array.from(itemMap.values())
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, 6);

  return {
    totalRevenue,
    totalExpenses,
    netProfit,
    billCount,
    avgBillValue,
    itemsSold,
    voidCount,
    hourlyRevenue: hourBuckets,
    categoryBreakdown,
    paymentBreakdown,
    channelBreakdown,
    dailyTrend,
    topItems,
  };
}

export function formatThermalReceiptText(bill: Bill, settings: ShopSettings): string {
  const width = settings.printerWidth === '2in' ? 28 : settings.printerWidth === '58mm' ? 32 : 42;
  const line = '-'.repeat(width);
  const dbl = '='.repeat(width);
  const centerLines = (txt: string): string[] => {
    const words = txt.split(/\s+/).filter(Boolean);
    if (words.length === 0) return [''];
    const lines: string[] = [];
    let current = '';
    for (const w of words) {
      if (!current) {
        current = w.length > width ? w.slice(0, width) : w;
      } else if (current.length + 1 + w.length <= width) {
        current += ' ' + w;
      } else {
        lines.push(current);
        current = w.length > width ? w.slice(0, width) : w;
      }
    }
    if (current) lines.push(current);
    return lines.map((l) => {
      const pad = Math.floor((width - l.length) / 2);
      return ' '.repeat(Math.max(0, pad)) + l;
    });
  };
  const pair = (left: string, right: string) => {
    const maxLeft = Math.max(1, width - right.length - 1);
    const l = left.length > maxLeft ? left.slice(0, maxLeft) : left;
    const gap = Math.max(1, width - l.length - right.length);
    return `${l}${' '.repeat(gap)}${right}`;
  };

  const wrapText = (txt: string): string[] => {
    const words = txt.split(/\s+/).filter(Boolean);
    if (words.length === 0) return [''];
    const lines: string[] = [];
    let current = '';
    for (const w of words) {
      if (!current) {
        current = w.length > width ? w.slice(0, width) : w;
      } else if (current.length + 1 + w.length <= width) {
        current += ' ' + w;
      } else {
        lines.push(current);
        current = w.length > width ? w.slice(0, width) : w;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  const dt = new Date(bill.createdAt);
  const dateStr = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

  const out: string[] = [
    ...centerLines(settings.shopName.toUpperCase()),
    ...centerLines(settings.tagline),
    ...centerLines(`${settings.landmark}, ${settings.city}`),
    ...centerLines(`Ph: ${settings.phone}`),
  ];
  if (settings.gstNumber.trim()) {
    out.push(...centerLines(`GSTIN: ${settings.gstNumber.trim()}`));
  }
  out.push(dbl);
  if (width <= 28) {
    out.push(pair(bill.billNumber, `T#${bill.tokenNumber}`));
  } else {
    out.push(pair(`Bill: ${bill.billNumber}`, `Token #${bill.tokenNumber}`));
  }
  out.push(pair(dateStr, timeStr));
  out.push(pair(`Type: ${bill.orderType}`, `Paid: ${bill.paymentMode}`));
  if (bill.customerName) {
    out.push(...wrapText(`Cust: ${bill.customerName}${bill.customerPhone ? ` (${bill.customerPhone})` : ''}`));
  }
  out.push(line);
  out.push(pair('ITEM', 'QTY   AMT'));
  out.push(line);

  for (const item of bill.items) {
    const amt = (item.price * item.qty).toFixed(0);
    const rightCol = `${String(item.qty).padStart(2)}  ${amt.padStart(5)}`;
    out.push(pair(item.name, rightCol));
    if (item.qty > 1) {
      out.push(`  @ ${settings.currencySymbol}${item.price} each`);
    }
  }

  out.push(line);
  out.push(pair('Subtotal', `${settings.currencySymbol}${bill.subtotal.toFixed(2)}`));
  if (bill.discountAmount > 0) {
    const dLabel =
      bill.discountType === 'percent' ? `Discount (${bill.discountValue}%)` : 'Discount';
    out.push(pair(dLabel, `-${settings.currencySymbol}${bill.discountAmount.toFixed(2)}`));
  }
  if (bill.taxAmount > 0) {
    out.push(pair(`GST (${bill.taxPercent}%)`, `${settings.currencySymbol}${bill.taxAmount.toFixed(2)}`));
  }
  if (bill.parcelCharge && bill.parcelCharge > 0) {
    out.push(pair('Parcel Charge', `${settings.currencySymbol}${bill.parcelCharge.toFixed(2)}`));
  }
  out.push(dbl);
  out.push(pair('GRAND TOTAL', `${settings.currencySymbol}${bill.total.toFixed(2)}`));
  out.push(dbl);
  if (bill.note) {
    out.push(...wrapText(`Note: ${bill.note}`));
    out.push(line);
  }
  out.push(...centerLines(settings.receiptFooter));
  out.push('\n\n\n');
  return out.join('\n');
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function billsToCsv(bills: Bill[]): string {
  const headers = [
    'Bill Number',
    'Token',
    'Date',
    'Time',
    'Order Type',
    'Payment Mode',
    'Items',
    'Subtotal',
    'Discount',
    'Tax',
    'Total',
    'Status',
    'Customer',
    'Phone',
  ];
  const rows = bills.map((b) => {
    const dt = new Date(b.createdAt);
    const itemsStr = b.items.map((i) => `${i.name} x${i.qty}`).join('; ');
    return [
      b.billNumber,
      b.tokenNumber,
      b.dateKey,
      dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
      b.orderType,
      b.paymentMode,
      itemsStr,
      b.subtotal.toFixed(2),
      b.discountAmount.toFixed(2),
      b.taxAmount.toFixed(2),
      b.total.toFixed(2),
      b.status,
      b.customerName || '',
      b.customerPhone || '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });
  return [headers.join(','), ...rows].join('\n');
}

export function expensesToCsv(expenses: Expense[]): string {
  const headers = ['Date', 'Title', 'Category', 'Amount', 'Payment Mode', 'Note'];
  const rows = expenses.map((e) =>
    [e.dateKey, e.title, e.category, e.amount.toFixed(2), e.paymentMode, e.note || '']
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function hashSimple(text: string): string {
  // Fast deterministic offline hash (FNV-1a 32-bit salted) for local admin lock
  const input = `icehot::v1::${text.trim()}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
