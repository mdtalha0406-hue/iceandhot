import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  MENU_CATEGORY_ORDER,
  type Bill,
  type BillItem,
  type MenuCategory,
  type MenuItem,
  type OrderType,
  type PaymentMode,
  type ShopSettings,
} from '../../types';
import { calculateBillTotals, formatCurrency, generateBillIdentifiers } from '../../utils/billingMath';

interface POSViewProps {
  menu: MenuItem[];
  todayBills: Bill[];
  settings: ShopSettings;
  onSaveBill: (bill: Bill, shouldPrint: boolean) => Promise<void>;
}

const POS_CATEGORIES: ('All' | MenuCategory)[] = ['All', ...MENU_CATEGORY_ORDER];

const SHORT_CAT_LABEL: Record<'All' | MenuCategory, string> = {
  All: 'All Items',
  'Snacks & Sandwiches': 'Sandwiches',
  Momos: 'Momos',
  'Traditional Snacks': 'Traditional',
  'French Fries': 'Fries',
  Nuggets: 'Nuggets',
  Soups: 'Soups',
  'Fresh Juices': 'Juices',
  Milkshakes: 'Milkshakes',
};

const ORDER_TYPES: OrderType[] = ['Dine-In', 'Takeaway', 'Swiggy', 'Zomato'];
const PAYMENT_MODES: PaymentMode[] = ['UPI', 'Cash', 'Card'];

export const POSView: React.FC<POSViewProps> = ({
  menu,
  todayBills,
  settings,
  onSaveBill,
}) => {
  const [category, setCategory] = useState<'All' | MenuCategory>('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<BillItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>('Dine-In');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [addParcelFee, setAddParcelFee] = useState(false);
  const [discountType, setDiscountType] = useState<'flat' | 'percent'>('flat');
  const [discountValue, setDiscountValue] = useState<string>('');
  const [applyTax, setApplyTax] = useState(settings.defaultTaxPercent > 0);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [note, setNote] = useState('');
  const [showGuestFields, setShowGuestFields] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const searchRef = useRef<HTMLInputElement>(null);
  const parcelAmount = settings.parcelChargeAmount ?? 5;

  const handleOrderTypeChange = (next: OrderType) => {
    setOrderType(next);
    setAddParcelFee(next === 'Takeaway');
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu
      .filter((item) => {
        if (!item.available) return false;
        if (category !== 'All' && item.category !== category) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const ra = MENU_CATEGORY_ORDER.indexOf(a.category);
        const rb = MENU_CATEGORY_ORDER.indexOf(b.category);
        return (ra === -1 ? 99 : ra) - (rb === -1 ? 99 : rb);
      });
  }, [menu, category, search]);

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cart) map.set(c.itemId, c.qty);
    return map;
  }, [cart]);

  const parsedDiscount = parseFloat(discountValue) || 0;
  const taxPercent = applyTax ? settings.defaultTaxPercent || 5 : 0;
  const parcelCharge = addParcelFee && cart.length > 0 ? parcelAmount : 0;

  const totals = useMemo(
    () =>
      calculateBillTotals({
        items: cart,
        discountType,
        discountValue: parsedDiscount,
        taxPercent,
        parcelCharge,
      }),
    [cart, discountType, parsedDiscount, taxPercent, parcelCharge]
  );

  const nextIds = useMemo(
    () => generateBillIdentifiers(todayBills),
    [todayBills]
  );

  const addToCart = (item: MenuItem) => {
    setError('');
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.itemId === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          category: item.category,
          price: item.price,
          qty: 1,
        },
      ];
    });
  };

  const updateQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.itemId === itemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cancelBill = () => {
    setCart([]);
    setDiscountValue('');
    setCustomerName('');
    setCustomerPhone('');
    setNote('');
    setShowGuestFields(false);
    setOrderType('Dine-In');
    setAddParcelFee(false);
    setError('');
    setMobileCartOpen(false);
  };

  const handleCheckout = async (shouldPrint: boolean) => {
    if (cart.length === 0) {
      setError('Tap items on the left to add them to this bill.');
      return;
    }
    if (saving) return;
    setSaving(true);
    setError('');

    const ids = generateBillIdentifiers(todayBills);
    const bill: Bill = {
      id: `bill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      billNumber: ids.billNumber,
      tokenNumber: ids.tokenNumber,
      createdAt: new Date().toISOString(),
      dateKey: ids.dateKey,
      items: cart,
      subtotal: totals.subtotal,
      discountType,
      discountValue: parsedDiscount,
      discountAmount: totals.discountAmount,
      taxPercent,
      taxAmount: totals.taxAmount,
      parcelCharge: totals.parcelCharge,
      total: totals.total,
      orderType,
      paymentMode,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      note: note.trim() || undefined,
      status: 'paid',
    };

    try {
      await onSaveBill(bill, shouldPrint);
      setCart([]);
      setDiscountValue('');
      setCustomerName('');
      setCustomerPhone('');
      setNote('');
      setShowGuestFields(false);
      setOrderType('Dine-In');
      setAddParcelFee(false);
      setMobileCartOpen(false);
    } catch {
      setError('Could not save the bill. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'F8') {
        e.preventDefault();
        if (cart.length > 0) void handleCheckout(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Strictly bounded flex column so Save & Print + Cancel remain permanently pinned
  const renderCartPanel = () => (
    <div className="flex flex-col h-full min-h-0 bg-white border border-[#E5DDD0] rounded-2xl overflow-hidden">
      {/* 1. Fixed Top Header */}
      <div className="shrink-0 px-4 py-3.5 border-b border-[#EAE3D7] bg-[#FAF7F1] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-[#1F1D1A] tabular-nums">
              Token #{nextIds.tokenNumber}
              <span className="text-xs font-medium text-[#5C544B] ml-2">
                {nextIds.billNumber}
              </span>
            </p>
            <p className="text-xs text-[#5C544B] tabular-nums">
              {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'} in current bill
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileCartOpen(false)}
            aria-label="Close bill panel"
            className="lg:hidden p-2 rounded-lg text-[#5C544B] hover:bg-[#F0EAE0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Order Channel */}
        <div className="grid grid-cols-4 gap-1 bg-[#F8F4EC] border border-[#E5DDD0] p-1 rounded-lg">
          {ORDER_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => handleOrderTypeChange(type)}
              className={`py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                orderType === type
                  ? 'bg-[#C98E23] text-white'
                  : 'text-[#5C544B] hover:text-[#1F1D1A]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Payment Mode */}
        <div className="grid grid-cols-3 gap-1.5">
          {PAYMENT_MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setPaymentMode(mode)}
              className={`py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                paymentMode === mode
                  ? 'bg-[#0B2E8A] border-[#0B2E8A] text-white'
                  : 'bg-white border-[#E5DDD0] text-[#3A332B] hover:bg-[#F8F4EC]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Scrollable Middle Items List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-1.5">
        {cart.length === 0 ? (
          <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center text-[#5C544B] px-4 py-6">
            <ShoppingBag className="w-8 h-8 mb-2 opacity-30" />
            <p className="text-sm font-semibold text-[#1F1D1A]">No items added yet</p>
            <p className="text-xs mt-1">
              Tap sandwiches, momos, juices, or shakes to start billing.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#F8F4EC]">
            {cart.map((item) => (
              <li key={item.itemId} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1 pr-1">
                  <p className="text-[13px] font-semibold text-[#1F1D1A] leading-snug line-clamp-2">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-[#5C544B] tabular-nums">
                    {formatCurrency(item.price, settings.currencySymbol)} each
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${item.name}`}
                    onClick={() => updateQty(item.itemId, -1)}
                    className="w-7 h-7 rounded-md border border-[#E5DDD0] flex items-center justify-center text-[#1F1D1A] hover:bg-[#F8F4EC] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-xs font-bold tabular-nums text-[#1F1D1A]">
                    {item.qty}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${item.name}`}
                    onClick={() => updateQty(item.itemId, 1)}
                    className="w-7 h-7 rounded-md border border-[#E5DDD0] flex items-center justify-center text-[#1F1D1A] hover:bg-[#F8F4EC] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="w-14 text-right text-[13px] font-bold text-[#1F1D1A] tabular-nums shrink-0">
                  {formatCurrency(item.price * item.qty, settings.currencySymbol)}
                </p>

                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => updateQty(item.itemId, -item.qty)}
                  className="p-1 text-[#8C8378] hover:text-[#0B2E8A] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 3. Pinned Bottom Totals + Save & Print and Cancel Buttons */}
      <div className="shrink-0 border-t border-[#E5DDD0] px-4 py-3 space-y-2 bg-[#FAF7F1]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[#E5DDD0] overflow-hidden bg-white flex-1 min-w-[130px]">
            <button
              type="button"
              onClick={() => setDiscountType('flat')}
              className={`px-2 text-xs font-semibold cursor-pointer ${
                discountType === 'flat' ? 'bg-[#C98E23] text-white' : 'text-[#5C544B]'
              }`}
            >
              {settings.currencySymbol}
            </button>
            <button
              type="button"
              onClick={() => setDiscountType('percent')}
              className={`px-2 text-xs font-semibold cursor-pointer ${
                discountType === 'percent' ? 'bg-[#C98E23] text-white' : 'text-[#5C544B]'
              }`}
            >
              %
            </button>
            <input
              type="number"
              min={0}
              aria-label="Discount amount"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder="Discount"
              className="w-full px-2 py-1.5 text-xs tabular-nums focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-1 text-xs font-medium text-[#1F1D1A] cursor-pointer whitespace-nowrap shrink-0">
            <input
              type="checkbox"
              checked={addParcelFee}
              onChange={(e) => setAddParcelFee(e.target.checked)}
              className="accent-[#0B2E8A] w-3.5 h-3.5"
            />
            Parcel ₹{parcelAmount}
          </label>

          <label className="inline-flex items-center gap-1 text-xs font-medium text-[#1F1D1A] cursor-pointer whitespace-nowrap shrink-0">
            <input
              type="checkbox"
              checked={applyTax}
              onChange={(e) => setApplyTax(e.target.checked)}
              className="accent-[#0B2E8A] w-3.5 h-3.5"
            />
            GST {settings.defaultTaxPercent || 5}%
          </label>
        </div>

        <button
          type="button"
          onClick={() => setShowGuestFields((v) => !v)}
          className="text-xs font-semibold text-[#0B2E8A] hover:underline cursor-pointer"
        >
          {showGuestFields ? 'Hide customer name & note' : '+ Customer name or order note'}
        </button>

        {showGuestFields && (
          <div className="space-y-1.5 animate-soft-in">
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                placeholder="Customer name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-[#E5DDD0] bg-white focus:outline-none focus:border-[#1F1D1A]"
              />
              <input
                type="tel"
                placeholder="Phone"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-[#E5DDD0] bg-white focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <input
              type="text"
              placeholder="Note (e.g., less spicy, no ice)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E5DDD0] bg-white focus:outline-none focus:border-[#1F1D1A]"
            />
          </div>
        )}

        {/* Totals */}
        <div className="space-y-0.5 pt-1.5 border-t border-[#EAE3D7] text-xs">
          <div className="flex justify-between text-[#5C544B] tabular-nums">
            <span>Subtotal</span>
            <span className="font-medium">{formatCurrency(totals.subtotal, settings.currencySymbol)}</span>
          </div>
          {totals.discountAmount > 0 && (
            <div className="flex justify-between text-[#0B2E8A] tabular-nums">
              <span>Discount</span>
              <span className="font-semibold">
                -{formatCurrency(totals.discountAmount, settings.currencySymbol)}
              </span>
            </div>
          )}
          {totals.parcelCharge > 0 && (
            <div className="flex justify-between text-[#5C544B] tabular-nums">
              <span>Parcel Extra</span>
              <span className="font-medium">{formatCurrency(totals.parcelCharge, settings.currencySymbol)}</span>
            </div>
          )}
          {totals.taxAmount > 0 && (
            <div className="flex justify-between text-[#5C544B] tabular-nums">
              <span>GST ({taxPercent}%)</span>
              <span className="font-medium">{formatCurrency(totals.taxAmount, settings.currencySymbol)}</span>
            </div>
          )}
          <div className="flex justify-between items-baseline pt-1 border-t border-[#E5DDD0]">
            <span className="text-sm font-bold text-[#1F1D1A]">Total Payable</span>
            <span className="text-2xl font-extrabold text-[#1F1D1A] tabular-nums">
              {formatCurrency(totals.total, settings.currencySymbol)}
            </span>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs text-[#0B2E8A] font-semibold">
            {error}
          </p>
        )}

        {/* Pinned Save & Print + Cancel Actions */}
        <div className="grid grid-cols-12 gap-2 pt-0.5">
          <button
            type="button"
            disabled={saving || cart.length === 0}
            onClick={() => void handleCheckout(true)}
            className="col-span-8 min-h-[46px] px-4 rounded-xl bg-[#0B2E8A] hover:bg-[#072063] disabled:bg-[#B9C2D4] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Printer className={`w-4 h-4 shrink-0 ${cart.length > 0 ? 'text-[#F5D68B]' : 'text-white'}`} />
            Save &amp; Print
          </button>
          <button
            type="button"
            disabled={saving || cart.length === 0}
            onClick={cancelBill}
            className="col-span-4 min-h-[46px] px-3 rounded-xl border border-[#D4CBB9] hover:border-[#0B2E8A] hover:bg-[#EEF2FB] hover:text-[#072063] disabled:border-[#EAE3D7] disabled:text-[#A8A095] text-[#1F1D1A] bg-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            Cancel
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#5C544B] pt-0.5">
          <span>
            F2 Search · F8 Save &amp; Print ({settings.printerWidth === '2in' ? '2 in' : settings.printerWidth})
          </span>
          {cart.length > 0 && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleCheckout(false)}
              className="font-semibold text-[#0B2E8A] hover:underline cursor-pointer"
            >
              Save Only
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full min-h-0 flex flex-col lg:grid lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_410px] gap-4 relative">
      {/* Left: Fast Menu Grid */}
      <div className="flex flex-col min-h-0 overflow-hidden gap-3">
        <div className="shrink-0 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5C544B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sandwich, momos, paniyaram, juice, shake (F2)…"
              className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-white border border-[#E5DDD0] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#1F1D1A]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {POS_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-[#0B2E8A] border-[#0B2E8A] text-white'
                    : 'bg-white border-[#E5DDD0] text-[#3A332B] hover:bg-[#EEF2FB]'
                }`}
              >
                {SHORT_CAT_LABEL[cat]}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Item Tiles */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 pb-24 lg:pb-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {filteredItems.map((item) => {
              const qty = cartQtyById.get(item.id) || 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addToCart(item)}
                  className={`text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between min-h-[108px] cursor-pointer active:scale-[0.98] ${
                    qty > 0
                      ? 'bg-[#EEF2FB] border-[#0B2E8A]'
                      : 'bg-white border-[#E5DDD0] hover:border-[#0B2E8A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5C544B] min-w-0 truncate">
                      <span
                        title={item.isVeg ? 'Veg' : 'Non-Veg'}
                        className={`inline-flex items-center justify-center w-3 h-3 rounded-[2px] border shrink-0 ${
                          item.isVeg ? 'border-[#2E7D32]' : 'border-[#9E1B1F]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.isVeg ? 'bg-[#2E7D32]' : 'bg-[#9E1B1F]'
                          }`}
                        />
                      </span>
                      <span className="truncate">{SHORT_CAT_LABEL[item.category]}</span>
                    </span>
                    {qty > 0 && (
                      <span className="text-[11px] font-bold bg-[#C98E23] text-white rounded-md px-1.5 py-0.5 tabular-nums shrink-0">
                        ×{qty}
                      </span>
                    )}
                  </div>
                  <div className="mt-2">
                    <p className="text-[13.5px] font-semibold text-[#1F1D1A] leading-snug line-clamp-2">
                      {item.name}
                    </p>
                    <p className="text-sm font-bold text-[#1F1D1A] mt-1 tabular-nums">
                      {formatCurrency(item.price, settings.currencySymbol)}
                    </p>
                  </div>
                </button>
              );
            })}
            {filteredItems.length === 0 && (
              <div className="col-span-full py-12 text-center text-sm text-[#5C544B] bg-white border border-[#E5DDD0] rounded-xl">
                No menu items match &ldquo;{search}&rdquo;.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right: Desktop Bill Panel */}
      <div className="hidden lg:flex flex-col h-full min-h-0">
        {renderCartPanel()}
      </div>

      {/* Mobile Floating Bill Summary Bar */}
      <div className="lg:hidden fixed bottom-16 left-3 right-3 z-30">
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="w-full min-h-[52px] px-4 rounded-xl bg-[#0B2E8A] text-white flex items-center justify-between shadow-lg cursor-pointer"
        >
          <span className="text-sm font-semibold tabular-nums">
            Open Bill ({totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'})
          </span>
          <span className="text-base font-bold text-[#F5D68B] tabular-nums">
            {formatCurrency(totals.total, settings.currencySymbol)}
          </span>
        </button>
      </div>

      {/* Mobile Bill Drawer */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 flex flex-col justify-end p-2">
          <div className="h-[88dvh] max-h-[88dvh] flex flex-col animate-soft-in">
            {renderCartPanel()}
          </div>
        </div>
      )}
    </div>
  );
};
