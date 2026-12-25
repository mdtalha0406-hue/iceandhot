import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Image as ImageIcon,
  Printer,
  RotateCcw,
  Shield,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AdminAuthConfig,
  Bill,
  Expense,
  MenuItem,
  PreOrder,
  ShopSettings,
  WebsiteImages,
} from '../../types';
import { DEFAULT_SETTINGS } from '../../data/seedData';
import { formatDateKey, hashSimple } from '../../utils/billingMath';
import { compressImageFile } from '../../utils/imageUpload';
import {
  connectUsbThermalPrinter,
  disconnectUsbThermalPrinter,
  downloadTextFile,
  getConnectedPrinterName,
  isWebUsbSupported,
} from '../../utils/thermalPrinter';

interface SettingsViewProps {
  settings: ShopSettings;
  auth: AdminAuthConfig;
  menu: MenuItem[];
  bills: Bill[];
  expenses: Expense[];
  preorders: PreOrder[];
  onSaveSettings: (next: ShopSettings) => void;
  onSaveAuth: (next: AdminAuthConfig) => void;
  onClearSampleData: () => Promise<void>;
  onRestoreBackup: (payload: {
    menu: MenuItem[];
    bills: Bill[];
    expenses: Expense[];
    preorders: PreOrder[];
    settings: ShopSettings;
  }) => Promise<void>;
}

const IMAGE_SLOTS: { key: keyof WebsiteImages; label: string; hint: string }[] = [
  { key: 'hero', label: 'Hero Banner (Main Photo)', hint: 'Featured snacks spread at top of website' },
  { key: 'snacks', label: 'Snacks & Sandwiches Card', hint: 'Sandwiches & snacks spotlight card' },
  { key: 'momos', label: 'Momos Card', hint: 'Steamed & fried momos spotlight card' },
  { key: 'juices', label: 'Fresh Juices Card', hint: '17 fresh juices spotlight card' },
  { key: 'milkshakes', label: 'Milkshakes Card', hint: 'Milkshakes spotlight card' },
  { key: 'catering', label: 'Event Bookings Banner', hint: 'Main photo inside Book for Event section' },
  { key: 'menuCard', label: 'Printed Menu Card', hint: 'Full menu card shown in popup lightbox' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  auth,
  menu,
  bills,
  expenses,
  preorders,
  onSaveSettings,
  onSaveAuth,
  onClearSampleData,
  onRestoreBackup,
}) => {
  const [form, setForm] = useState<ShopSettings>(settings);
  const [certsText, setCertsText] = useState(settings.certifications.join(', '));
  const [savedBanner, setSavedBanner] = useState('');

  useEffect(() => {
    setForm(settings);
    setCertsText(settings.certifications.join(', '));
  }, [settings]);
  const [imgMsg, setImgMsg] = useState('');
  const [printerMsg, setPrinterMsg] = useState('');
  const [connectedPrinter, setConnectedPrinter] = useState<string | null>(
    getConnectedPrinterName()
  );

  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newPin, setNewPin] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [authErr, setAuthErr] = useState('');

  const [sampleNotice, setSampleNotice] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveAllSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const certs = certsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const updated: ShopSettings = {
      ...form,
      certifications: certs.length > 0 ? certs : DEFAULT_SETTINGS.certifications,
    };
    setForm(updated);
    onSaveSettings(updated);
    setSavedBanner('Saved! Website & thermal printer settings updated live.');
    setTimeout(() => setSavedBanner(''), 3500);
  };

  const handleWebsiteImageUpload = async (
    key: keyof WebsiteImages,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1100, 0.8);
      const next: ShopSettings = {
        ...form,
        websiteImages: { ...form.websiteImages, [key]: dataUrl },
      };
      setForm(next);
      onSaveSettings(next);
      setImgMsg(`Updated ${key} image on website.`);
      setTimeout(() => setImgMsg(''), 3000);
    } catch (err) {
      setImgMsg(err instanceof Error ? err.message : 'Failed to upload image.');
    }
    e.target.value = '';
  };

  const handleRemoveImage = (key: keyof WebsiteImages) => {
    const next: ShopSettings = {
      ...form,
      websiteImages: {
        ...form.websiteImages,
        [key]: '',
      },
    };
    setForm(next);
    onSaveSettings(next);
    setImgMsg(`Removed ${key} photo.`);
    setTimeout(() => setImgMsg(''), 2500);
  };

  const handleResetImage = (key: keyof WebsiteImages) => {
    const next: ShopSettings = {
      ...form,
      websiteImages: {
        ...form.websiteImages,
        [key]: DEFAULT_SETTINGS.websiteImages[key],
      },
    };
    setForm(next);
    onSaveSettings(next);
    setImgMsg(`Reset ${key} photo to default.`);
    setTimeout(() => setImgMsg(''), 2500);
  };

  const handlePairUsb = async () => {
    const res = await connectUsbThermalPrinter();
    setPrinterMsg(res.message);
    setConnectedPrinter(getConnectedPrinterName());
  };

  const handleDisconnectUsb = () => {
    disconnectUsbThermalPrinter();
    setConnectedPrinter(null);
    setPrinterMsg('Disconnected USB printer. Universal print dialog is active.');
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    setAuthMsg('');
    if (hashSimple(currentPass) !== auth.passwordHash) {
      setAuthErr('Current password is incorrect.');
      return;
    }
    if (newPass && newPass.length < 4) {
      setAuthErr('New password must be at least 4 characters.');
      return;
    }
    if (newPin && newPin.length < 4) {
      setAuthErr('Recovery PIN must be at least 4 digits.');
      return;
    }
    onSaveAuth({
      ...auth,
      passwordHash: newPass ? hashSimple(newPass) : auth.passwordHash,
      recoveryPinHash: newPin ? hashSimple(newPin) : auth.recoveryPinHash,
    });
    setCurrentPass('');
    setNewPass('');
    setNewPin('');
    setAuthMsg('Owner credentials updated.');
  };

  const handleBackupDownload = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      shopName: settings.shopName,
      settings: form,
      menu,
      bills,
      expenses,
      preorders,
    };
    downloadTextFile(
      `ice-and-hot-backup-${formatDateKey()}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  const handleBackupImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!Array.isArray(data.menu) || !Array.isArray(data.bills)) {
        setSampleNotice('Invalid backup file format.');
        return;
      }
      await onRestoreBackup({
        menu: data.menu,
        bills: data.bills,
        expenses: Array.isArray(data.expenses) ? data.expenses : [],
        preorders: Array.isArray(data.preorders) ? data.preorders : [],
        settings: data.settings ? { ...settings, ...data.settings } : settings,
      });
      setSampleNotice('Backup restored successfully.');
    } catch {
      setSampleNotice('Could not read backup file.');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const sampleCount =
    bills.filter((b) => b.isSample).length + expenses.filter((e) => e.isSample).length;

  return (
    <div className="space-y-6 pb-8 max-w-5xl">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#1F1D1A]">
          Website, Printer &amp; Shop Settings
        </h2>
        <p className="text-xs text-[#5C544B] mt-0.5">
          Edit website photos, shop timings, contact details, parcel charge, and 2-inch thermal printing.
        </p>
      </div>

      {/* 1. Printer Setup */}
      <form onSubmit={handleSaveAllSettings} className="space-y-6">
        <div className="bg-white border border-[#E5DDD0] rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Printer className="w-4 h-4 text-[#1F1D1A]" />
              <h3 className="text-sm font-bold text-[#1F1D1A]">
                Thermal Printer &amp; Receipt Setup (Universal)
              </h3>
            </div>
            {savedBanner && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2E8A]">
                <Check className="w-3.5 h-3.5" />
                {savedBanner}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#1F1D1A]">
                Bill Paper Breadth
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: '2in', label: '2 in' },
                  { id: '58mm', label: '58 mm' },
                  { id: '80mm', label: '80 mm' },
                ] as const).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setForm({ ...form, printerWidth: w.id })}
                    className={`py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                      form.printerWidth === w.id
                        ? 'bg-[#C98E23] border-[#B27B1A] text-white'
                        : 'bg-white border-[#E5DDD0] text-[#3A332B]'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
              <p className="text-[10.5px] text-[#5C544B]">
                2 in includes safe left/right padding on every printer.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-parcel" className="block text-xs font-semibold text-[#1F1D1A]">
                Parcel Extra Charge (₹)
              </label>
              <input
                id="s-parcel"
                type="number"
                min={0}
                value={form.parcelChargeAmount ?? 5}
                onChange={(e) =>
                  setForm({ ...form, parcelChargeAmount: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs tabular-nums focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-gst" className="block text-xs font-semibold text-[#1F1D1A]">
                Default GST % (0 for none)
              </label>
              <input
                id="s-gst"
                type="number"
                min={0}
                max={28}
                value={form.defaultTaxPercent}
                onChange={(e) =>
                  setForm({ ...form, defaultTaxPercent: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs tabular-nums focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-goal" className="block text-xs font-semibold text-[#1F1D1A]">
                Daily Bill Target
              </label>
              <input
                id="s-goal"
                type="number"
                min={1}
                value={form.dailyBillGoal}
                onChange={(e) =>
                  setForm({ ...form, dailyBillGoal: Math.max(1, Number(e.target.value) || 300) })
                }
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs tabular-nums focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="s-footer" className="block text-xs font-semibold text-[#1F1D1A]">
              Receipt Footer Message
            </label>
            <input
              id="s-footer"
              type="text"
              value={form.receiptFooter}
              onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
            />
          </div>

          <div className="p-4 rounded-xl bg-[#F8F4EC] border border-[#E5DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#1F1D1A]">
                Works with USB, Bluetooth, Wi-Fi &amp; Standard Printers
              </p>
              <p className="text-[11px] text-[#5C544B] mt-0.5">
                {connectedPrinter
                  ? `Direct USB paired: ${connectedPrinter}`
                  : isWebUsbSupported()
                    ? 'Pair a USB thermal printer for direct silent output, or use the universal print dialog on any printer.'
                    : 'Use the universal print dialog (works on Bluetooth, Wi-Fi, USB, and desktop printers) or download .txt slip.'}
              </p>
              {printerMsg && <p className="text-[11px] text-[#0B2E8A] font-semibold mt-1">{printerMsg}</p>}
            </div>
            {connectedPrinter ? (
              <button
                type="button"
                onClick={handleDisconnectUsb}
                className="px-4 py-2 rounded-lg border border-[#0B2E8A] text-xs font-semibold text-[#0B2E8A] whitespace-nowrap cursor-pointer"
              >
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handlePairUsb()}
                className="px-4 py-2 rounded-lg bg-[#0B2E8A] hover:bg-[#072063] text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
              >
                Pair USB Printer
              </button>
            )}
          </div>
        </div>

        {/* 2. Contact Details, Delivery Links & Certifications */}
        <div className="bg-white border border-[#E5DDD0] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-[#1F1D1A]" />
            <h3 className="text-sm font-bold text-[#1F1D1A]">
              Website Contact Details, Links &amp; Certifications
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="c-name" className="block text-xs font-semibold text-[#1F1D1A]">
                Shop Name
              </label>
              <input
                id="c-name"
                type="text"
                value={form.shopName}
                onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="c-tag" className="block text-xs font-semibold text-[#1F1D1A]">
                Tagline
              </label>
              <input
                id="c-tag"
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="c-phone" className="block text-xs font-semibold text-[#1F1D1A]">
                Contact Phone
              </label>
              <input
                id="c-phone"
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="c-email" className="block text-xs font-semibold text-[#1F1D1A]">
                Contact Email (optional)
              </label>
              <input
                id="c-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Leave blank to hide on website"
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="c-addr" className="block text-xs font-semibold text-[#1F1D1A]">
                Street Address
              </label>
              <input
                id="c-addr"
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="c-land" className="block text-xs font-semibold text-[#1F1D1A]">
                Landmark
              </label>
              <input
                id="c-land"
                type="text"
                value={form.landmark}
                onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="c-city" className="block text-xs font-semibold text-[#1F1D1A]">
                City &amp; Pincode
              </label>
              <input
                id="c-city"
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="c-hours" className="block text-xs font-semibold text-[#1F1D1A]">
                Opening Hours
              </label>
              <input
                id="c-hours"
                type="text"
                value={form.hours}
                onChange={(e) => setForm({ ...form, hours: e.target.value })}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="c-banner" className="block text-xs font-semibold text-[#1F1D1A]">
                Top Announcement Banner
              </label>
              <input
                id="c-banner"
                type="text"
                value={form.announcementBanner ?? ''}
                onChange={(e) => setForm({ ...form, announcementBanner: e.target.value })}
                placeholder="e.g., Open Daily 10:30 AM – 9:00 PM · Devaraja Nagar, Nedungundram, Chennai (leave blank to hide)"
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
              <p className="text-[10.5px] text-[#5C544B]">
                Shown in the gold strip at the very top of your website. Leave blank to hide it.
              </p>
            </div>
            <div className="space-y-1">
              <label htmlFor="c-swiggy" className="block text-xs font-semibold text-[#1F1D1A]">
                Swiggy Store URL
              </label>
              <input
                id="c-swiggy"
                type="url"
                value={form.swiggyUrl}
                onChange={(e) => setForm({ ...form, swiggyUrl: e.target.value })}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="c-zomato" className="block text-xs font-semibold text-[#1F1D1A]">
                Zomato Store URL
              </label>
              <input
                id="c-zomato"
                type="url"
                value={form.zomatoUrl}
                onChange={(e) => setForm({ ...form, zomatoUrl: e.target.value })}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="c-fssai" className="block text-xs font-semibold text-[#1F1D1A]">
                FSSAI Registration / Number
              </label>
              <input
                id="c-fssai"
                type="text"
                value={form.fssaiNumber}
                onChange={(e) => setForm({ ...form, fssaiNumber: e.target.value })}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="c-gstin" className="block text-xs font-semibold text-[#1F1D1A]">
                GSTIN (optional)
              </label>
              <input
                id="c-gstin"
                type="text"
                value={form.gstNumber}
                onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs font-mono focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="c-certs" className="block text-xs font-semibold text-[#1F1D1A]">
              Footer Certifications (comma-separated)
            </label>
            <input
              id="c-certs"
              type="text"
              value={certsText}
              onChange={(e) => setCertsText(e.target.value)}
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="min-h-[42px] px-6 rounded-lg bg-[#0B2E8A] hover:bg-[#072063] text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              Save All Website &amp; Printer Settings
            </button>
          </div>
        </div>
      </form>

      {/* 3. Website Images Editor */}
      <div className="bg-white border border-[#E5DDD0] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#1F1D1A]" />
            <h3 className="text-sm font-bold text-[#1F1D1A]">Edit Website Photos</h3>
          </div>
          {imgMsg && <span className="text-xs font-semibold text-[#0B2E8A]">{imgMsg}</span>}
        </div>
        <p className="text-xs text-[#5C544B]">
          Upload your own cafe photography directly from your phone or computer. Photos are compressed automatically and saved offline.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {IMAGE_SLOTS.map((slot) => (
            <div
              key={slot.key}
              className="border border-[#E5DDD0] rounded-xl overflow-hidden bg-[#FAF7F1] flex flex-col"
            >
              <div className="aspect-[16/10] bg-[#F0EAE0] overflow-hidden flex items-center justify-center">
                {form.websiteImages[slot.key] ? (
                  <img
                    src={form.websiteImages[slot.key]}
                    alt={slot.label}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-medium text-[#6B6258] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 opacity-60" />
                    No photo
                  </span>
                )}
              </div>
              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                <div>
                  <p className="text-xs font-bold text-[#1F1D1A]">{slot.label}</p>
                  <p className="text-[11px] text-[#5C544B] mt-0.5">{slot.hint}</p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex-1 py-1.5 px-3 rounded-lg bg-[#0B2E8A] hover:bg-[#072063] text-white text-[11px] font-semibold text-center cursor-pointer transition-colors">
                    {form.websiteImages[slot.key] ? 'Replace Photo' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleWebsiteImageUpload(slot.key, e)}
                      className="hidden"
                    />
                  </label>
                  {form.websiteImages[slot.key] && (
                    <button
                      type="button"
                      title="Remove photo"
                      aria-label={`Remove ${slot.label}`}
                      onClick={() => handleRemoveImage(slot.key)}
                      className="p-1.5 rounded-lg border border-[#E5DDD0] text-[#5C544B] hover:text-[#0B2E8A] hover:bg-[#EEF2FB] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    title="Reset to default photo"
                    aria-label={`Reset ${slot.label}`}
                    onClick={() => handleResetImage(slot.key)}
                    className="p-1.5 rounded-lg border border-[#E5DDD0] text-[#5C544B] hover:bg-[#F0EAE0] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Owner Security */}
      <form
        onSubmit={handlePasswordChange}
        className="bg-white border border-[#E5DDD0] rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#1F1D1A]" />
          <h3 className="text-sm font-bold text-[#1F1D1A]">Owner Admin Password &amp; PIN</h3>
        </div>

        {authErr && <p className="text-xs font-medium text-[#0B2E8A]">{authErr}</p>}
        {authMsg && <p className="text-xs text-[#0B2E8A] font-semibold">{authMsg}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="password"
            placeholder="Current password"
            value={currentPass}
            onChange={(e) => setCurrentPass(e.target.value)}
            className="min-h-[40px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
          />
          <input
            type="password"
            placeholder="New password (optional)"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            className="min-h-[40px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
          />
          <input
            type="password"
            placeholder="New recovery PIN (optional)"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value)}
            className="min-h-[40px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
          />
        </div>
        <button
          type="submit"
          className="min-h-[40px] px-5 rounded-lg border border-[#0B2E8A] hover:bg-[#0B2E8A] hover:text-white text-xs font-semibold text-[#0B2E8A] transition-colors cursor-pointer"
        >
          Update Credentials
        </button>
      </form>

      {/* 5. Backup & Storage */}
      <div className="bg-white border border-[#E5DDD0] rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#1F1D1A]">Offline Data Backup &amp; Storage</h3>
        <p className="text-xs text-[#5C544B]">
          Runs offline in IndexedDB (free forever, handles 300+ bills/day with zero quota limits).
          Currently storing <strong className="text-[#1F1D1A]">{bills.length} bills</strong>,{' '}
          <strong className="text-[#1F1D1A]">{expenses.length} expenses</strong>, and{' '}
          <strong className="text-[#1F1D1A]">{menu.length} menu items</strong>.
        </p>

        {sampleNotice && <p className="text-xs text-[#0B2E8A] font-semibold">{sampleNotice}</p>}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleBackupDownload}
            className="min-h-[40px] px-4 rounded-lg bg-[#0B2E8A] hover:bg-[#072063] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#C98E23]" />
            Download Full Backup (.json)
          </button>

          <label className="min-h-[40px] px-4 rounded-lg border border-[#E5DDD0] hover:bg-[#F8F4EC] text-xs font-semibold text-[#1F1D1A] inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Restore Backup
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={(e) => void handleBackupImport(e)}
              className="hidden"
            />
          </label>

          {sampleCount > 0 && (
            <button
              type="button"
              onClick={async () => {
                await onClearSampleData();
                setSampleNotice('Sample demo bills and expenses cleared. Ready for Day 1!');
              }}
              className="min-h-[40px] px-4 rounded-lg border border-[#C6D3F0] text-[#0B2E8A] hover:bg-[#EEF2FB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Sample Data ({sampleCount})
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
