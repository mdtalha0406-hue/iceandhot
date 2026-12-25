import React, { useMemo, useState } from 'react';
import {
  Ban,
  Download,
  ImagePlus,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  MENU_CATEGORY_ORDER,
  type Bill,
  type MenuCategory,
  type MenuItem,
  type PreOrder,
  type ShopSettings,
} from '../../types';
import { billsToCsv, formatCurrency, formatDateKey } from '../../utils/billingMath';
import { downloadTextFile } from '../../utils/thermalPrinter';
import { compressImageFile } from '../../utils/imageUpload';

// ---------- BILL HISTORY VIEW ----------
interface HistoryViewProps {
  bills: Bill[];
  settings: ShopSettings;
  onReprint: (bill: Bill) => void;
  onToggleVoid: (bill: Bill) => Promise<void>;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  bills,
  settings,
  onReprint,
  onToggleVoid,
}) => {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bills.filter((b) => {
      if (dateFilter && b.dateKey !== dateFilter) return false;
      if (channelFilter !== 'All' && b.orderType !== channelFilter) return false;
      if (!q) return true;
      return (
        b.billNumber.toLowerCase().includes(q) ||
        (b.customerName || '').toLowerCase().includes(q) ||
        b.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [bills, search, dateFilter, channelFilter]);

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1F1D1A]">
            Past Bills
          </h2>
          <p className="text-xs text-[#5C544B] mt-0.5">
            {bills.length} bills saved offline — reprint or void any receipt anytime.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            downloadTextFile(
              `ice-and-hot-bills-${formatDateKey()}.csv`,
              billsToCsv(filtered),
              'text/csv;charset=utf-8'
            )
          }
          className="min-h-[38px] px-4 rounded-lg border border-[#E5DDD0] bg-white hover:bg-[#F0EAE0] text-xs font-semibold text-[#1F1D1A] inline-flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5C544B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bill number, item, or customer…"
            className="w-full min-h-[40px] pl-9 pr-3 rounded-lg bg-white border border-[#E5DDD0] text-sm focus:outline-none focus:border-[#1F1D1A]"
          />
        </div>
        <input
          type="date"
          aria-label="Filter by date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="min-h-[40px] px-3 rounded-lg bg-white border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
        />
        <select
          aria-label="Filter by channel"
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          className="min-h-[40px] px-3 rounded-lg bg-white border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
        >
          <option value="All">All Channels</option>
          <option value="Dine-In">Dine-In</option>
          <option value="Takeaway">Takeaway</option>
          <option value="Swiggy">Swiggy</option>
          <option value="Zomato">Zomato</option>
        </select>
        {(dateFilter || search || channelFilter !== 'All') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setDateFilter('');
              setChannelFilter('All');
            }}
            className="px-3 text-xs font-semibold text-[#0B2E8A] hover:underline cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      <div className="bg-white border border-[#E5DDD0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#FAF7F1] border-b border-[#E5DDD0] text-left text-[#5C544B]">
                <th className="py-2.5 px-4 font-medium">Bill #</th>
                <th className="py-2.5 px-4 font-medium">Date &amp; Time</th>
                <th className="py-2.5 px-4 font-medium">Items</th>
                <th className="py-2.5 px-4 font-medium">Channel</th>
                <th className="py-2.5 px-4 font-medium">Payment</th>
                <th className="py-2.5 px-4 font-medium text-right">Total</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F4EC]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[#5C544B]">
                    No bills match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((bill) => {
                  const dt = new Date(bill.createdAt);
                  return (
                    <tr
                      key={bill.id}
                      className={`hover:bg-[#FAF7F1] ${bill.status === 'void' ? 'opacity-60' : ''}`}
                    >
                      <td className="py-2.5 px-4 font-semibold text-[#1F1D1A] tabular-nums whitespace-nowrap">
                        <div>{bill.billNumber}</div>
                        <div className="text-[10px] font-normal text-[#5C544B]">
                          Token #{bill.tokenNumber}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[#5C544B] tabular-nums whitespace-nowrap">
                        <div>{bill.dateKey}</div>
                        <div className="text-[10px] text-[#6B6258]">
                          {dt.toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true,
                          })}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[#2B2620] max-w-[240px]">
                        <div className="truncate">
                          {bill.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[#5C544B] whitespace-nowrap">
                        {bill.orderType}
                      </td>
                      <td className="py-2.5 px-4 text-[#5C544B] whitespace-nowrap">
                        {bill.paymentMode}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold text-[#1F1D1A] tabular-nums whitespace-nowrap">
                        {formatCurrency(bill.total, settings.currencySymbol)}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            bill.status === 'paid' ? 'text-[#0B2E8A]' : 'text-[#0B2E8A]'
                          }`}
                        >
                          {bill.status === 'paid' ? 'Paid' : 'Void'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onReprint(bill)}
                            title="Reprint thermal receipt"
                            aria-label={`Reprint ${bill.billNumber}`}
                            className="p-1.5 rounded-md text-[#1F1D1A] hover:bg-[#F0EAE0] cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onToggleVoid(bill)}
                            title={bill.status === 'paid' ? 'Void bill' : 'Restore bill'}
                            aria-label={
                              bill.status === 'paid'
                                ? `Void ${bill.billNumber}`
                                : `Restore ${bill.billNumber}`
                            }
                            className={`p-1.5 rounded-md cursor-pointer ${
                              bill.status === 'paid'
                                ? 'text-[#8C8378] hover:text-[#0B2E8A] hover:bg-[#EEF2FB]'
                                : 'text-[#0B2E8A] hover:bg-[#F0EAE0]'
                            }`}
                          >
                            {bill.status === 'paid' ? (
                              <Ban className="w-3.5 h-3.5" />
                            ) : (
                              <RotateCcw className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ---------- MENU MANAGER VIEW ----------
interface MenuManagerProps {
  menu: MenuItem[];
  settings: ShopSettings;
  onSaveItem: (item: MenuItem) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
}

const MENU_CATS: MenuCategory[] = MENU_CATEGORY_ORDER;

export const MenuManagerView: React.FC<MenuManagerProps> = ({
  menu,
  settings,
  onSaveItem,
  onDeleteItem,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>('Snacks & Sandwiches');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [temp, setTemp] = useState<'hot' | 'iced'>('hot');
  const [isVeg, setIsVeg] = useState(true);
  const [error, setError] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('Snacks & Sandwiches');
    setPrice('');
    setDescription('');
    setImageUrl('');
    setTemp('hot');
    setIsVeg(true);
    setError('');
  };

  const handleEdit = (item: MenuItem) => {
    setEditingId(item.id);
    setName(item.name);
    setCategory(item.category);
    setPrice(String(item.price));
    setDescription(item.description);
    setImageUrl(item.image || '');
    setTemp(item.isHot ? 'hot' : 'iced');
    setIsVeg(item.isVeg);
    setError('');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 700, 0.78);
      setImageUrl(compressed);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load image.');
    }
    e.target.value = '';
  };

  const handleRowImageUpload = async (
    item: MenuItem,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 700, 0.78);
      await onSaveItem({ ...item, image: compressed });
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update item photo.');
    }
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseFloat(price);
    if (!name.trim() || !Number.isFinite(p) || p <= 0) {
      setError('Enter item name and a valid price.');
      return;
    }
    const existing = editingId ? menu.find((m) => m.id === editingId) : undefined;
    const item: MenuItem = {
      id: existing ? existing.id : `item-${Date.now()}`,
      name: name.trim(),
      category,
      price: Math.round(p * 100) / 100,
      description: description.trim() || `Freshly prepared ${name.trim()} at Ice & Hot.`,
      image: imageUrl.trim() || undefined,
      isHot: temp === 'hot',
      isIced: temp === 'iced',
      isVeg,
      available: existing ? existing.available : true,
      calories: existing?.calories,
    };
    await onSaveItem(item);
    resetForm();
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#1F1D1A]">
          Menu Card, Prices &amp; Photos
        </h2>
        <p className="text-xs text-[#5C544B] mt-0.5">
          Changes update both the Bill Counter and the public Ice &amp; Hot website immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-4 bg-white border border-[#E5DDD0] rounded-xl p-5 space-y-3.5"
          noValidate
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1F1D1A]">
              {editingId ? 'Edit Menu Item' : 'Add New Menu Item'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-[#5C544B] hover:text-[#1F1D1A] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#072063] bg-[#EEF2FB] border border-[#C6D3F0] rounded-lg px-3 py-2 font-medium">
              {error}
            </p>
          )}

          {/* Product Image Upload */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#1F1D1A]">Item Photo</label>
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#F8F4EC] border border-[#E5DDD0] shrink-0 flex items-center justify-center text-[#5C544B]">
                {imageUrl ? (
                  <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <ImagePlus className="w-5 h-5 opacity-55" />
                )}
              </div>
              <div className="flex-1 space-y-1.5">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F0EAE0] hover:bg-[#C6D3F0] text-xs font-semibold text-[#1F1D1A] cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleImageUpload(e)}
                    className="hidden"
                  />
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="block text-[11px] font-medium text-[#0B2E8A] hover:underline cursor-pointer"
                  >
                    Remove photo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="m-name" className="block text-xs font-semibold text-[#1F1D1A]">
              Item Name
            </label>
            <input
              id="m-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Cold Pressed Orange"
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#E5DDD0] text-sm focus:outline-none focus:border-[#1F1D1A]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="m-cat" className="block text-xs font-semibold text-[#1F1D1A]">
                Category
              </label>
              <select
                id="m-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as MenuCategory)}
                className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#E5DDD0] text-xs bg-white focus:outline-none focus:border-[#1F1D1A]"
              >
                {MENU_CATS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="m-price" className="block text-xs font-semibold text-[#1F1D1A]">
                Price ({settings.currencySymbol})
              </label>
              <input
                id="m-price"
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="120"
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#E5DDD0] text-sm tabular-nums focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(['iced', 'hot'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTemp(t)}
                className={`py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                  temp === t
                    ? 'bg-[#C98E23] border-[#B27B1A] text-white'
                    : 'bg-white border-[#E5DDD0] text-[#5C544B]'
                }`}
              >
                {t === 'iced' ? 'Served Chilled' : 'Served Hot'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIsVeg(true)}
              className={`py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                isVeg ? 'bg-[#2E7D32] border-[#2E7D32] text-white'
                  : 'bg-white border-[#E5DDD0] text-[#5C544B]'
              }`}
            >
              Veg
            </button>
            <button
              type="button"
              onClick={() => setIsVeg(false)}
              className={`py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                !isVeg ? 'bg-[#9E1B1F] border-[#9E1B1F] text-white'
                  : 'bg-white border-[#E5DDD0] text-[#5C544B]'
              }`}
            >
              Non-Veg / Egg
            </button>
          </div>

          <div className="space-y-1">
            <label htmlFor="m-desc" className="block text-xs font-semibold text-[#1F1D1A]">
              Description
            </label>
            <textarea
              id="m-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short website description…"
              className="w-full p-2.5 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A] resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[42px] rounded-lg bg-[#0B2E8A] hover:bg-[#072063] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4 text-[#C98E23]" />
            {editingId ? 'Save Changes' : 'Add to Menu'}
          </button>
        </form>

        <div className="lg:col-span-8 bg-white border border-[#E5DDD0] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#FAF7F1] border-b border-[#E5DDD0] text-left text-[#5C544B]">
                  <th className="py-2.5 pl-4 pr-2 font-medium">Photo</th>
                  <th className="py-2.5 px-2.5 font-medium">Item</th>
                  <th className="py-2.5 px-2.5 font-medium">Category</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Price</th>
                  <th className="py-2.5 px-2.5 font-medium">Status</th>
                  <th className="py-2.5 pl-2 pr-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F4EC]">
                {menu.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF7F1]">
                    <td className="py-2.5 pl-4 pr-2">
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-lg overflow-hidden bg-[#F8F4EC] border border-[#E5DDD0] shrink-0 flex items-center justify-center text-[#5C544B]">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImagePlus className="w-4 h-4 opacity-50" />
                          )}
                        </div>
                        <div className="flex flex-col items-start gap-0.5">
                          <label className="text-[11px] font-semibold text-[#1F1D1A] hover:text-[#0B2E8A] hover:underline cursor-pointer whitespace-nowrap">
                            {item.image ? 'Change' : 'Upload'}
                            <input
                              type="file"
                              accept="image/*"
                              aria-label={`Upload photo for ${item.name}`}
                              onChange={(e) => void handleRowImageUpload(item, e)}
                              className="hidden"
                            />
                          </label>
                          {item.image && (
                            <button
                              type="button"
                              onClick={() => void onSaveItem({ ...item, image: undefined })}
                              className="text-[10px] font-medium text-[#0B2E8A] hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5">
                      <div className="font-semibold text-[#1F1D1A] max-w-[175px] truncate">{item.name}</div>
                      <div className="text-[11px] text-[#5C544B] max-w-[175px] truncate">
                        {item.description}
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 text-[#5C544B] whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-bold tabular-nums text-[#1F1D1A]">
                      {formatCurrency(item.price, settings.currencySymbol)}
                    </td>
                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void onSaveItem({ ...item, available: !item.available })}
                        className={`text-xs font-semibold cursor-pointer hover:underline ${
                          item.available ? 'text-[#0B2E8A]' : 'text-[#0B2E8A]'
                        }`}
                      >
                        {item.available ? 'In Stock' : 'Sold Out'}
                      </button>
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          aria-label={`Edit ${item.name}`}
                          className="p-1.5 rounded hover:bg-[#F0EAE0] text-[#1F1D1A] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteItem(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="p-1.5 rounded hover:bg-[#EEF2FB] text-[#8C8378] hover:text-[#0B2E8A] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------- EVENT BOOKINGS INBOX ----------
interface PreOrdersViewProps {
  preorders: PreOrder[];
  onUpdateStatus: (po: PreOrder) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const PreOrdersView: React.FC<PreOrdersViewProps> = ({
  preorders,
  onUpdateStatus,
  onDelete,
}) => {
  return (
    <div className="space-y-5 pb-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#1F1D1A]">
          Event Bookings
        </h2>
        <p className="text-xs text-[#5C544B] mt-0.5">
          Event booking requests submitted from the Ice &amp; Hot website.
        </p>
      </div>

      {preorders.length === 0 ? (
        <div className="bg-white border border-[#E5DDD0] rounded-xl py-14 text-center text-sm text-[#5C544B]">
          No event booking requests yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {preorders.map((po) => (
            <div
              key={po.id}
              className="bg-white border border-[#E5DDD0] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#0B2E8A] tabular-nums">
                      {po.referenceCode} · {po.occasion}
                    </p>
                    <h3 className="text-base font-bold text-[#1F1D1A] mt-0.5">
                      {po.customerName}
                    </h3>
                  </div>
                  <select
                    aria-label={`Status for ${po.referenceCode}`}
                    value={po.status}
                    onChange={(e) =>
                      void onUpdateStatus({
                        ...po,
                        status: e.target.value as PreOrder['status'],
                      })
                    }
                    className="px-2.5 py-1 rounded-md border border-[#E5DDD0] text-xs font-semibold bg-[#F8F4EC] text-[#1F1D1A]"
                  >
                    <option value="new">New</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <p className="text-xs text-[#5C544B] font-num">
                  Event: <strong className="text-[#1F1D1A]">{po.eventDate}</strong> ·{' '}
                  <strong className="text-[#1F1D1A]">{po.guestCount} guests</strong> · {po.phone}
                </p>
                <p className="text-sm text-[#2B2620] leading-relaxed">{po.itemsSummary}</p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#F8F4EC]">
                <a
                  href={`tel:${po.phone.replace(/\s+/g, '')}`}
                  className="text-xs font-semibold text-[#1F1D1A] hover:text-[#0B2E8A] hover:underline"
                >
                  Call Customer
                </a>
                <button
                  type="button"
                  onClick={() => void onDelete(po.id)}
                  className="text-xs text-[#8C8378] hover:text-[#0B2E8A] cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
